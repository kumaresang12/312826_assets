import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, List
from src.schemas import (
    UserCreate, UserUpdate, ClassCreate, ClassUpdate,
    EnrollmentCreate, AttendanceCreate, AttendanceUpdate,
    CorrectionRequestCreate, ClassBreakdownItem, AttendanceSummaryResponse
)
from src.database import get_store

# Collection names
USERS_COLLECTION = "users"
CLASSES_COLLECTION = "classes"
ENROLLMENTS_COLLECTION = "enrollments"
ATTENDANCE_COLLECTION = "attendance_records"
CORRECTIONS_COLLECTION = "correction_requests"

# User functions
def create_user(store: dict[str, Any], data: UserCreate) -> dict:
    # Check email uniqueness
    for user in store[USERS_COLLECTION].values():
        if user["email"].lower() == data.email.lower():
            raise ValueError("Email already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[USERS_COLLECTION][record_id] = record
    return record

def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    return store[USERS_COLLECTION].get(user_id)

def get_users(store: dict[str, Any], role: str = None, status: str = None, search: str = None,
              page: int = 1, page_size: int = 20) -> dict:
    items = list(store[USERS_COLLECTION].values())
    
    # Apply filters
    if role:
        items = [i for i in items if i.get("role") == role]
    if status:
        items = [i for i in items if i.get("status") == status]
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("first_name", "").lower() or
            search_lower in i.get("last_name", "").lower() or
            search_lower in i.get("email", "").lower()
        )]
    
    # Sort by last_name
    items.sort(key=lambda i: i.get("last_name", ""))
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "users": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def update_user(store: dict[str, Any], user_id: str, data: UserUpdate) -> Optional[dict]:
    record = store[USERS_COLLECTION].get(user_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check email uniqueness if email is being updated
    if "email" in update_data:
        for uid, user in store[USERS_COLLECTION].items():
            if uid != user_id and user["email"].lower() == update_data["email"].lower():
                raise ValueError("Email already exists")
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def delete_user(store: dict[str, Any], user_id: str) -> bool:
    if user_id not in store[USERS_COLLECTION]:
        return False
    
    # Soft delete by setting status to inactive
    record = store[USERS_COLLECTION][user_id]
    record["status"] = "inactive"
    record["updated_at"] = datetime.utcnow()
    
    # Remove enrollments for students
    if record["role"] == "student":
        for enrollment in list(store[ENROLLMENTS_COLLECTION].values()):
            if enrollment["student_id"] == user_id:
                enrollment["status"] = "dropped"
    
    return True

# Class functions
def create_class(store: dict[str, Any], data: ClassCreate) -> dict:
    # Validate teacher exists and has teacher role
    teacher = store[USERS_COLLECTION].get(data.teacher_id)
    if not teacher:
        raise ValueError("Teacher not found")
    if teacher["role"] != "teacher":
        raise ValueError("User is not a teacher")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[CLASSES_COLLECTION][record_id] = record
    
    # Add computed fields
    record_with_computed = _add_class_computed_fields(store, record)
    return record_with_computed

def get_class(store: dict[str, Any], class_id: str) -> Optional[dict]:
    record = store[CLASSES_COLLECTION].get(class_id)
    if not record:
        return None
    return _add_class_computed_fields(store, record)

def get_classes(store: dict[str, Any], teacher_id: str = None, status: str = None, search: str = None,
                page: int = 1, page_size: int = 20) -> dict:
    items = list(store[CLASSES_COLLECTION].values())
    
    # Apply filters
    if teacher_id:
        items = [i for i in items if i.get("teacher_id") == teacher_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("name", "").lower() or
            search_lower in i.get("description", "").lower()
        )]
    
    # Sort by name
    items.sort(key=lambda i: i.get("name", ""))
    
    # Add computed fields
    items = [_add_class_computed_fields(store, item) for item in items]
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "classes": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def update_class(store: dict[str, Any], class_id: str, data: ClassUpdate) -> Optional[dict]:
    record = store[CLASSES_COLLECTION].get(class_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate teacher_id if being updated
    if "teacher_id" in update_data:
        teacher = store[USERS_COLLECTION].get(update_data["teacher_id"])
        if not teacher:
            raise ValueError("Teacher not found")
        if teacher["role"] != "teacher":
            raise ValueError("User is not a teacher")
    
    # Check capacity constraints
    if "capacity" in update_data:
        enrolled_count = len([e for e in store[ENROLLMENTS_COLLECTION].values() 
                             if e["class_id"] == class_id and e["status"] == "active"])
        if update_data["capacity"] < enrolled_count:
            raise ValueError("Cannot reduce capacity below current enrollment count")
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _add_class_computed_fields(store, record)

def _add_class_computed_fields(store: dict[str, Any], class_record: dict) -> dict:
    # Add teacher_name
    teacher = store[USERS_COLLECTION].get(class_record["teacher_id"])
    teacher_name = f"{teacher['first_name']} {teacher['last_name']}" if teacher else "Unknown"
    
    # Add enrolled_count
    enrolled_count = len([e for e in store[ENROLLMENTS_COLLECTION].values() 
                         if e["class_id"] == class_record["id"] and e["status"] == "active"])
    
    result = class_record.copy()
    result["teacher_name"] = teacher_name
    result["enrolled_count"] = enrolled_count
    return result

# Enrollment functions
def create_enrollment(store: dict[str, Any], data: EnrollmentCreate) -> dict:
    # Validate student exists and has student role
    student = store[USERS_COLLECTION].get(data.student_id)
    if not student:
        raise ValueError("Student not found")
    if student["role"] != "student":
        raise ValueError("User is not a student")
    
    # Validate class exists and is active
    class_obj = store[CLASSES_COLLECTION].get(data.class_id)
    if not class_obj:
        raise ValueError("Class not found")
    if class_obj["status"] != "active":
        raise ValueError("Class is not active")
    
    # Check for duplicate enrollment
    for enrollment in store[ENROLLMENTS_COLLECTION].values():
        if (enrollment["student_id"] == data.student_id and 
            enrollment["class_id"] == data.class_id and 
            enrollment["status"] == "active"):
            raise ValueError("Student already enrolled in this class")
    
    # Check capacity
    enrolled_count = len([e for e in store[ENROLLMENTS_COLLECTION].values() 
                         if e["class_id"] == data.class_id and e["status"] == "active"])
    if enrolled_count >= class_obj["capacity"]:
        raise ValueError("Class is at full capacity")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "active",
        "enrolled_at": now,
    }
    store[ENROLLMENTS_COLLECTION][record_id] = record
    
    return _add_enrollment_computed_fields(store, record)

def get_enrollments(store: dict[str, Any], class_id: str = None, student_id: str = None, 
                   status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[ENROLLMENTS_COLLECTION].values())
    
    # Apply filters
    if class_id:
        items = [i for i in items if i.get("class_id") == class_id]
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by enrolled_at desc
    items.sort(key=lambda i: i.get("enrolled_at", datetime.min), reverse=True)
    
    # Add computed fields
    items = [_add_enrollment_computed_fields(store, item) for item in items]
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "enrollments": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def delete_enrollment(store: dict[str, Any], enrollment_id: str) -> bool:
    if enrollment_id not in store[ENROLLMENTS_COLLECTION]:
        return False
    
    # Set status to dropped instead of hard delete
    record = store[ENROLLMENTS_COLLECTION][enrollment_id]
    record["status"] = "dropped"
    return True

def _add_enrollment_computed_fields(store: dict[str, Any], enrollment_record: dict) -> dict:
    # Add student_name
    student = store[USERS_COLLECTION].get(enrollment_record["student_id"])
    student_name = f"{student['first_name']} {student['last_name']}" if student else "Unknown"
    
    # Add class_name
    class_obj = store[CLASSES_COLLECTION].get(enrollment_record["class_id"])
    class_name = class_obj["name"] if class_obj else "Unknown"
    
    result = enrollment_record.copy()
    result["student_name"] = student_name
    result["class_name"] = class_name
    return result

# Attendance functions
def mark_attendance(store: dict[str, Any], data: AttendanceCreate) -> dict:
    # Validate student enrolled in class
    enrollment_exists = False
    for enrollment in store[ENROLLMENTS_COLLECTION].values():
        if (enrollment["student_id"] == data.student_id and 
            enrollment["class_id"] == data.class_id and 
            enrollment["status"] == "active"):
            enrollment_exists = True
            break
    
    if not enrollment_exists:
        raise ValueError("Student is not enrolled in this class")
    
    # Check for duplicate attendance record
    for attendance in store[ATTENDANCE_COLLECTION].values():
        if (attendance["student_id"] == data.student_id and
            attendance["class_id"] == data.class_id and
            str(attendance["date"]) == str(data.date)):
            raise ValueError("Attendance already recorded for this student on this date")
    
    # For demo, use first admin user as marked_by
    admin_user = None
    for user in store[USERS_COLLECTION].values():
        if user["role"] == "admin":
            admin_user = user
            break
    
    if not admin_user:
        # Create default admin if none exists
        admin_user = {
            "id": str(uuid.uuid4()),
            "email": "admin@school.edu",
            "first_name": "System",
            "last_name": "Admin",
            "role": "admin",
            "status": "active",
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow()
        }
        store[USERS_COLLECTION][admin_user["id"]] = admin_user
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "marked_by": admin_user["id"],
        "created_at": now,
        "updated_at": now,
    }
    store[ATTENDANCE_COLLECTION][record_id] = record
    
    return _add_attendance_computed_fields(store, record)

def get_attendance_records(store: dict[str, Any], class_id: str = None, student_id: str = None,
                          date_from: date = None, date_to: date = None, status: str = None,
                          page: int = 1, page_size: int = 50) -> dict:
    items = list(store[ATTENDANCE_COLLECTION].values())
    
    # Apply filters
    if class_id:
        items = [i for i in items if i.get("class_id") == class_id]
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    if date_from:
        items = [i for i in items if i.get("date") and i["date"] >= date_from]
    if date_to:
        items = [i for i in items if i.get("date") and i["date"] <= date_to]
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by date desc
    items.sort(key=lambda i: i.get("date", date.min), reverse=True)
    
    # Add computed fields
    items = [_add_attendance_computed_fields(store, item) for item in items]
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "records": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def update_attendance(store: dict[str, Any], attendance_id: str, data: AttendanceUpdate) -> Optional[dict]:
    record = store[ATTENDANCE_COLLECTION].get(attendance_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _add_attendance_computed_fields(store, record)

def _add_attendance_computed_fields(store: dict[str, Any], attendance_record: dict) -> dict:
    # Add student_name
    student = store[USERS_COLLECTION].get(attendance_record["student_id"])
    student_name = f"{student['first_name']} {student['last_name']}" if student else "Unknown"
    
    # Add class_name
    class_obj = store[CLASSES_COLLECTION].get(attendance_record["class_id"])
    class_name = class_obj["name"] if class_obj else "Unknown"
    
    # Add marked_by_name
    marker = store[USERS_COLLECTION].get(attendance_record["marked_by"])
    marked_by_name = f"{marker['first_name']} {marker['last_name']}" if marker else "Unknown"
    
    result = attendance_record.copy()
    result["student_name"] = student_name
    result["class_name"] = class_name
    result["marked_by_name"] = marked_by_name
    return result

# Correction request functions
def create_correction_request(store: dict[str, Any], data: CorrectionRequestCreate) -> dict:
    # Validate attendance record exists
    attendance = store[ATTENDANCE_COLLECTION].get(data.attendance_id)
    if not attendance:
        raise ValueError("Attendance record not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "student_id": attendance["student_id"],
        "status": "pending",
        "created_at": now,
    }
    store[CORRECTIONS_COLLECTION][record_id] = record
    
    return _add_correction_computed_fields(store, record)

def get_correction_requests(store: dict[str, Any], student_id: str = None, status: str = None,
                           page: int = 1, page_size: int = 20) -> dict:
    items = list(store[CORRECTIONS_COLLECTION].values())
    
    # Apply filters
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at", datetime.min), reverse=True)
    
    # Add computed fields
    items = [_add_correction_computed_fields(store, item) for item in items]
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "requests": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def approve_correction_request(store: dict[str, Any], request_id: str, admin_notes: str) -> Optional[dict]:
    request = store[CORRECTIONS_COLLECTION].get(request_id)
    if not request:
        return None
    
    # Get admin user for reviewed_by
    admin_user = None
    for user in store[USERS_COLLECTION].values():
        if user["role"] == "admin":
            admin_user = user
            break
    
    # Update correction request
    request["status"] = "approved"
    request["admin_notes"] = admin_notes
    request["reviewed_by"] = admin_user["id"] if admin_user else None
    request["reviewed_at"] = datetime.utcnow()
    
    # Update the original attendance record
    attendance = store[ATTENDANCE_COLLECTION].get(request["attendance_id"])
    if attendance:
        attendance["status"] = request["requested_status"]
        attendance["updated_at"] = datetime.utcnow()
    
    return _add_correction_computed_fields(store, request)

def reject_correction_request(store: dict[str, Any], request_id: str, admin_notes: str) -> Optional[dict]:
    request = store[CORRECTIONS_COLLECTION].get(request_id)
    if not request:
        return None
    
    # Get admin user for reviewed_by
    admin_user = None
    for user in store[USERS_COLLECTION].values():
        if user["role"] == "admin":
            admin_user = user
            break
    
    # Update correction request
    request["status"] = "rejected"
    request["admin_notes"] = admin_notes
    request["reviewed_by"] = admin_user["id"] if admin_user else None
    request["reviewed_at"] = datetime.utcnow()
    
    return _add_correction_computed_fields(store, request)

def _add_correction_computed_fields(store: dict[str, Any], correction_record: dict) -> dict:
    # Get attendance record
    attendance = store[ATTENDANCE_COLLECTION].get(correction_record["attendance_id"])
    
    # Add student_name
    student = store[USERS_COLLECTION].get(correction_record["student_id"])
    student_name = f"{student['first_name']} {student['last_name']}" if student else "Unknown"
    
    # Add class_name and attendance_date from attendance record
    class_name = "Unknown"
    attendance_date = date.today()
    original_status = "unknown"
    
    if attendance:
        class_obj = store[CLASSES_COLLECTION].get(attendance["class_id"])
        class_name = class_obj["name"] if class_obj else "Unknown"
        attendance_date = attendance["date"]
        original_status = attendance["status"]
    
    result = correction_record.copy()
    result["student_name"] = student_name
    result["class_name"] = class_name
    result["attendance_date"] = attendance_date
    result["original_status"] = original_status
    return result

# Reports functions
def get_attendance_summary(store: dict[str, Any], class_id: str = None, student_id: str = None,
                          date_from: date = None, date_to: date = None) -> AttendanceSummaryResponse:
    records = list(store[ATTENDANCE_COLLECTION].values())
    
    # Apply filters
    if class_id:
        records = [r for r in records if r.get("class_id") == class_id]
    if student_id:
        records = [r for r in records if r.get("student_id") == student_id]
    if date_from:
        records = [r for r in records if r.get("date") and r["date"] >= date_from]
    if date_to:
        records = [r for r in records if r.get("date") and r["date"] <= date_to]
    
    # Calculate totals
    total_days = len(records)
    present_days = len([r for r in records if r["status"] == "present"])
    absent_days = len([r for r in records if r["status"] == "absent"])
    late_days = len([r for r in records if r["status"] == "late"])
    excused_days = len([r for r in records if r["status"] == "excused"])
    
    # Calculate attendance rate
    attendance_rate = ((present_days + late_days) / total_days * 100) if total_days > 0 else 0.0
    
    # Calculate class breakdown
    class_breakdown = []
    class_stats = {}
    
    for record in records:
        cid = record["class_id"]
        if cid not in class_stats:
            class_stats[cid] = {"present": 0, "absent": 0, "late": 0, "excused": 0}
        class_stats[cid][record["status"]] += 1
    
    for cid, stats in class_stats.items():
        class_obj = store[CLASSES_COLLECTION].get(cid)
        class_name = class_obj["name"] if class_obj else "Unknown"
        total_class_days = sum(stats.values())
        class_rate = ((stats["present"] + stats["late"]) / total_class_days * 100) if total_class_days > 0 else 0.0
        
        class_breakdown.append(ClassBreakdownItem(
            class_id=cid,
            class_name=class_name,
            present=stats["present"],
            absent=stats["absent"],
            late=stats["late"],
            excused=stats["excused"],
            rate=round(class_rate, 2)
        ))
    
    return AttendanceSummaryResponse(
        total_days=total_days,
        present_days=present_days,
        absent_days=absent_days,
        late_days=late_days,
        excused_days=excused_days,
        attendance_rate=round(attendance_rate, 2),
        class_breakdown=class_breakdown
    )

# Seed data function
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Only seed if users collection is empty
    if store[USERS_COLLECTION]:
        return
    
    # Create sample users
    admin_data = UserCreate(
        email="admin@school.edu",
        first_name="System",
        last_name="Administrator",
        role="admin",
        phone="555-0100"
    )
    admin = create_user(store, admin_data)
    
    teacher1_data = UserCreate(
        email="j.smith@school.edu",
        first_name="John",
        last_name="Smith",
        role="teacher",
        phone="555-0101"
    )
    teacher1 = create_user(store, teacher1_data)
    
    teacher2_data = UserCreate(
        email="m.johnson@school.edu",
        first_name="Mary",
        last_name="Johnson",
        role="teacher",
        phone="555-0102"
    )
    teacher2 = create_user(store, teacher2_data)
    
    # Create sample students
    students = []
    student_names = [
        ("Alice", "Anderson", "alice.anderson@student.edu"),
        ("Bob", "Brown", "bob.brown@student.edu"),
        ("Carol", "Clark", "carol.clark@student.edu"),
        ("David", "Davis", "david.davis@student.edu"),
        ("Emma", "Evans", "emma.evans@student.edu")
    ]
    
    for i, (first, last, email) in enumerate(student_names):
        student_data = UserCreate(
            email=email,
            first_name=first,
            last_name=last,
            role="student",
            phone=f"555-020{i}"
        )
        students.append(create_user(store, student_data))
    
    # Create sample classes
    class1_data = ClassCreate(
        name="Introduction to Computer Science",
        description="Basic programming concepts and problem solving",
        teacher_id=teacher1["id"],
        schedule="MWF 9:00-10:00 AM",
        capacity=30
    )
    class1 = create_class(store, class1_data)
    
    class2_data = ClassCreate(
        name="Advanced Mathematics",
        description="Calculus and linear algebra",
        teacher_id=teacher2["id"],
        schedule="TTh 11:00-12:30 PM",
        capacity=25
    )
    class2 = create_class(store, class2_data)
    
    # Create sample enrollments
    for student in students[:3]:  # First 3 students in class1
        enrollment_data = EnrollmentCreate(
            student_id=student["id"],
            class_id=class1["id"]
        )
        create_enrollment(store, enrollment_data)
    
    for student in students[2:]:  # Last 3 students in class2 (Carol in both)
        enrollment_data = EnrollmentCreate(
            student_id=student["id"],
            class_id=class2["id"]
        )
        create_enrollment(store, enrollment_data)
    
    # Create sample attendance records
    today = date.today()
    for i in range(5):  # Last 5 days
        attendance_date = today - timedelta(days=i)
        
        # Class 1 attendance
        for j, student in enumerate(students[:3]):
            status = "present" if j < 2 else "absent"  # Alice and Bob present, Carol absent
            attendance_data = AttendanceCreate(
                student_id=student["id"],
                class_id=class1["id"],
                date=attendance_date,
                status=status,
                notes="Regular attendance" if status == "present" else "Unexcused absence"
            )
            mark_attendance(store, attendance_data)
        
        # Class 2 attendance
        for j, student in enumerate(students[2:]):
            status = "present" if j != 1 else "late"  # Carol and Emma present, David late
            attendance_data = AttendanceCreate(
                student_id=student["id"],
                class_id=class2["id"],
                date=attendance_date,
                status=status,
                notes="Regular attendance" if status == "present" else "Arrived 10 minutes late"
            )
            mark_attendance(store, attendance_data)
    
    # Create sample correction request
    # Find an attendance record to request correction for
    sample_attendance = None
    for attendance in store[ATTENDANCE_COLLECTION].values():
        if attendance["status"] == "absent":
            sample_attendance = attendance
            break
    
    if sample_attendance:
        correction_data = CorrectionRequestCreate(
            attendance_id=sample_attendance["id"],
            requested_status="excused",
            reason="Had a doctor's appointment that ran longer than expected",
            supporting_documents="Medical appointment confirmation letter attached"
        )
        create_correction_request(store, correction_data)