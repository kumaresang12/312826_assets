import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import (
    StudentCreate, StudentUpdate,
    ClassCreate, ClassUpdate,
    AttendanceCreate, AttendanceUpdate,
    BulkAttendanceCreate
)
from src.database import get_store

STUDENTS = "students"
CLASSES = "classes"
ENROLLMENTS = "enrollments"
ATTENDANCE = "attendance"


def _next_student_number(store: dict[str, Any]) -> str:
    count = len(store[STUDENTS])
    return f"STU-{count + 1:04d}"


def _get_enrolled_classes_count(store: dict[str, Any], student_id: str) -> int:
    return sum(1 for e in store[ENROLLMENTS].values() if e["student_id"] == student_id)


def _email_exists(store: dict[str, Any], email: str, exclude_id: Optional[str] = None) -> bool:
    for s in store[STUDENTS].values():
        if s["email"].lower() == email.lower() and s["id"] != exclude_id:
            return True
    return False


def _course_code_exists(store: dict[str, Any], course_code: str, exclude_id: Optional[str] = None) -> bool:
    for c in store[CLASSES].values():
        if c["course_code"].lower() == course_code.lower() and c["id"] != exclude_id:
            return True
    return False


# Student CRUD
def create_student(store: dict[str, Any], data: StudentCreate) -> dict:
    if _email_exists(store, data.email):
        return {"error": "Email already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "student_number": _next_student_number(store),
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[STUDENTS][record_id] = record
    result = dict(record)
    result["enrolled_classes_count"] = 0
    return result


def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    record = store[STUDENTS].get(student_id)
    if record is None:
        return None
    result = dict(record)
    result["enrolled_classes_count"] = _get_enrolled_classes_count(store, student_id)
    return result


def get_students(
    store: dict[str, Any],
    search: str = None,
    class_id: str = None,
    grade_level: str = None,
    status: str = None,
    sort_by: str = "full_name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[STUDENTS].values())
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in i.get("full_name", "").lower() or
                 search_lower in i.get("email", "").lower()]
    
    # Class filter via enrollments
    if class_id:
        enrolled_student_ids = {e["student_id"] for e in store[ENROLLMENTS].values() if e["class_id"] == class_id}
        items = [i for i in items if i["id"] in enrolled_student_ids]
    
    # Grade level filter
    if grade_level:
        items = [i for i in items if i.get("grade_level") == grade_level]
    
    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Add enrolled_classes_count
    result_items = []
    for item in paginated:
        result = dict(item)
        result["enrolled_classes_count"] = _get_enrolled_classes_count(store, item["id"])
        result_items.append(result)
    
    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_student(store: dict[str, Any], student_id: str, data: StudentUpdate) -> Optional[dict]:
    record = store[STUDENTS].get(student_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check email uniqueness if being updated
    if "email" in update_data and update_data["email"] != record["email"]:
        if _email_exists(store, update_data["email"], exclude_id=student_id):
            return {"error": "Email already exists"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    result = dict(record)
    result["enrolled_classes_count"] = _get_enrolled_classes_count(store, student_id)
    return result


def delete_student(store: dict[str, Any], student_id: str) -> bool:
    if student_id not in store[STUDENTS]:
        return False
    
    # Cascade delete enrollments
    enrollment_ids_to_delete = [e_id for e_id, e in store[ENROLLMENTS].items() if e["student_id"] == student_id]
    for e_id in enrollment_ids_to_delete:
        enrollment = store[ENROLLMENTS][e_id]
        class_record = store[CLASSES].get(enrollment["class_id"])
        if class_record:
            class_record["enrollment_count"] = max(0, class_record.get("enrollment_count", 0) - 1)
        del store[ENROLLMENTS][e_id]
    
    # Cascade delete attendance
    attendance_ids_to_delete = [a_id for a_id, a in store[ATTENDANCE].items() if a["student_id"] == student_id]
    for a_id in attendance_ids_to_delete:
        del store[ATTENDANCE][a_id]
    
    del store[STUDENTS][student_id]
    return True


# Class CRUD
def create_class(store: dict[str, Any], data: ClassCreate) -> dict:
    if _course_code_exists(store, data.course_code):
        return {"error": "Course code already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "enrollment_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store[CLASSES][record_id] = record
    return record


def get_class(store: dict[str, Any], class_id: str) -> Optional[dict]:
    return store[CLASSES].get(class_id)


def get_classes(
    store: dict[str, Any],
    search: str = None,
    teacher_id: str = None,
    academic_period: str = None,
    sort_by: str = "class_name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[CLASSES].values())
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in i.get("class_name", "").lower() or
                 search_lower in i.get("course_code", "").lower()]
    
    # Academic period filter
    if academic_period:
        items = [i for i in items if i.get("academic_period") == academic_period]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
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


def update_class(store: dict[str, Any], class_id: str, data: ClassUpdate) -> Optional[dict]:
    record = store[CLASSES].get(class_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check course_code uniqueness if being updated
    if "course_code" in update_data and update_data["course_code"] != record["course_code"]:
        if _course_code_exists(store, update_data["course_code"], exclude_id=class_id):
            return {"error": "Course code already exists"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_class(store: dict[str, Any], class_id: str) -> bool:
    if class_id not in store[CLASSES]:
        return False
    
    # Cascade delete enrollments
    enrollment_ids_to_delete = [e_id for e_id, e in store[ENROLLMENTS].items() if e["class_id"] == class_id]
    for e_id in enrollment_ids_to_delete:
        del store[ENROLLMENTS][e_id]
    
    # Cascade delete attendance
    attendance_ids_to_delete = [a_id for a_id, a in store[ATTENDANCE].items() if a["class_id"] == class_id]
    for a_id in attendance_ids_to_delete:
        del store[ATTENDANCE][a_id]
    
    del store[CLASSES][class_id]
    return True


# Enrollment functions
def get_class_students(store: dict[str, Any], class_id: str) -> Optional[dict]:
    if class_id not in store[CLASSES]:
        return None
    
    enrolled_student_ids = [e["student_id"] for e in store[ENROLLMENTS].values() if e["class_id"] == class_id]
    students = []
    for sid in enrolled_student_ids:
        student = store[STUDENTS].get(sid)
        if student:
            result = dict(student)
            result["enrolled_classes_count"] = _get_enrolled_classes_count(store, sid)
            students.append(result)
    
    return {
        "items": students,
        "total": len(students)
    }


def enroll_student_in_class(store: dict[str, Any], class_id: str, student_id: str) -> Optional[dict]:
    if class_id not in store[CLASSES]:
        return None
    if student_id not in store[STUDENTS]:
        return None
    
    # Check for duplicate enrollment
    for e in store[ENROLLMENTS].values():
        if e["class_id"] == class_id and e["student_id"] == student_id:
            return {"error": "Student already enrolled in this class"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "class_id": class_id,
        "student_id": student_id,
        "enrolled_at": now
    }
    store[ENROLLMENTS][record_id] = record
    
    # Increment enrollment count
    store[CLASSES][class_id]["enrollment_count"] = store[CLASSES][class_id].get("enrollment_count", 0) + 1
    
    return record


def unenroll_student_from_class(store: dict[str, Any], class_id: str, student_id: str) -> bool:
    enrollment_id = None
    for e_id, e in store[ENROLLMENTS].items():
        if e["class_id"] == class_id and e["student_id"] == student_id:
            enrollment_id = e_id
            break
    
    if enrollment_id is None:
        return False
    
    del store[ENROLLMENTS][enrollment_id]
    
    # Decrement enrollment count
    if class_id in store[CLASSES]:
        store[CLASSES][class_id]["enrollment_count"] = max(0, store[CLASSES][class_id].get("enrollment_count", 0) - 1)
    
    return True


# Attendance functions
def _get_attendance_with_names(store: dict[str, Any], record: dict) -> dict:
    result = dict(record)
    student = store[STUDENTS].get(record["student_id"])
    result["student_name"] = student["full_name"] if student else "Unknown"
    class_record = store[CLASSES].get(record["class_id"])
    result["class_name"] = class_record["class_name"] if class_record else "Unknown"
    return result


def create_attendance_record(store: dict[str, Any], data: AttendanceCreate) -> Optional[dict]:
    if data.student_id not in store[STUDENTS]:
        return None
    if data.class_id not in store[CLASSES]:
        return None
    
    # Check for duplicate attendance record
    for a in store[ATTENDANCE].values():
        if (a["student_id"] == data.student_id and 
            a["class_id"] == data.class_id and 
            a["date"] == data.date):
            return {"error": "Attendance already recorded for this student on this date"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "recorded_by": None,
        "created_at": now,
        "updated_at": now,
    }
    store[ATTENDANCE][record_id] = record
    return _get_attendance_with_names(store, record)


def create_bulk_attendance(store: dict[str, Any], data: BulkAttendanceCreate) -> Optional[dict]:
    if data.class_id not in store[CLASSES]:
        return None
    
    # Get enrolled students for this class
    enrolled_student_ids = {e["student_id"] for e in store[ENROLLMENTS].values() if e["class_id"] == data.class_id}
    
    # Verify all students are enrolled
    invalid_students = []
    for rec in data.records:
        if rec.student_id not in enrolled_student_ids:
            invalid_students.append(rec.student_id)
    
    if invalid_students:
        return {"error": f"Students not enrolled in class: {', '.join(invalid_students)}"}
    
    created_records = []
    now = datetime.utcnow()
    
    for rec in data.records:
        # Check for existing record
        exists = False
        for a in store[ATTENDANCE].values():
            if (a["student_id"] == rec.student_id and 
                a["class_id"] == data.class_id and 
                a["date"] == data.date):
                exists = True
                break
        
        if exists:
            continue
        
        record_id = str(uuid.uuid4())
        record = {
            "id": record_id,
            "student_id": rec.student_id,
            "class_id": data.class_id,
            "date": data.date,
            "time_in": rec.time_in,
            "status": rec.status,
            "notes": rec.notes,
            "recorded_by": None,
            "created_at": now,
            "updated_at": now,
        }
        store[ATTENDANCE][record_id] = record
        created_records.append(_get_attendance_with_names(store, record))
    
    return {
        "created_count": len(created_records),
        "records": created_records
    }


def get_attendance_record(store: dict[str, Any], attendance_id: str) -> Optional[dict]:
    record = store[ATTENDANCE].get(attendance_id)
    if record is None:
        return None
    return _get_attendance_with_names(store, record)


def get_attendance_records(
    store: dict[str, Any],
    class_id: str = None,
    student_id: str = None,
    status: str = None,
    date_from: date = None,
    date_to: date = None,
    sort_by: str = "date",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[ATTENDANCE].values())
    
    # Apply filters
    if class_id:
        items = [i for i in items if i.get("class_id") == class_id]
    
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if date_from:
        items = [i for i in items if i.get("date") and i["date"] >= date_from]
    
    if date_to:
        items = [i for i in items if i.get("date") and i["date"] <= date_to]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "student_name":
        def get_student_name(item):
            student = store[STUDENTS].get(item.get("student_id"))
            return student["full_name"] if student else ""
        items.sort(key=get_student_name, reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    # Add names
    result_items = [_get_attendance_with_names(store, item) for item in paginated]
    
    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_attendance_record(store: dict[str, Any], attendance_id: str, data: AttendanceUpdate) -> Optional[dict]:
    record = store[ATTENDANCE].get(attendance_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _get_attendance_with_names(store, record)


def delete_attendance_record(store: dict[str, Any], attendance_id: str) -> bool:
    if attendance_id not in store[ATTENDANCE]:
        return False
    del store[ATTENDANCE][attendance_id]
    return True


# Dashboard stats
def get_dashboard_stats(store: dict[str, Any], class_id: str = None, stats_date: date = None) -> dict:
    if stats_date is None:
        stats_date = date.today()
    
    attendance_records = list(store[ATTENDANCE].values())
    
    # Filter by date
    day_records = [a for a in attendance_records if a.get("date") == stats_date]
    
    # Filter by class if provided
    if class_id:
        day_records = [a for a in day_records if a.get("class_id") == class_id]
    
    # Count by status
    present_count = sum(1 for a in day_records if a.get("status") == "present")
    absent_count = sum(1 for a in day_records if a.get("status") == "absent")
    late_count = sum(1 for a in day_records if a.get("status") == "late")
    excused_count = sum(1 for a in day_records if a.get("status") == "excused")
    
    total_records = len(day_records)
    attendance_rate = 0.0
    if total_records > 0:
        attendance_rate = ((present_count + late_count) / total_records) * 100
    
    # Count classes needing attendance
    all_classes = list(store[CLASSES].values())
    if class_id:
        all_classes = [c for c in all_classes if c["id"] == class_id]
    
    classes_with_attendance = {a["class_id"] for a in day_records}
    classes_needing = sum(1 for c in all_classes if c["id"] not in classes_with_attendance)
    
    return {
        "date": stats_date,
        "total_students": len(store[STUDENTS]),
        "total_classes": len(all_classes),
        "present_count": present_count,
        "absent_count": absent_count,
        "late_count": late_count,
        "excused_count": excused_count,
        "attendance_rate": round(attendance_rate, 2),
        "classes_needing_attendance": classes_needing
    }


# Attendance summary report
def get_attendance_summary_report(
    store: dict[str, Any],
    date_from: date,
    date_to: date,
    class_id: str = None,
    student_id: str = None,
    output_format: str = "json"
) -> Any:
    attendance_records = list(store[ATTENDANCE].values())
    
    # Filter by date range
    records = [a for a in attendance_records if a.get("date") and date_from <= a["date"] <= date_to]
    
    # Filter by class if provided
    if class_id:
        records = [a for a in records if a.get("class_id") == class_id]
    
    # Filter by student if provided
    if student_id:
        records = [a for a in records if a.get("student_id") == student_id]
    
    # Status breakdown
    present = sum(1 for a in records if a.get("status") == "present")
    absent = sum(1 for a in records if a.get("status") == "absent")
    late = sum(1 for a in records if a.get("status") == "late")
    excused = sum(1 for a in records if a.get("status") == "excused")
    
    total_records = len(records)
    overall_rate = 0.0
    if total_records > 0:
        overall_rate = ((present + late) / total_records) * 100
    
    # Student summaries
    student_data = {}
    for rec in records:
        sid = rec["student_id"]
        if sid not in student_data:
            student = store[STUDENTS].get(sid)
            student_data[sid] = {
                "student_id": sid,
                "student_name": student["full_name"] if student else "Unknown",
                "present_days": 0,
                "absent_days": 0,
                "late_days": 0,
                "excused_days": 0
            }
        
        status = rec.get("status")
        if status == "present":
            student_data[sid]["present_days"] += 1
        elif status == "absent":
            student_data[sid]["absent_days"] += 1
        elif status == "late":
            student_data[sid]["late_days"] += 1
        elif status == "excused":
            student_data[sid]["excused_days"] += 1
    
    student_summaries = []
    for sid, data in student_data.items():
        total_days = data["present_days"] + data["absent_days"] + data["late_days"] + data["excused_days"]
        rate = 0.0
        if total_days > 0:
            rate = ((data["present_days"] + data["late_days"]) / total_days) * 100
        data["attendance_rate"] = round(rate, 2)
        student_summaries.append(data)
    
    result = {
        "date_from": date_from,
        "date_to": date_to,
        "total_records": total_records,
        "overall_attendance_rate": round(overall_rate, 2),
        "status_breakdown": {
            "present": present,
            "absent": absent,
            "late": late,
            "excused": excused
        },
        "student_summaries": student_summaries
    }
    
    if output_format == "csv":
        lines = ["Student ID,Student Name,Present Days,Absent Days,Late Days,Excused Days,Attendance Rate"]
        for s in student_summaries:
            lines.append(f"{s['student_id']},{s['student_name']},{s['present_days']},{s['absent_days']},{s['late_days']},{s['excused_days']},{s['attendance_rate']}")
        return "\n".join(lines)
    
    return result


# Seed data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store[STUDENTS]:
        return
    
    # Create students
    from src.schemas import StudentCreate, ClassCreate
    
    students_data = [
        StudentCreate(full_name="John Smith", email="john.smith@school.edu", grade_level="10", phone="555-0101", status="active"),
        StudentCreate(full_name="Emily Johnson", email="emily.johnson@school.edu", grade_level="11", phone="555-0102", status="active"),
        StudentCreate(full_name="Michael Brown", email="michael.brown@school.edu", grade_level="10", phone="555-0103", status="active"),
        StudentCreate(full_name="Sarah Davis", email="sarah.davis@school.edu", grade_level="12", phone="555-0104", status="active"),
        StudentCreate(full_name="David Wilson", email="david.wilson@school.edu", grade_level="9", phone="555-0105", status="active"),
    ]
    
    student_ids = []
    for data in students_data:
        result = create_student(store, data)
        student_ids.append(result["id"])
    
    # Create classes
    classes_data = [
        ClassCreate(class_name="Mathematics 101", course_code="MATH101", teacher_name="Mr. Anderson", schedule="MWF 9:00-10:00", academic_period="Fall 2024", room_number="101"),
        ClassCreate(class_name="English Literature", course_code="ENG201", teacher_name="Ms. Thompson", schedule="TTH 10:00-11:30", academic_period="Fall 2024", room_number="202"),
        ClassCreate(class_name="Physics", course_code="PHY301", teacher_name="Dr. Martinez", schedule="MWF 11:00-12:00", academic_period="Fall 2024", room_number="303"),
        ClassCreate(class_name="History", course_code="HIST101", teacher_name="Mrs. Garcia", schedule="TTH 13:00-14:30", academic_period="Fall 2024", room_number="104"),
    ]
    
    class_ids = []
    for data in classes_data:
        result = create_class(store, data)
        class_ids.append(result["id"])
    
    # Enroll students in classes
    enrollments = [
        (class_ids[0], student_ids[0]),
        (class_ids[0], student_ids[1]),
        (class_ids[0], student_ids[2]),
        (class_ids[1], student_ids[0]),
        (class_ids[1], student_ids[3]),
        (class_ids[2], student_ids[1]),
        (class_ids[2], student_ids[2]),
        (class_ids[2], student_ids[4]),
        (class_ids[3], student_ids[3]),
        (class_ids[3], student_ids[4]),
    ]
    
    for class_id, student_id in enrollments:
        enroll_student_in_class(store, class_id, student_id)
    
    # Create attendance records for past few days
    today = date.today()
    from src.schemas import AttendanceCreate
    
    attendance_data = [
        AttendanceCreate(student_id=student_ids[0], class_id=class_ids[0], date=today - timedelta(days=1), status="present", time_in="09:00"),
        AttendanceCreate(student_id=student_ids[1], class_id=class_ids[0], date=today - timedelta(days=1), status="present", time_in="09:02"),
        AttendanceCreate(student_id=student_ids[2], class_id=class_ids[0], date=today - timedelta(days=1), status="late", time_in="09:15"),
        AttendanceCreate(student_id=student_ids[0], class_id=class_ids[1], date=today - timedelta(days=1), status="present", time_in="10:00"),
        AttendanceCreate(student_id=student_ids[3], class_id=class_ids[1], date=today - timedelta(days=1), status="absent"),
        AttendanceCreate(student_id=student_ids[0], class_id=class_ids[0], date=today - timedelta(days=2), status="present", time_in="09:00"),
        AttendanceCreate(student_id=student_ids[1], class_id=class_ids[0], date=today - timedelta(days=2), status="excused", notes="Medical appointment"),
        AttendanceCreate(student_id=student_ids[2], class_id=class_ids[0], date=today - timedelta(days=2), status="present", time_in="09:00"),
    ]
    
    for data in attendance_data:
        create_attendance_record(store, data)