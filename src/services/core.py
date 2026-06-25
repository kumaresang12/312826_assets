import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    StudentCreate, StudentUpdate,
    ClassCreate, ClassUpdate,
    AttendanceRecordUpdate
)


def _get_student_name(store: dict[str, Any], student_id: str) -> str:
    student = store["students"].get(student_id)
    if student:
        return f"{student['first_name']} {student['last_name']}"
    return ""


def _get_class_name(store: dict[str, Any], class_id: str) -> str:
    cls = store["classes"].get(class_id)
    if cls:
        return cls["name"]
    return ""


def _get_student_count(store: dict[str, Any], class_id: str) -> int:
    count = 0
    for enrollment in store["enrollments"].values():
        if enrollment["class_id"] == class_id:
            count += 1
    return count


def _is_enrolled(store: dict[str, Any], class_id: str, student_id: str) -> bool:
    for enrollment in store["enrollments"].values():
        if enrollment["class_id"] == class_id and enrollment["student_id"] == student_id:
            return True
    return False


def _find_attendance_record(store: dict[str, Any], student_id: str, class_id: str, record_date: date) -> Optional[dict]:
    for record in store["attendance_records"].values():
        if (record["student_id"] == student_id and 
            record["class_id"] == class_id and 
            record["date"] == record_date):
            return record
    return None


# Student functions
def create_student(store: dict[str, Any], data: StudentCreate) -> dict:
    for student in store["students"].values():
        if student["student_number"] == data.student_number:
            return {"error": "Student number already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["students"][record_id] = record
    return record


def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    return store["students"].get(student_id)


def get_students(
    store: dict[str, Any],
    search: str = None,
    class_id: str = None,
    status: str = None,
    sort_by: str = "last_name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["students"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in i.get("first_name", "").lower() or
                 search_lower in i.get("last_name", "").lower() or
                 search_lower in i.get("student_number", "").lower()]
    
    if class_id:
        enrolled_student_ids = set()
        for enrollment in store["enrollments"].values():
            if enrollment["class_id"] == class_id:
                enrolled_student_ids.add(enrollment["student_id"])
        items = [i for i in items if i["id"] in enrolled_student_ids]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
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


def update_student(store: dict[str, Any], student_id: str, data: StudentUpdate) -> Optional[dict]:
    record = store["students"].get(student_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        if value is not None:
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_student(store: dict[str, Any], student_id: str) -> bool:
    if student_id not in store["students"]:
        return False
    store["students"][student_id]["status"] = "inactive"
    store["students"][student_id]["updated_at"] = datetime.utcnow()
    enrollments_to_remove = []
    for eid, enrollment in store["enrollments"].items():
        if enrollment["student_id"] == student_id:
            enrollments_to_remove.append(eid)
    for eid in enrollments_to_remove:
        del store["enrollments"][eid]
    return True


# Class functions
def create_class(store: dict[str, Any], data: ClassCreate) -> dict:
    for cls in store["classes"].values():
        if cls["class_code"] == data.class_code:
            return {"error": "Class code already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["classes"][record_id] = record
    return {**record, "student_count": 0}


def get_class(store: dict[str, Any], class_id: str) -> Optional[dict]:
    cls = store["classes"].get(class_id)
    if cls:
        return {**cls, "student_count": _get_student_count(store, class_id)}
    return None


def get_classes(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["classes"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in i.get("name", "").lower() or
                 search_lower in i.get("class_code", "").lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    result_items = []
    for item in paginated:
        result_items.append({**item, "student_count": _get_student_count(store, item["id"])})
    
    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_class(store: dict[str, Any], class_id: str, data: ClassUpdate) -> Optional[dict]:
    record = store["classes"].get(class_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        if value is not None:
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    return {**record, "student_count": _get_student_count(store, class_id)}


def delete_class(store: dict[str, Any], class_id: str) -> bool:
    if class_id not in store["classes"]:
        return False
    store["classes"][class_id]["status"] = "inactive"
    store["classes"][class_id]["updated_at"] = datetime.utcnow()
    return True


# Enrollment functions
def enroll_student(store: dict[str, Any], class_id: str, student_id: str) -> dict:
    if _is_enrolled(store, class_id, student_id):
        return {"error": "Student is already enrolled in this class"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "class_id": class_id,
        "student_id": student_id,
        "enrolled_at": now,
    }
    store["enrollments"][record_id] = record
    return record


def unenroll_student(store: dict[str, Any], class_id: str, student_id: str) -> bool:
    enrollment_id = None
    for eid, enrollment in store["enrollments"].items():
        if enrollment["class_id"] == class_id and enrollment["student_id"] == student_id:
            enrollment_id = eid
            break
    if enrollment_id:
        del store["enrollments"][enrollment_id]
        return True
    return False


def get_class_roster(store: dict[str, Any], class_id: str, date_filter: Optional[date] = None) -> dict:
    cls = store["classes"].get(class_id)
    if not cls:
        return {}
    
    roster_date = date_filter if date_filter else date.today()
    
    enrolled_students = []
    for enrollment in store["enrollments"].values():
        if enrollment["class_id"] == class_id:
            student = store["students"].get(enrollment["student_id"])
            if student:
                enrolled_students.append(student)
    
    roster_students = []
    summary = {
        "total_students": len(enrolled_students),
        "present": 0,
        "absent": 0,
        "late": 0,
        "excused": 0,
        "not_marked": 0
    }
    
    for student in enrolled_students:
        attendance_record = _find_attendance_record(store, student["id"], class_id, roster_date)
        
        if attendance_record:
            attendance_status = attendance_record["status"]
            check_in_time = attendance_record.get("check_in_time")
            check_out_time = attendance_record.get("check_out_time")
            record_id = attendance_record["id"]
            summary[attendance_status] += 1
        else:
            attendance_status = "not_marked"
            check_in_time = None
            check_out_time = None
            record_id = None
            summary["not_marked"] += 1
        
        roster_students.append({
            "student_id": student["id"],
            "first_name": student["first_name"],
            "last_name": student["last_name"],
            "student_number": student["student_number"],
            "attendance_status": attendance_status,
            "check_in_time": check_in_time,
            "check_out_time": check_out_time,
            "attendance_record_id": record_id
        })
    
    return {
        "class_id": class_id,
        "class_name": cls["name"],
        "date": roster_date,
        "students": roster_students,
        "summary": summary
    }


# Attendance functions
def check_in_student(store: dict[str, Any], student_id: str, class_id: str, notes: Optional[str] = None) -> dict:
    if not _is_enrolled(store, class_id, student_id):
        return {"error": "Student is not enrolled in this class"}
    
    today = date.today()
    now = datetime.utcnow()
    
    existing_record = _find_attendance_record(store, student_id, class_id, today)
    
    cls = store["classes"].get(class_id)
    status = "present"
    if cls and cls.get("schedule"):
        current_hour = now.hour
        if current_hour >= 9:
            status = "late"
    
    if existing_record:
        existing_record["check_in_time"] = now
        existing_record["status"] = status
        if notes:
            existing_record["notes"] = notes
        existing_record["updated_at"] = now
        return {
            **existing_record,
            "student_name": _get_student_name(store, student_id),
            "class_name": _get_class_name(store, class_id)
        }
    
    record_id = str(uuid.uuid4())
    record = {
        "id": record_id,
        "student_id": student_id,
        "class_id": class_id,
        "date": today,
        "status": status,
        "check_in_time": now,
        "check_out_time": None,
        "notes": notes,
        "created_at": now,
        "updated_at": now,
    }
    store["attendance_records"][record_id] = record
    return {
        **record,
        "student_name": _get_student_name(store, student_id),
        "class_name": _get_class_name(store, class_id)
    }


def check_out_student(store: dict[str, Any], student_id: str, class_id: str, notes: Optional[str] = None) -> dict:
    if not _is_enrolled(store, class_id, student_id):
        return {"error": "Student is not enrolled in this class"}
    
    today = date.today()
    now = datetime.utcnow()
    
    existing_record = _find_attendance_record(store, student_id, class_id, today)
    
    if not existing_record or not existing_record.get("check_in_time"):
        return {"error": "No check-in record found for today"}
    
    existing_record["check_out_time"] = now
    if notes:
        existing_record["notes"] = notes
    existing_record["updated_at"] = now
    
    return {
        **existing_record,
        "student_name": _get_student_name(store, student_id),
        "class_name": _get_class_name(store, class_id)
    }


def mark_absent(
    store: dict[str, Any],
    student_id: str,
    class_id: str,
    absence_date: Optional[date] = None,
    status: str = "absent",
    reason: Optional[str] = None
) -> dict:
    if not _is_enrolled(store, class_id, student_id):
        return {"error": "Student is not enrolled in this class"}
    
    record_date = absence_date if absence_date else date.today()
    now = datetime.utcnow()
    
    existing_record = _find_attendance_record(store, student_id, class_id, record_date)
    
    if existing_record:
        existing_record["status"] = status
        existing_record["notes"] = reason
        existing_record["updated_at"] = now
        return {
            **existing_record,
            "student_name": _get_student_name(store, student_id),
            "class_name": _get_class_name(store, class_id)
        }
    
    record_id = str(uuid.uuid4())
    record = {
        "id": record_id,
        "student_id": student_id,
        "class_id": class_id,
        "date": record_date,
        "status": status,
        "check_in_time": None,
        "check_out_time": None,
        "notes": reason,
        "created_at": now,
        "updated_at": now,
    }
    store["attendance_records"][record_id] = record
    return {
        **record,
        "student_name": _get_student_name(store, student_id),
        "class_name": _get_class_name(store, class_id)
    }


def get_attendance_record(store: dict[str, Any], record_id: str) -> Optional[dict]:
    record = store["attendance_records"].get(record_id)
    if record:
        return {
            **record,
            "student_name": _get_student_name(store, record["student_id"]),
            "class_name": _get_class_name(store, record["class_id"])
        }
    return None


def get_attendance_records(
    store: dict[str, Any],
    class_id: str = None,
    student_id: str = None,
    date_filter: date = None,
    start_date: date = None,
    end_date: date = None,
    status: str = None,
    sort_by: str = "date",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["attendance_records"].values())
    
    if class_id:
        items = [i for i in items if i.get("class_id") == class_id]
    
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    
    if date_filter:
        items = [i for i in items if i.get("date") == date_filter]
    
    if start_date:
        items = [i for i in items if i.get("date") and i["date"] >= start_date]
    
    if end_date:
        items = [i for i in items if i.get("date") and i["date"] <= end_date]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    def sort_key(i):
        if sort_by == "student_name":
            return _get_student_name(store, i.get("student_id", ""))
        elif sort_by == "check_in_time":
            return i.get("check_in_time") or datetime.min
        return i.get(sort_by) or ""
    
    reverse = (order == "desc")
    items.sort(key=sort_key, reverse=reverse)
    
    total = len(items)
    start_idx = (page - 1) * page_size
    paginated = items[start_idx:start_idx + page_size]
    
    result_items = []
    for item in paginated:
        result_items.append({
            **item,
            "student_name": _get_student_name(store, item["student_id"]),
            "class_name": _get_class_name(store, item["class_id"])
        })
    
    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_attendance_record(store: dict[str, Any], record_id: str, data: AttendanceRecordUpdate) -> Optional[dict]:
    record = store["attendance_records"].get(record_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        if value is not None and field != "edit_reason":
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    return {
        **record,
        "student_name": _get_student_name(store, record["student_id"]),
        "class_name": _get_class_name(store, record["class_id"])
    }


def get_student_attendance_history(
    store: dict[str, Any],
    student_id: str,
    start_date: date = None,
    end_date: date = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    return get_attendance_records(
        store, student_id=student_id, start_date=start_date, end_date=end_date,
        sort_by="date", order="desc", page=page, page_size=page_size
    )


def get_dashboard_summary(store: dict[str, Any], date_filter: Optional[date] = None, class_id: str = None) -> dict:
    summary_date = date_filter if date_filter else date.today()
    
    classes_to_include = []
    if class_id:
        cls = store["classes"].get(class_id)
        if cls:
            classes_to_include = [cls]
    else:
        classes_to_include = list(store["classes"].values())
    
    total_students = 0
    total_present = 0
    total_absent = 0
    total_late = 0
    total_excused = 0
    
    classes_summary = []
    
    for cls in classes_to_include:
        class_students = []
        for enrollment in store["enrollments"].values():
            if enrollment["class_id"] == cls["id"]:
                class_students.append(enrollment["student_id"])
        
        class_total = len(class_students)
        class_present = 0
        class_absent = 0
        class_late = 0
        class_excused = 0
        
        for student_id in class_students:
            record = _find_attendance_record(store, student_id, cls["id"], summary_date)
            if record:
                if record["status"] == "present":
                    class_present += 1
                elif record["status"] == "absent":
                    class_absent += 1
                elif record["status"] == "late":
                    class_late += 1
                elif record["status"] == "excused":
                    class_excused += 1
        
        class_attendance_rate = 0.0
        if class_total > 0:
            class_attendance_rate = round((class_present + class_late) / class_total * 100, 2)
        
        classes_summary.append({
            "class_id": cls["id"],
            "class_name": cls["name"],
            "class_code": cls["class_code"],
            "total_students": class_total,
            "present": class_present,
            "absent": class_absent,
            "late": class_late,
            "excused": class_excused,
            "attendance_rate": class_attendance_rate
        })
        
        total_students += class_total
        total_present += class_present
        total_absent += class_absent
        total_late += class_late
        total_excused += class_excused
    
    overall_rate = 0.0
    if total_students > 0:
        overall_rate = round((total_present + total_late) / total_students * 100, 2)
    
    recent_records = []
    for record in store["attendance_records"].values():
        if record["date"] == summary_date:
            if not class_id or record["class_id"] == class_id:
                recent_records.append({
                    **record,
                    "student_name": _get_student_name(store, record["student_id"]),
                    "class_name": _get_class_name(store, record["class_id"])
                })
    
    recent_records.sort(key=lambda x: x.get("updated_at") or datetime.min, reverse=True)
    recent_records = recent_records[:10]
    
    return {
        "date": summary_date,
        "total_students": total_students,
        "total_present": total_present,
        "total_absent": total_absent,
        "total_late": total_late,
        "total_excused": total_excused,
        "attendance_rate": overall_rate,
        "classes_summary": classes_summary,
        "recent_activity": recent_records
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store["students"]:
        return
    
    # Create students
    students_data = [
        StudentCreate(first_name="Emma", last_name="Johnson", student_number="STU-001", email="emma.johnson@school.edu", grade_level="10th", status="active"),
        StudentCreate(first_name="Liam", last_name="Williams", student_number="STU-002", email="liam.williams@school.edu", grade_level="10th", status="active"),
        StudentCreate(first_name="Olivia", last_name="Brown", student_number="STU-003", email="olivia.brown@school.edu", grade_level="11th", status="active"),
        StudentCreate(first_name="Noah", last_name="Davis", student_number="STU-004", email="noah.davis@school.edu", grade_level="11th", status="active"),
        StudentCreate(first_name="Ava", last_name="Miller", student_number="STU-005", email="ava.miller@school.edu", grade_level="12th", status="active"),
    ]
    
    created_students = []
    for data in students_data:
        student = create_student(store, data)
        created_students.append(student)
    
    # Create classes
    classes_data = [
        ClassCreate(name="Mathematics 101", class_code="MATH-101", description="Introduction to Algebra", room_number="Room 201", schedule="MWF 9:00-10:00", status="active"),
        ClassCreate(name="English Literature", class_code="ENG-201", description="Classic Literature Analysis", room_number="Room 305", schedule="TTH 10:00-11:30", status="active"),
        ClassCreate(name="Biology", class_code="BIO-101", description="Introduction to Biology", room_number="Lab 102", schedule="MWF 11:00-12:00", status="active"),
        ClassCreate(name="History", class_code="HIST-101", description="World History", room_number="Room 410", schedule="TTH 1:00-2:30", status="active"),
    ]
    
    created_classes = []
    for data in classes_data:
        cls = create_class(store, data)
        created_classes.append(cls)
    
    # Enroll students in classes
    for student in created_students[:4]:
        enroll_student(store, created_classes[0]["id"], student["id"])
    
    for student in created_students[1:]:
        enroll_student(store, created_classes[1]["id"], student["id"])
    
    for student in created_students[:3]:
        enroll_student(store, created_classes[2]["id"], student["id"])
    
    for student in created_students[2:]:
        enroll_student(store, created_classes[3]["id"], student["id"])
    
    # Create some attendance records for today
    today = date.today()
    now = datetime.utcnow()
    
    # Math class attendance
    check_in_student(store, created_students[0]["id"], created_classes[0]["id"], "On time")
    check_in_student(store, created_students[1]["id"], created_classes[0]["id"], None)
    mark_absent(store, created_students[2]["id"], created_classes[0]["id"], today, "absent", "Sick")
    
    # English class attendance
    check_in_student(store, created_students[1]["id"], created_classes[1]["id"], None)
    check_in_student(store, created_students[2]["id"], created_classes[1]["id"], None)
    mark_absent(store, created_students[3]["id"], created_classes[1]["id"], today, "excused", "Family emergency")