import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import (
    UserCreateRequest, UserUpdateRequest,
    StudentCreateRequest, StudentUpdateRequest,
    ClassCreateRequest, ClassUpdateRequest,
    AttendanceCreateRequest, AttendanceUpdateRequest, BulkAttendanceCreateRequest
)

# Counter for student numbers
_student_counter = {"value": 0}


def _next_student_number(store: dict[str, Any]) -> str:
    count = len(store["students"]) + _student_counter["value"]
    _student_counter["value"] += 1
    return f"STU-{count + 1:06d}"


# User functions
def create_user(store: dict[str, Any], data: UserCreateRequest) -> Optional[dict]:
    # Check email uniqueness
    for user in store["users"].values():
        if user["email"].lower() == data.email.lower():
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "email": data.email,
        "first_name": data.first_name,
        "last_name": data.last_name,
        "role": data.role,
        "phone": data.phone,
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    store["users"][record_id] = record
    return record


def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    return store["users"].get(user_id)


def list_users(store: dict[str, Any], search: str = None, role: str = None, status: str = None,
               sort_by: str = "name", order: str = "asc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store["users"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("first_name", "").lower() or
                 search_lower in i.get("last_name", "").lower() or
                 search_lower in i.get("email", "").lower()]
    
    if role:
        items = [i for i in items if i.get("role") == role]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = (order == "desc")
    if sort_by == "name":
        items.sort(key=lambda i: (i.get("last_name", ""), i.get("first_name", "")), reverse=reverse)
    elif sort_by == "email":
        items.sort(key=lambda i: i.get("email", ""), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or datetime.min, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_user(store: dict[str, Any], user_id: str, data: UserUpdateRequest) -> Optional[dict]:
    record = store["users"].get(user_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        if field != "email":  # email is immutable
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_user(store: dict[str, Any], user_id: str) -> bool:
    if user_id not in store["users"]:
        return False
    # Soft delete by setting status to inactive
    store["users"][user_id]["status"] = "inactive"
    store["users"][user_id]["updated_at"] = datetime.utcnow()
    return True


# Student functions
def create_student(store: dict[str, Any], data: StudentCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "student_number": _next_student_number(store),
        "first_name": data.first_name,
        "last_name": data.last_name,
        "date_of_birth": data.date_of_birth,
        "grade_level": data.grade_level,
        "emergency_contact_name": data.emergency_contact_name,
        "emergency_contact_phone": data.emergency_contact_phone,
        "medical_notes": data.medical_notes,
        "allergies": data.allergies,
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    store["students"][record_id] = record
    return record


def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    return store["students"].get(student_id)


def list_students(store: dict[str, Any], search: str = None, grade_level: str = None, status: str = None,
                  sort_by: str = "last_name", order: str = "asc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store["students"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("first_name", "").lower() or
                 search_lower in i.get("last_name", "").lower() or
                 search_lower in i.get("student_number", "").lower()]
    
    if grade_level:
        items = [i for i in items if i.get("grade_level") == grade_level]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = (order == "desc")
    if sort_by == "student_number":
        items.sort(key=lambda i: i.get("student_number", ""), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by, ""), reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_student(store: dict[str, Any], student_id: str, data: StudentUpdateRequest) -> Optional[dict]:
    record = store["students"].get(student_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        if field != "student_number":  # student_number is immutable
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_student(store: dict[str, Any], student_id: str) -> bool:
    if student_id not in store["students"]:
        return False
    # Soft delete by setting status to inactive
    store["students"][student_id]["status"] = "inactive"
    store["students"][student_id]["updated_at"] = datetime.utcnow()
    # Remove class enrollments
    to_remove = [k for k, v in store["class_students"].items() if v["student_id"] == student_id]
    for k in to_remove:
        del store["class_students"][k]
    return True


# Helper to get teacher name
def _get_teacher_name(store: dict[str, Any], teacher_id: str) -> str:
    teacher = store["users"].get(teacher_id)
    if teacher:
        return f"{teacher['first_name']} {teacher['last_name']}"
    return ""


# Helper to get student count for class
def _get_student_count(store: dict[str, Any], class_id: str) -> int:
    return sum(1 for v in store["class_students"].values() if v["class_id"] == class_id)


# Class functions
def create_class(store: dict[str, Any], data: ClassCreateRequest) -> Optional[dict]:
    # Verify teacher exists and has teacher role
    teacher = store["users"].get(data.teacher_id)
    if not teacher or teacher.get("role") != "teacher":
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "grade_level": data.grade_level,
        "teacher_id": data.teacher_id,
        "period": data.period,
        "room_number": data.room_number,
        "created_at": now,
        "updated_at": now,
    }
    store["classes"][record_id] = record
    
    # Enroll students if provided
    if data.student_ids:
        for student_id in data.student_ids:
            if student_id in store["students"]:
                enrollment_id = str(uuid.uuid4())
                store["class_students"][enrollment_id] = {
                    "id": enrollment_id,
                    "class_id": record_id,
                    "student_id": student_id,
                    "enrolled_at": now
                }
    
    return {
        **record,
        "teacher_name": _get_teacher_name(store, data.teacher_id),
        "student_count": _get_student_count(store, record_id)
    }


def get_class(store: dict[str, Any], class_id: str) -> Optional[dict]:
    record = store["classes"].get(class_id)
    if not record:
        return None
    return {
        **record,
        "teacher_name": _get_teacher_name(store, record["teacher_id"]),
        "student_count": _get_student_count(store, class_id)
    }


def list_classes(store: dict[str, Any], search: str = None, teacher_id: str = None,
                 grade_level: str = None, sort_by: str = "name", order: str = "asc",
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store["classes"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    
    if teacher_id:
        items = [i for i in items if i.get("teacher_id") == teacher_id]
    
    if grade_level:
        items = [i for i in items if i.get("grade_level") == grade_level]
    
    reverse = (order == "desc")
    if sort_by == "period":
        items.sort(key=lambda i: i.get("period") or 0, reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by, ""), reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Add computed fields
    enriched = []
    for item in paginated:
        enriched.append({
            **item,
            "teacher_name": _get_teacher_name(store, item["teacher_id"]),
            "student_count": _get_student_count(store, item["id"])
        })
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_class(store: dict[str, Any], class_id: str, data: ClassUpdateRequest) -> Optional[dict]:
    record = store["classes"].get(class_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Verify new teacher if provided
    if "teacher_id" in update_data:
        teacher = store["users"].get(update_data["teacher_id"])
        if not teacher or teacher.get("role") != "teacher":
            return None
    
    # Handle student_ids separately
    student_ids = update_data.pop("student_ids", None)
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Sync student enrollments if provided
    if student_ids is not None:
        # Remove existing enrollments
        to_remove = [k for k, v in store["class_students"].items() if v["class_id"] == class_id]
        for k in to_remove:
            del store["class_students"][k]
        # Add new enrollments
        now = datetime.utcnow()
        for student_id in student_ids:
            if student_id in store["students"]:
                enrollment_id = str(uuid.uuid4())
                store["class_students"][enrollment_id] = {
                    "id": enrollment_id,
                    "class_id": class_id,
                    "student_id": student_id,
                    "enrolled_at": now
                }
    
    return {
        **record,
        "teacher_name": _get_teacher_name(store, record["teacher_id"]),
        "student_count": _get_student_count(store, class_id)
    }


def delete_class(store: dict[str, Any], class_id: str) -> bool:
    if class_id not in store["classes"]:
        return False
    del store["classes"][class_id]
    # Cascade delete enrollments
    to_remove = [k for k, v in store["class_students"].items() if v["class_id"] == class_id]
    for k in to_remove:
        del store["class_students"][k]
    return True


def list_class_students(store: dict[str, Any], class_id: str) -> Optional[dict]:
    if class_id not in store["classes"]:
        return None
    
    student_ids = [v["student_id"] for v in store["class_students"].values() if v["class_id"] == class_id]
    students = [store["students"][sid] for sid in student_ids if sid in store["students"]]
    
    return {
        "items": students,
        "total": len(students),
        "page": 1,
        "page_size": len(students) if students else 20,
        "total_pages": 1 if students else 0
    }


# Helper to get student info for attendance
def _get_student_info(store: dict[str, Any], student_id: str) -> tuple:
    student = store["students"].get(student_id)
    if student:
        return (f"{student['first_name']} {student['last_name']}", student.get("student_number", ""))
    return ("", "")


# Helper to get class name
def _get_class_name(store: dict[str, Any], class_id: str) -> str:
    cls = store["classes"].get(class_id)
    return cls.get("name", "") if cls else ""


# Helper to get marker name
def _get_marker_name(store: dict[str, Any], marker_id: str) -> str:
    user = store["users"].get(marker_id)
    if user:
        return f"{user['first_name']} {user['last_name']}"
    return ""


# Check for duplicate attendance
def _attendance_exists(store: dict[str, Any], student_id: str, class_id: str, att_date: date) -> bool:
    for record in store["attendance"].values():
        if (record["student_id"] == student_id and
            record["class_id"] == class_id and
            record["date"] == att_date):
            return True
    return False


# Attendance functions
def create_attendance_record(store: dict[str, Any], data: AttendanceCreateRequest) -> Optional[dict]:
    # Verify student exists
    if data.student_id not in store["students"]:
        return None
    # Verify class exists
    if data.class_id not in store["classes"]:
        return None
    # Check for duplicate
    if _attendance_exists(store, data.student_id, data.class_id, data.date):
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Get a marker (first admin or teacher)
    marker_id = ""
    for user in store["users"].values():
        if user["status"] == "active":
            marker_id = user["id"]
            break
    
    student_name, student_number = _get_student_info(store, data.student_id)
    
    record = {
        "id": record_id,
        "student_id": data.student_id,
        "class_id": data.class_id,
        "date": data.date,
        "status": data.status,
        "reason_code": data.reason_code,
        "notes": data.notes,
        "marked_by_id": marker_id,
        "created_at": now,
        "updated_at": now,
    }
    store["attendance"][record_id] = record
    
    return {
        **record,
        "student_name": student_name,
        "student_number": student_number,
        "class_name": _get_class_name(store, data.class_id),
        "marked_by_name": _get_marker_name(store, marker_id)
    }


def create_bulk_attendance(store: dict[str, Any], data: BulkAttendanceCreateRequest) -> Optional[dict]:
    # Verify class exists
    if data.class_id not in store["classes"]:
        return None
    
    # Get a marker
    marker_id = ""
    for user in store["users"].values():
        if user["status"] == "active":
            marker_id = user["id"]
            break
    
    created = []
    now = datetime.utcnow()
    
    for rec in data.records:
        # Verify student exists
        if rec.student_id not in store["students"]:
            continue
        # Skip duplicates
        if _attendance_exists(store, rec.student_id, data.class_id, data.date):
            continue
        
        record_id = str(uuid.uuid4())
        student_name, student_number = _get_student_info(store, rec.student_id)
        
        record = {
            "id": record_id,
            "student_id": rec.student_id,
            "class_id": data.class_id,
            "date": data.date,
            "status": rec.status,
            "reason_code": rec.reason_code,
            "notes": rec.notes,
            "marked_by_id": marker_id,
            "created_at": now,
            "updated_at": now,
        }
        store["attendance"][record_id] = record
        
        created.append({
            **record,
            "student_name": student_name,
            "student_number": student_number,
            "class_name": _get_class_name(store, data.class_id),
            "marked_by_name": _get_marker_name(store, marker_id)
        })
    
    return {
        "created_count": len(created),
        "records": created
    }


def get_attendance_record(store: dict[str, Any], attendance_id: str) -> Optional[dict]:
    record = store["attendance"].get(attendance_id)
    if not record:
        return None
    
    student_name, student_number = _get_student_info(store, record["student_id"])
    
    return {
        **record,
        "student_name": student_name,
        "student_number": student_number,
        "class_name": _get_class_name(store, record["class_id"]),
        "marked_by_name": _get_marker_name(store, record["marked_by_id"])
    }


def list_attendance_records(store: dict[str, Any], class_id: str = None, student_id: str = None,
                            date: date = None, date_from: date = None, date_to: date = None,
                            status: str = None, sort_by: str = "date", order: str = "desc",
                            page: int = 1, page_size: int = 20) -> dict:
    items = list(store["attendance"].values())
    
    if class_id:
        items = [i for i in items if i.get("class_id") == class_id]
    
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    
    if date:
        items = [i for i in items if i.get("date") == date]
    
    if date_from:
        items = [i for i in items if i.get("date") and i["date"] >= date_from]
    
    if date_to:
        items = [i for i in items if i.get("date") and i["date"] <= date_to]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = (order == "desc")
    if sort_by == "student_name":
        items.sort(key=lambda i: _get_student_info(store, i["student_id"])[0], reverse=reverse)
    elif sort_by == "date":
        items.sort(key=lambda i: i.get("date") or date.min, reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by, ""), reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Enrich with computed fields
    enriched = []
    for item in paginated:
        student_name, student_number = _get_student_info(store, item["student_id"])
        enriched.append({
            **item,
            "student_name": student_name,
            "student_number": student_number,
            "class_name": _get_class_name(store, item["class_id"]),
            "marked_by_name": _get_marker_name(store, item["marked_by_id"])
        })
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_attendance_record(store: dict[str, Any], attendance_id: str, data: AttendanceUpdateRequest) -> Optional[dict]:
    record = store["attendance"].get(attendance_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    student_name, student_number = _get_student_info(store, record["student_id"])
    
    return {
        **record,
        "student_name": student_name,
        "student_number": student_number,
        "class_name": _get_class_name(store, record["class_id"]),
        "marked_by_name": _get_marker_name(store, record["marked_by_id"])
    }


def delete_attendance_record(store: dict[str, Any], attendance_id: str) -> bool:
    if attendance_id not in store["attendance"]:
        return False
    del store["attendance"][attendance_id]
    return True


# Dashboard functions
def get_dashboard_summary(store: dict[str, Any], date: date = None) -> dict:
    target_date = date or datetime.utcnow().date()
    
    # Count active students
    total_students = sum(1 for s in store["students"].values() if s.get("status") == "active")
    
    # Count classes
    total_classes = len(store["classes"])
    
    # Get attendance for target date
    attendance_records = [r for r in store["attendance"].values() if r.get("date") == target_date]
    
    present_count = sum(1 for r in attendance_records if r.get("status") == "present")
    absent_count = sum(1 for r in attendance_records if r.get("status") == "absent")
    late_count = sum(1 for r in attendance_records if r.get("status") == "late")
    excused_count = sum(1 for r in attendance_records if r.get("status") == "excused")
    
    total_marked = present_count + absent_count + late_count + excused_count
    attendance_rate = ((present_count + late_count) / total_marked * 100) if total_marked > 0 else 0.0
    
    # Count classes with attendance marked today
    classes_with_attendance = set(r["class_id"] for r in attendance_records)
    classes_marked_today = len(classes_with_attendance)
    unmarked_classes = total_classes - classes_marked_today
    
    return {
        "date": target_date,
        "total_students": total_students,
        "total_classes": total_classes,
        "attendance_rate": round(attendance_rate, 2),
        "present_count": present_count,
        "absent_count": absent_count,
        "late_count": late_count,
        "excused_count": excused_count,
        "unmarked_classes": max(0, unmarked_classes),
        "classes_marked_today": classes_marked_today
    }


def get_attendance_trends(store: dict[str, Any], date_from: date, date_to: date, class_id: str = None) -> dict:
    daily_rates = []
    total_rate = 0.0
    days_with_data = 0
    
    current_date = date_from
    while current_date <= date_to:
        # Get attendance for this date
        records = [r for r in store["attendance"].values() if r.get("date") == current_date]
        
        if class_id:
            records = [r for r in records if r.get("class_id") == class_id]
        
        present = sum(1 for r in records if r.get("status") == "present")
        absent = sum(1 for r in records if r.get("status") == "absent")
        late = sum(1 for r in records if r.get("status") == "late")
        excused = sum(1 for r in records if r.get("status") == "excused")
        
        total_students = present + absent + late + excused
        attendance_rate = ((present + late) / total_students * 100) if total_students > 0 else 0.0
        
        if total_students > 0:
            total_rate += attendance_rate
            days_with_data += 1
        
        daily_rates.append({
            "date": current_date,
            "attendance_rate": round(attendance_rate, 2),
            "total_students": total_students,
            "present": present,
            "absent": absent,
            "late": late,
            "excused": excused
        })
        
        current_date = current_date + timedelta(days=1)
    
    average_rate = (total_rate / days_with_data) if days_with_data > 0 else 0.0
    
    return {
        "date_from": date_from,
        "date_to": date_to,
        "daily_rates": daily_rates,
        "average_rate": round(average_rate, 2)
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store["users"]:
        return  # Already seeded
    
    # Create users
    admin = UserCreateRequest(
        email="admin@school.edu",
        first_name="Sarah",
        last_name="Johnson",
        role="administrator",
        phone="555-0100"
    )
    admin_record = create_user(store, admin)
    
    principal = UserCreateRequest(
        email="principal@school.edu",
        first_name="Michael",
        last_name="Thompson",
        role="principal",
        phone="555-0101"
    )
    create_user(store, principal)
    
    teacher1 = UserCreateRequest(
        email="jsmith@school.edu",
        first_name="Jennifer",
        last_name="Smith",
        role="teacher",
        phone="555-0102"
    )
    teacher1_record = create_user(store, teacher1)
    
    teacher2 = UserCreateRequest(
        email="rwilliams@school.edu",
        first_name="Robert",
        last_name="Williams",
        role="teacher",
        phone="555-0103"
    )
    teacher2_record = create_user(store, teacher2)
    
    teacher3 = UserCreateRequest(
        email="mdavis@school.edu",
        first_name="Maria",
        last_name="Davis",
        role="teacher",
        phone="555-0104"
    )
    teacher3_record = create_user(store, teacher3)
    
    # Create students
    student1 = StudentCreateRequest(
        first_name="Emma",
        last_name="Anderson",
        date_of_birth=date(2015, 3, 15),
        grade_level="3rd",
        emergency_contact_name="John Anderson",
        emergency_contact_phone="555-1001",
        allergies="Peanuts"
    )
    student1_record = create_student(store, student1)
    
    student2 = StudentCreateRequest(
        first_name="Liam",
        last_name="Brown",
        date_of_birth=date(2015, 7, 22),
        grade_level="3rd",
        emergency_contact_name="Lisa Brown",
        emergency_contact_phone="555-1002"
    )
    student2_record = create_student(store, student2)
    
    student3 = StudentCreateRequest(
        first_name="Olivia",
        last_name="Martinez",
        date_of_birth=date(2014, 11, 8),
        grade_level="4th",
        emergency_contact_name="Carlos Martinez",
        emergency_contact_phone="555-1003",
        medical_notes="Asthma - has inhaler"
    )
    student3_record = create_student(store, student3)
    
    student4 = StudentCreateRequest(
        first_name="Noah",
        last_name="Garcia",
        date_of_birth=date(2014, 5, 30),
        grade_level="4th",
        emergency_contact_name="Maria Garcia",
        emergency_contact_phone="555-1004"
    )
    student4_record = create_student(store, student4)
    
    student5 = StudentCreateRequest(
        first_name="Sophia",
        last_name="Wilson",
        date_of_birth=date(2013, 9, 12),
        grade_level="5th",
        emergency_contact_name="David Wilson",
        emergency_contact_phone="555-1005",
        allergies="Dairy"
    )
    student5_record = create_student(store, student5)
    
    # Create classes
    class1 = ClassCreateRequest(
        name="Math 3A",
        grade_level="3rd",
        teacher_id=teacher1_record["id"],
        period=1,
        room_number="101",
        student_ids=[student1_record["id"], student2_record["id"]]
    )
    class1_record = create_class(store, class1)
    
    class2 = ClassCreateRequest(
        name="Science 4B",
        grade_level="4th",
        teacher_id=teacher2_record["id"],
        period=2,
        room_number="202",
        student_ids=[student3_record["id"], student4_record["id"]]
    )
    class2_record = create_class(store, class2)
    
    class3 = ClassCreateRequest(
        name="English 5A",
        grade_level="5th",
        teacher_id=teacher3_record["id"],
        period=3,
        room_number="303",
        student_ids=[student5_record["id"]]
    )
    class3_record = create_class(store, class3)
    
    # Create attendance records for today
    today = datetime.utcnow().date()
    yesterday = today - timedelta(days=1)
    
    # Today's attendance
    attendance1 = AttendanceCreateRequest(
        student_id=student1_record["id"],
        class_id=class1_record["id"],
        date=today,
        status="present"
    )
    create_attendance_record(store, attendance1)
    
    attendance2 = AttendanceCreateRequest(
        student_id=student2_record["id"],
        class_id=class1_record["id"],
        date=today,
        status="late",
        reason_code="transportation",
        notes="Bus arrived late"
    )
    create_attendance_record(store, attendance2)
    
    attendance3 = AttendanceCreateRequest(
        student_id=student3_record["id"],
        class_id=class2_record["id"],
        date=today,
        status="present"
    )
    create_attendance_record(store, attendance3)
    
    attendance4 = AttendanceCreateRequest(
        student_id=student4_record["id"],
        class_id=class2_record["id"],
        date=today,
        status="absent",
        reason_code="illness",
        notes="Flu symptoms"
    )
    create_attendance_record(store, attendance4)
    
    attendance5 = AttendanceCreateRequest(
        student_id=student5_record["id"],
        class_id=class3_record["id"],
        date=today,
        status="present"
    )
    create_attendance_record(store, attendance5)
    
    # Yesterday's attendance
    attendance6 = AttendanceCreateRequest(
        student_id=student1_record["id"],
        class_id=class1_record["id"],
        date=yesterday,
        status="present"
    )
    create_attendance_record(store, attendance6)
    
    attendance7 = AttendanceCreateRequest(
        student_id=student2_record["id"],
        class_id=class1_record["id"],
        date=yesterday,
        status="present"
    )
    create_attendance_record(store, attendance7)
    
    attendance8 = AttendanceCreateRequest(
        student_id=student3_record["id"],
        class_id=class2_record["id"],
        date=yesterday,
        status="excused",
        reason_code="appointment",
        notes="Doctor's appointment"
    )
    create_attendance_record(store, attendance8)