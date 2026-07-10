import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, List
from src.schemas import *
from src.database import get_store

# Collection names
USERS_COLLECTION = "users"
STUDENTS_COLLECTION = "students"
CLASSES_COLLECTION = "classes"
CLASS_ROSTERS_COLLECTION = "class_rosters"
ATTENDANCE_COLLECTION = "attendance_records"

# User/Auth Functions
def authenticate_user(store: dict[str, Any], data: LoginRequest) -> dict:
    """Authenticate user and return JWT token (mock implementation)"""
    users = store[USERS_COLLECTION]
    for user in users.values():
        if user["email"] == data.email and user["is_active"]:
            # In real implementation, verify password hash
            return {
                "access_token": f"mock_token_{user['id']}",
                "user": user
            }
    raise HTTPException(status_code=401, detail="Invalid credentials")

def get_current_user(store: dict[str, Any]) -> dict:
    """Get current user (mock implementation - returns first admin)"""
    users = store[USERS_COLLECTION]
    for user in users.values():
        if user["role"] == "ADMIN" and user["is_active"]:
            return user
    # Fallback to first user
    if users:
        return next(iter(users.values()))
    raise HTTPException(status_code=401, detail="No authenticated user")

def create_user(store: dict[str, Any], data: UserCreate) -> dict:
    """Create a new user"""
    # Check if email exists
    users = store[USERS_COLLECTION]
    for user in users.values():
        if user["email"] == data.email:
            raise HTTPException(status_code=422, detail="Email already exists")
    
    user_id = str(uuid.uuid4())
    now = datetime.utcnow()
    user = {
        "id": user_id,
        **data.model_dump(exclude={"password"}),
        "password_hash": f"hash_{data.password}",  # Mock hash
        "created_at": now,
        "updated_at": now,
    }
    users[user_id] = user
    return user

# Student Functions
def create_student(store: dict[str, Any], data: StudentCreate) -> dict:
    """Create a new student"""
    # Check if enrollment number exists
    students = store[STUDENTS_COLLECTION]
    for student in students.values():
        if student["enrollment_number"] == data.enrollment_number:
            raise HTTPException(status_code=422, detail="Enrollment number already exists")
    
    student_id = str(uuid.uuid4())
    now = datetime.utcnow()
    student = {
        "id": student_id,
        **data.model_dump(),
        "status": "ACTIVE",
        "created_at": now,
        "updated_at": now,
    }
    students[student_id] = student
    return student

def get_students(store: dict[str, Any], search: str = None, grade_level: str = None, 
                class_id: str = None, status: str = None, page: int = 1, page_size: int = 20) -> dict:
    """Get students with filtering and pagination"""
    items = list(store[STUDENTS_COLLECTION].values())
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [s for s in items if search_lower in s.get("first_name", "").lower() or 
                search_lower in s.get("last_name", "").lower()]
    
    # Grade level filter
    if grade_level:
        items = [s for s in items if s.get("grade_level") == grade_level]
    
    # Status filter
    if status:
        items = [s for s in items if s.get("status") == status]
    
    # Class filter - check if student is enrolled in class
    if class_id:
        rosters = store[CLASS_ROSTERS_COLLECTION]
        enrolled_student_ids = {r["student_id"] for r in rosters.values() if r["class_id"] == class_id}
        items = [s for s in items if s["id"] in enrolled_student_ids]
    
    # Sort by last name, first name
    items.sort(key=lambda s: (s.get("last_name", ""), s.get("first_name", "")))
    
    # Pagination
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    """Get student by ID"""
    return store[STUDENTS_COLLECTION].get(student_id)

def update_student(store: dict[str, Any], student_id: str, data: StudentUpdate) -> Optional[dict]:
    """Update student"""
    students = store[STUDENTS_COLLECTION]
    student = students.get(student_id)
    if not student:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        student[field] = value
    student["updated_at"] = datetime.utcnow()
    return student

def delete_student(store: dict[str, Any], student_id: str) -> bool:
    """Soft delete student by setting status to INACTIVE"""
    students = store[STUDENTS_COLLECTION]
    student = students.get(student_id)
    if not student:
        return False
    
    student["status"] = "INACTIVE"
    student["updated_at"] = datetime.utcnow()
    
    # Remove from all class rosters
    rosters = store[CLASS_ROSTERS_COLLECTION]
    to_remove = [r_id for r_id, r in rosters.items() if r["student_id"] == student_id]
    for r_id in to_remove:
        del rosters[r_id]
    
    return True

# Class Functions
def create_class(store: dict[str, Any], data: ClassCreate) -> dict:
    """Create a new class"""
    # Validate teacher exists if provided
    if data.teacher_id:
        users = store[USERS_COLLECTION]
        teacher = users.get(data.teacher_id)
        if not teacher or teacher["role"] != "TEACHER":
            raise HTTPException(status_code=404, detail="Teacher not found")
    
    class_id = str(uuid.uuid4())
    now = datetime.utcnow()
    class_data = {
        "id": class_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[CLASSES_COLLECTION][class_id] = class_data
    
    # Add computed fields
    return _enrich_class_data(store, class_data)

def get_classes(store: dict[str, Any], search: str = None, grade_level: str = None,
               academic_year: str = None, teacher_id: str = None, page: int = 1, page_size: int = 20) -> dict:
    """Get classes with filtering and pagination"""
    items = list(store[CLASSES_COLLECTION].values())
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [c for c in items if search_lower in c.get("name", "").lower()]
    
    # Filters
    if grade_level:
        items = [c for c in items if c.get("grade_level") == grade_level]
    if academic_year:
        items = [c for c in items if c.get("academic_year") == academic_year]
    if teacher_id:
        items = [c for c in items if c.get("teacher_id") == teacher_id]
    
    # Sort by grade level, name
    items.sort(key=lambda c: (c.get("grade_level", ""), c.get("name", "")))
    
    # Enrich with computed fields
    items = [_enrich_class_data(store, c) for c in items]
    
    # Pagination
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_class_with_roster(store: dict[str, Any], class_id: str) -> Optional[dict]:
    """Get class with full roster"""
    class_data = store[CLASSES_COLLECTION].get(class_id)
    if not class_data:
        return None
    
    # Get enrolled students
    rosters = store[CLASS_ROSTERS_COLLECTION]
    students = store[STUDENTS_COLLECTION]
    enrolled_student_ids = [r["student_id"] for r in rosters.values() if r["class_id"] == class_id]
    student_list = [students[s_id] for s_id in enrolled_student_ids if s_id in students and students[s_id]["status"] == "ACTIVE"]
    
    # Enrich class data
    enriched = _enrich_class_data(store, class_data.copy())
    enriched["students"] = student_list
    
    return enriched

def update_class(store: dict[str, Any], class_id: str, data: ClassUpdate) -> Optional[dict]:
    """Update class"""
    classes = store[CLASSES_COLLECTION]
    class_data = classes.get(class_id)
    if not class_data:
        return None
    
    # Validate teacher if provided
    if data.teacher_id is not None:
        users = store[USERS_COLLECTION]
        if data.teacher_id and (data.teacher_id not in users or users[data.teacher_id]["role"] != "TEACHER"):
            raise HTTPException(status_code=404, detail="Teacher not found")
    
    for field, value in data.model_dump(exclude_unset=True).items():
        class_data[field] = value
    class_data["updated_at"] = datetime.utcnow()
    
    return _enrich_class_data(store, class_data)

def add_student_to_class(store: dict[str, Any], class_id: str, student_id: str) -> Optional[dict]:
    """Add student to class roster"""
    # Validate class and student exist
    classes = store[CLASSES_COLLECTION]
    students = store[STUDENTS_COLLECTION]
    
    if class_id not in classes:
        return None
    if student_id not in students or students[student_id]["status"] != "ACTIVE":
        return None
    
    # Check if already enrolled
    rosters = store[CLASS_ROSTERS_COLLECTION]
    for roster in rosters.values():
        if roster["class_id"] == class_id and roster["student_id"] == student_id:
            return roster  # Already enrolled
    
    # Create roster entry
    roster_id = str(uuid.uuid4())
    now = datetime.utcnow()
    roster = {
        "id": roster_id,
        "class_id": class_id,
        "student_id": student_id,
        "enrolled_at": now,
    }
    rosters[roster_id] = roster
    return roster

def _enrich_class_data(store: dict[str, Any], class_data: dict) -> dict:
    """Add computed fields to class data"""
    # Add teacher name
    if class_data.get("teacher_id"):
        users = store[USERS_COLLECTION]
        teacher = users.get(class_data["teacher_id"])
        if teacher:
            class_data["teacher_name"] = f"{teacher['first_name']} {teacher['last_name']}"
        else:
            class_data["teacher_name"] = None
    else:
        class_data["teacher_name"] = None
    
    # Add student count
    rosters = store[CLASS_ROSTERS_COLLECTION]
    students = store[STUDENTS_COLLECTION]
    enrolled_count = 0
    for roster in rosters.values():
        if roster["class_id"] == class_data["id"]:
            student = students.get(roster["student_id"])
            if student and student["status"] == "ACTIVE":
                enrolled_count += 1
    class_data["student_count"] = enrolled_count
    
    return class_data

# Attendance Functions
def mark_attendance(store: dict[str, Any], data: AttendanceCreate) -> dict:
    """Mark single student attendance"""
    # Validate student is enrolled in class
    rosters = store[CLASS_ROSTERS_COLLECTION]
    enrolled = any(r["class_id"] == data.class_id and r["student_id"] == data.student_id 
                  for r in rosters.values())
    if not enrolled:
        raise HTTPException(status_code=422, detail="Student is not enrolled in this class")
    
    # Check for existing attendance record for same date
    attendance_records = store[ATTENDANCE_COLLECTION]
    for record in attendance_records.values():
        if (record["student_id"] == data.student_id and 
            record["class_id"] == data.class_id and 
            record["date"] == str(data.date)):
            # Update existing record
            for field, value in data.model_dump().items():
                if field == "date":
                    record[field] = str(value)
                else:
                    record[field] = value
            record["updated_at"] = datetime.utcnow()
            return _enrich_attendance_record(store, record)
    
    # Create new attendance record
    attendance_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": attendance_id,
        **data.model_dump(),
        "date": str(data.date),
        "marked_by": None,  # Would be set from auth context
        "created_at": now,
        "updated_at": now,
    }
    attendance_records[attendance_id] = record
    return _enrich_attendance_record(store, record)

def get_attendance_records(store: dict[str, Any], class_id: str = None, student_id: str = None,
                          date: date = None, date_from: date = None, date_to: date = None,
                          status: str = None, page: int = 1, page_size: int = 20) -> dict:
    """Get attendance records with filtering"""
    items = list(store[ATTENDANCE_COLLECTION].values())
    
    # Filters
    if class_id:
        items = [a for a in items if a.get("class_id") == class_id]
    if student_id:
        items = [a for a in items if a.get("student_id") == student_id]
    if date:
        items = [a for a in items if a.get("date") == str(date)]
    if date_from:
        items = [a for a in items if a.get("date") >= str(date_from)]
    if date_to:
        items = [a for a in items if a.get("date") <= str(date_to)]
    if status:
        items = [a for a in items if a.get("status") == status]
    
    # Sort by date DESC, then by student name
    items.sort(key=lambda a: (a.get("date", ""), a.get("student_id", "")), reverse=True)
    
    # Enrich with names
    items = [_enrich_attendance_record(store, a) for a in items]
    
    # Pagination
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def bulk_mark_attendance(store: dict[str, Any], records: List[AttendanceCreate]) -> dict:
    """Mark attendance for multiple students"""
    created_records = []
    created_count = 0
    
    for data in records:
        try:
            record = mark_attendance(store, data)
            created_records.append(record)
            created_count += 1
        except HTTPException:
            # Skip invalid records in bulk operation
            continue
    
    return {
        "created": created_count,
        "records": created_records
    }

def update_attendance(store: dict[str, Any], attendance_id: str, data: AttendanceUpdate) -> Optional[dict]:
    """Update attendance record"""
    attendance_records = store[ATTENDANCE_COLLECTION]
    record = attendance_records.get(attendance_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_attendance_record(store, record)

def _enrich_attendance_record(store: dict[str, Any], record: dict) -> dict:
    """Add computed fields to attendance record"""
    # Add student name
    students = store[STUDENTS_COLLECTION]
    student = students.get(record["student_id"])
    if student:
        record["student_name"] = f"{student['first_name']} {student['last_name']}"
    else:
        record["student_name"] = None
    
    # Add class name
    classes = store[CLASSES_COLLECTION]
    class_data = classes.get(record["class_id"])
    if class_data:
        record["class_name"] = class_data["name"]
    else:
        record["class_name"] = None
    
    # Add marked by name
    if record.get("marked_by"):
        users = store[USERS_COLLECTION]
        user = users.get(record["marked_by"])
        if user:
            record["marked_by_name"] = f"{user['first_name']} {user['last_name']}"
        else:
            record["marked_by_name"] = None
    else:
        record["marked_by_name"] = None
    
    return record

# Report Functions
def get_daily_report(store: dict[str, Any], report_date: date, class_id: str = None, grade_level: str = None) -> dict:
    """Get daily attendance report"""
    attendance_records = store[ATTENDANCE_COLLECTION]
    classes = store[CLASSES_COLLECTION]
    
    # Filter attendance records by date
    date_str = str(report_date)
    day_records = [a for a in attendance_records.values() if a.get("date") == date_str]
    
    # Filter by class or grade level if specified
    if class_id:
        day_records = [a for a in day_records if a.get("class_id") == class_id]
        relevant_classes = [c for c in classes.values() if c["id"] == class_id]
    elif grade_level:
        class_ids = [c["id"] for c in classes.values() if c.get("grade_level") == grade_level]
        day_records = [a for a in day_records if a.get("class_id") in class_ids]
        relevant_classes = [c for c in classes.values() if c.get("grade_level") == grade_level]
    else:
        relevant_classes = list(classes.values())
    
    # Calculate totals
    status_counts = {"PRESENT": 0, "ABSENT": 0, "LATE": 0, "EXCUSED": 0, "SICK": 0}
    for record in day_records:
        status = record.get("status", "ABSENT")
        if status in status_counts:
            status_counts[status] += 1
    
    total_students = sum(status_counts.values())
    present_count = status_counts["PRESENT"] + status_counts["LATE"]
    attendance_rate = (present_count / total_students * 100) if total_students > 0 else 0
    
    # Calculate per-class summaries
    class_summaries = []
    for class_data in relevant_classes:
        class_records = [a for a in day_records if a.get("class_id") == class_data["id"]]
        class_status_counts = {"PRESENT": 0, "ABSENT": 0, "LATE": 0, "EXCUSED": 0, "SICK": 0}
        for record in class_records:
            status = record.get("status", "ABSENT")
            if status in class_status_counts:
                class_status_counts[status] += 1
        
        class_total = sum(class_status_counts.values())
        class_present = class_status_counts["PRESENT"] + class_status_counts["LATE"]
        class_rate = (class_present / class_total * 100) if class_total > 0 else 0
        
        class_summaries.append({
            "class_id": class_data["id"],
            "class_name": class_data["name"],
            "total_students": class_total,
            "present": class_status_counts["PRESENT"],
            "absent": class_status_counts["ABSENT"],
            "late": class_status_counts["LATE"],
            "excused": class_status_counts["EXCUSED"],
            "sick": class_status_counts["SICK"],
            "attendance_rate": round(class_rate, 2)
        })
    
    return {
        "date": report_date,
        "total_students": total_students,
        "present": status_counts["PRESENT"],
        "absent": status_counts["ABSENT"],
        "late": status_counts["LATE"],
        "excused": status_counts["EXCUSED"],
        "sick": status_counts["SICK"],
        "attendance_rate": round(attendance_rate, 2),
        "classes": class_summaries
    }

def get_student_report(store: dict[str, Any], student_id: str, date_from: date = None, date_to: date = None) -> Optional[dict]:
    """Get individual student attendance report"""
    students = store[STUDENTS_COLLECTION]
    student = students.get(student_id)
    if not student:
        return None
    
    # Default date range to current academic year if not provided
    if not date_from:
        date_from = date.today() - timedelta(days=365)
    if not date_to:
        date_to = date.today()
    
    # Get student's attendance records in date range
    attendance_records = store[ATTENDANCE_COLLECTION]
    student_records = []
    for record in attendance_records.values():
        if record.get("student_id") == student_id:
            record_date = record.get("date")
            if record_date and str(date_from) <= record_date <= str(date_to):
                student_records.append(_enrich_attendance_record(store, record))
    
    # Calculate statistics
    status_counts = {"PRESENT": 0, "ABSENT": 0, "LATE": 0, "EXCUSED": 0, "SICK": 0}
    for record in student_records:
        status = record.get("status", "ABSENT")
        if status in status_counts:
            status_counts[status] += 1
    
    total_days = len(student_records)
    present_days = status_counts["PRESENT"] + status_counts["LATE"]
    attendance_rate = (present_days / total_days * 100) if total_days > 0 else 0
    
    # Get recent records (last 10)
    recent_records = sorted(student_records, key=lambda r: r.get("date", ""), reverse=True)[:10]
    
    return {
        "student": student,
        "period": {
            "from": date_from,
            "to": date_to
        },
        "total_days": total_days,
        "present": status_counts["PRESENT"],
        "absent": status_counts["ABSENT"],
        "late": status_counts["LATE"],
        "excused": status_counts["EXCUSED"],
        "sick": status_counts["SICK"],
        "attendance_rate": round(attendance_rate, 2),
        "recent_records": recent_records
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Check if already seeded
    if store[USERS_COLLECTION]:
        return
    
    # Create sample users
    admin_data = UserCreate(
        email="admin@school.edu",
        password="admin123",
        first_name="Sarah",
        last_name="Johnson",
        role="ADMIN",
        phone="555-0101"
    )
    create_user(store, admin_data)
    
    teacher1_data = UserCreate(
        email="teacher1@school.edu",
        password="teacher123",
        first_name="Michael",
        last_name="Smith",
        role="TEACHER",
        phone="555-0102"
    )
    teacher1 = create_user(store, teacher1_data)
    
    teacher2_data = UserCreate(
        email="teacher2@school.edu",
        password="teacher123",
        first_name="Emily",
        last_name="Davis",
        role="TEACHER",
        phone="555-0103"
    )
    teacher2 = create_user(store, teacher2_data)
    
    # Create sample classes
    class1_data = ClassCreate(
        name="Grade 5A Mathematics",
        grade_level="5",
        academic_year="2023-2024",
        room_number="101",
        teacher_id=teacher1["id"]
    )
    class1 = create_class(store, class1_data)
    
    class2_data = ClassCreate(
        name="Grade 6B Science",
        grade_level="6", 
        academic_year="2023-2024",
        room_number="202",
        teacher_id=teacher2["id"]
    )
    class2 = create_class(store, class2_data)
    
    # Create sample students
    students_data = [
        StudentCreate(
            enrollment_number="STU001",
            first_name="Alice",
            last_name="Brown",
            grade_level="5",
            date_of_birth=date(2013, 3, 15),
            parent_name="Robert Brown",
            parent_phone="555-1001",
            parent_email="robert.brown@email.com"
        ),
        StudentCreate(
            enrollment_number="STU002",
            first_name="Bob",
            last_name="Wilson",
            grade_level="5",
            date_of_birth=date(2013, 7, 22),
            parent_name="Jennifer Wilson",
            parent_phone="555-1002",
            parent_email="jennifer.wilson@email.com"
        ),
        StudentCreate(
            enrollment_number="STU003",
            first_name="Charlie",
            last_name="Taylor",
            grade_level="6",
            date_of_birth=date(2012, 11, 8),
            parent_name="David Taylor",
            parent_phone="555-1003",
            parent_email="david.taylor@email.com"
        ),
        StudentCreate(
            enrollment_number="STU004",
            first_name="Diana",
            last_name="Martinez",
            grade_level="6",
            date_of_birth=date(2012, 5, 30),
            parent_name="Maria Martinez",
            parent_phone="555-1004",
            parent_email="maria.martinez@email.com"
        ),
        StudentCreate(
            enrollment_number="STU005",
            first_name="Ethan",
            last_name="Anderson",
            grade_level="5",
            date_of_birth=date(2013, 9, 12),
            parent_name="Steven Anderson",
            parent_phone="555-1005",
            parent_email="steven.anderson@email.com"
        )
    ]
    
    created_students = []
    for student_data in students_data:
        student = create_student(store, student_data)
        created_students.append(student)
    
    # Enroll students in classes
    # Grade 5 students in class1, Grade 6 students in class2
    for student in created_students:
        if student["grade_level"] == "5":
            add_student_to_class(store, class1["id"], student["id"])
        elif student["grade_level"] == "6":
            add_student_to_class(store, class2["id"], student["id"])
    
    # Create sample attendance records for the past week
    today = date.today()
    for i in range(7):  # Last 7 days
        attendance_date = today - timedelta(days=i)
        
        for student in created_students:
            # Find which class the student is in
            student_class_id = class1["id"] if student["grade_level"] == "5" else class2["id"]
            
            # Random attendance status (mostly present)
            import random
            statuses = ["PRESENT"] * 7 + ["LATE"] * 1 + ["ABSENT"] * 1 + ["EXCUSED"] * 1
            status = random.choice(statuses)
            
            attendance_data = AttendanceCreate(
                student_id=student["id"],
                class_id=student_class_id,
                date=attendance_date,
                status=status,
                notes=f"Attendance for {attendance_date}" if status != "PRESENT" else None
            )
            
            try:
                mark_attendance(store, attendance_data)
            except:
                # Skip weekends or duplicate entries
                pass