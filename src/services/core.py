import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    StudentCreate, StudentUpdate,
    TeacherCreate, TeacherUpdate,
    ClassSectionCreate, ClassSectionUpdate,
    AttendanceCreate, AttendanceUpdate, BulkAttendanceCreate
)

STUDENTS = "students"
TEACHERS = "teachers"
CLASS_SECTIONS = "class_sections"
ATTENDANCE = "attendance"


# Student functions
def create_student(store: dict[str, Any], data: StudentCreate) -> dict:
    # Check roll_number uniqueness
    for student in store[STUDENTS].values():
        if student["roll_number"] == data.roll_number:
            return {"error": "Roll number already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[STUDENTS][record_id] = record
    return record


def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    return store[STUDENTS].get(student_id)


def get_students(
    store: dict[str, Any],
    search: str = None,
    class_name: str = None,
    section: str = None,
    status: str = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[STUDENTS].values())
    
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("name", "").lower()
            or search_lower in i.get("roll_number", "").lower()
        ]
    
    if class_name:
        items = [i for i in items if i.get("class_name") == class_name]
    
    if section:
        items = [i for i in items if i.get("section") == section]
    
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
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_student(store: dict[str, Any], student_id: str, data: StudentUpdate) -> Optional[dict]:
    record = store[STUDENTS].get(student_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "roll_number" in update_data and update_data["roll_number"] != record["roll_number"]:
        for student in store[STUDENTS].values():
            if student["roll_number"] == update_data["roll_number"] and student["id"] != student_id:
                return {"error": "Roll number already exists"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_student(store: dict[str, Any], student_id: str) -> bool:
    if student_id not in store[STUDENTS]:
        return False
    
    record = store[STUDENTS][student_id]
    record["status"] = "inactive"
    record["updated_at"] = datetime.utcnow()
    return True


# Teacher functions
def create_teacher(store: dict[str, Any], data: TeacherCreate) -> dict:
    for teacher in store[TEACHERS].values():
        if teacher["email"] == data.email:
            return {"error": "Email already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[TEACHERS][record_id] = record
    return _enrich_teacher(store, record)


def get_teacher(store: dict[str, Any], teacher_id: str) -> Optional[dict]:
    record = store[TEACHERS].get(teacher_id)
    if not record:
        return None
    return _enrich_teacher(store, record)


def get_teachers(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[TEACHERS].values())
    
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("first_name", "").lower()
            or search_lower in i.get("last_name", "").lower()
            or search_lower in i.get("email", "").lower()
        ]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    items.sort(key=lambda i: i.get("first_name", ""))
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_teacher(store, t) for t in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_teacher(store: dict[str, Any], teacher_id: str, data: TeacherUpdate) -> Optional[dict]:
    record = store[TEACHERS].get(teacher_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "email" in update_data and update_data["email"] != record["email"]:
        for teacher in store[TEACHERS].values():
            if teacher["email"] == update_data["email"] and teacher["id"] != teacher_id:
                return {"error": "Email already exists"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_teacher(store, record)


def delete_teacher(store: dict[str, Any], teacher_id: str) -> bool:
    if teacher_id not in store[TEACHERS]:
        return False
    
    del store[TEACHERS][teacher_id]
    
    for cs in store[CLASS_SECTIONS].values():
        if cs.get("teacher_id") == teacher_id:
            cs["teacher_id"] = None
            cs["updated_at"] = datetime.utcnow()
    
    return True


def _enrich_teacher(store: dict[str, Any], teacher: dict) -> dict:
    count = sum(
        1 for cs in store[CLASS_SECTIONS].values()
        if cs.get("teacher_id") == teacher["id"]
    )
    return {
        **teacher,
        "full_name": f"{teacher['first_name']} {teacher['last_name']}",
        "assigned_classes_count": count,
    }


# Class Section functions
def create_class_section(store: dict[str, Any], data: ClassSectionCreate) -> dict:
    for cs in store[CLASS_SECTIONS].values():
        if (cs["class_name"] == data.class_name 
            and cs["section"] == data.section 
            and cs["academic_year"] == data.academic_year):
            return {"error": "Class section with same class, section, and academic year already exists"}
    
    if data.teacher_id and data.teacher_id not in store[TEACHERS]:
        return {"error": "Teacher not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[CLASS_SECTIONS][record_id] = record
    return _enrich_class_section(store, record)


def get_class_section(store: dict[str, Any], class_section_id: str) -> Optional[dict]:
    record = store[CLASS_SECTIONS].get(class_section_id)
    if not record:
        return None
    return _enrich_class_section(store, record)


def get_class_sections(
    store: dict[str, Any],
    class_name: str = None,
    section: str = None,
    academic_year: str = None,
    teacher_id: str = None,
    sort_by: str = "class_name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[CLASS_SECTIONS].values())
    
    if class_name:
        items = [i for i in items if i.get("class_name") == class_name]
    
    if section:
        items = [i for i in items if i.get("section") == section]
    
    if academic_year:
        items = [i for i in items if i.get("academic_year") == academic_year]
    
    if teacher_id:
        items = [i for i in items if i.get("teacher_id") == teacher_id]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_class_section(store, cs) for cs in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_class_section(store: dict[str, Any], class_section_id: str, data: ClassSectionUpdate) -> Optional[dict]:
    record = store[CLASS_SECTIONS].get(class_section_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    new_class = update_data.get("class_name", record["class_name"])
    new_section = update_data.get("section", record["section"])
    new_year = update_data.get("academic_year", record["academic_year"])
    
    for cs in store[CLASS_SECTIONS].values():
        if cs["id"] != class_section_id:
            if (cs["class_name"] == new_class 
                and cs["section"] == new_section 
                and cs["academic_year"] == new_year):
                return {"error": "Class section with same class, section, and academic year already exists"}
    
    if "teacher_id" in update_data and update_data["teacher_id"]:
        if update_data["teacher_id"] not in store[TEACHERS]:
            return {"error": "Teacher not found"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_class_section(store, record)


def delete_class_section(store: dict[str, Any], class_section_id: str) -> bool:
    if class_section_id not in store[CLASS_SECTIONS]:
        return False
    
    del store[CLASS_SECTIONS][class_section_id]
    
    to_delete = [
        aid for aid, att in store[ATTENDANCE].items()
        if att.get("class_section_id") == class_section_id
    ]
    for aid in to_delete:
        del store[ATTENDANCE][aid]
    
    return True


def get_class_section_students(store: dict[str, Any], class_section_id: str) -> Optional[dict]:
    cs = store[CLASS_SECTIONS].get(class_section_id)
    if not cs:
        return None
    
    students = [
        s for s in store[STUDENTS].values()
        if s.get("class_name") == cs["class_name"]
        and s.get("section") == cs["section"]
        and s.get("status") == "active"
    ]
    
    students.sort(key=lambda s: s.get("roll_number", ""))
    
    return {
        "items": students,
        "total": len(students),
    }


def _enrich_class_section(store: dict[str, Any], cs: dict) -> dict:
    teacher_name = None
    if cs.get("teacher_id"):
        teacher = store[TEACHERS].get(cs["teacher_id"])
        if teacher:
            teacher_name = f"{teacher['first_name']} {teacher['last_name']}"
    
    return {
        **cs,
        "teacher_name": teacher_name,
    }


# Attendance functions
def create_attendance(store: dict[str, Any], data: AttendanceCreate) -> dict:
    if data.student_id not in store[STUDENTS]:
        return {"error": "Student not found"}
    
    if data.class_section_id not in store[CLASS_SECTIONS]:
        return {"error": "Class section not found"}
    
    for att in store[ATTENDANCE].values():
        if att["student_id"] == data.student_id and att["date"] == data.date:
            return {"error": "Attendance record already exists for this student on this date"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "submitted_at": now,
        "created_at": now,
        "updated_at": now,
    }
    store[ATTENDANCE][record_id] = record
    return _enrich_attendance(store, record)


def get_attendance(store: dict[str, Any], attendance_id: str) -> Optional[dict]:
    record = store[ATTENDANCE].get(attendance_id)
    if not record:
        return None
    return _enrich_attendance(store, record)


def get_attendance_list(
    store: dict[str, Any],
    class_section_id: str = None,
    student_id: str = None,
    date_param: date = None,
    date_from: date = None,
    date_to: date = None,
    status: str = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[ATTENDANCE].values())
    
    if class_section_id:
        items = [i for i in items if i.get("class_section_id") == class_section_id]
    
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    
    if date_param:
        items = [i for i in items if i.get("date") == date_param]
    
    if date_from:
        items = [i for i in items if i.get("date") and i["date"] >= date_from]
    
    if date_to:
        items = [i for i in items if i.get("date") and i["date"] <= date_to]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    items.sort(key=lambda i: (i.get("date") or date.min, i.get("created_at") or datetime.min), reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_attendance(store, att) for att in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_attendance(store: dict[str, Any], attendance_id: str, data: AttendanceUpdate) -> Optional[dict]:
    record = store[ATTENDANCE].get(attendance_id)
    if not record:
        return None
    
    submitted_at = record.get("submitted_at")
    if submitted_at:
        if isinstance(submitted_at, datetime):
            time_diff = datetime.utcnow() - submitted_at
            if time_diff > timedelta(hours=24):
                return {"error": "Correction window expired. Attendance can only be corrected within 24 hours of submission."}
    
    update_data = data.model_dump(exclude_unset=True)
    update_data.pop("correction_reason", None)
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_attendance(store, record)


def create_bulk_attendance(store: dict[str, Any], data: BulkAttendanceCreate) -> dict:
    if data.class_section_id not in store[CLASS_SECTIONS]:
        return {"error": "Class section not found"}
    
    for rec in data.records:
        if rec.student_id not in store[STUDENTS]:
            return {"error": f"Student {rec.student_id} not found"}
    
    created = 0
    updated = 0
    now = datetime.utcnow()
    
    for rec in data.records:
        existing = None
        for att in store[ATTENDANCE].values():
            if att["student_id"] == rec.student_id and att["date"] == data.date:
                existing = att
                break
        
        if existing:
            existing["status"] = rec.status
            existing["remarks"] = rec.remarks or data.class_remarks
            existing["updated_at"] = now
            updated += 1
        else:
            record_id = str(uuid.uuid4())
            record = {
                "id": record_id,
                "student_id": rec.student_id,
                "class_section_id": data.class_section_id,
                "date": data.date,
                "status": rec.status,
                "remarks": rec.remarks or data.class_remarks,
                "submitted_at": now,
                "created_at": now,
                "updated_at": now,
            }
            store[ATTENDANCE][record_id] = record
            created += 1
    
    return {
        "message": "Bulk attendance submitted successfully",
        "records_created": created,
        "records_updated": updated,
    }


def get_attendance_summary(
    store: dict[str, Any],
    class_section_id: str = None,
    date_from: date = None,
    date_to: date = None
) -> dict:
    items = list(store[ATTENDANCE].values())
    
    if class_section_id:
        items = [i for i in items if i.get("class_section_id") == class_section_id]
    
    if date_from:
        items = [i for i in items if i.get("date") and i["date"] >= date_from]
    
    if date_to:
        items = [i for i in items if i.get("date") and i["date"] <= date_to]
    
    unique_students = set(i["student_id"] for i in items)
    total_students = len(unique_students)
    
    total_present = sum(1 for i in items if i.get("status") == "present")
    total_absent = sum(1 for i in items if i.get("status") == "absent")
    total_leave = sum(1 for i in items if i.get("status") == "leave")
    total_half_day = sum(1 for i in items if i.get("status") == "half_day")
    
    total_records = len(items)
    if total_records > 0:
        attendance_percentage = ((total_present + total_half_day * 0.5) / total_records) * 100
    else:
        attendance_percentage = 0.0
    
    return {
        "total_students": total_students,
        "total_present": total_present,
        "total_absent": total_absent,
        "total_leave": total_leave,
        "total_half_day": total_half_day,
        "attendance_percentage": round(attendance_percentage, 2),
        "date_range": {
            "from": date_from.isoformat() if date_from else "",
            "to": date_to.isoformat() if date_to else "",
        },
    }


def _enrich_attendance(store: dict[str, Any], att: dict) -> dict:
    student = store[STUDENTS].get(att["student_id"], {})
    cs = store[CLASS_SECTIONS].get(att["class_section_id"], {})
    
    return {
        **att,
        "student_name": student.get("name", ""),
        "student_roll_number": student.get("roll_number", ""),
        "class_name": cs.get("class_name", ""),
        "section": cs.get("section", ""),
    }


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    active_students = [s for s in store[STUDENTS].values() if s.get("status") == "active"]
    active_teachers = [t for t in store[TEACHERS].values() if t.get("status") == "active"]
    total_class_sections = len(store[CLASS_SECTIONS])
    
    today = date.today()
    today_attendance = [a for a in store[ATTENDANCE].values() if a.get("date") == today]
    
    today_present = sum(1 for a in today_attendance if a.get("status") == "present")
    today_absent = sum(1 for a in today_attendance if a.get("status") == "absent")
    today_half_day = sum(1 for a in today_attendance if a.get("status") == "half_day")
    
    total_today = len(today_attendance)
    if total_today > 0:
        today_attendance_percentage = ((today_present + today_half_day * 0.5) / total_today) * 100
    else:
        today_attendance_percentage = None
    
    classes_with_attendance_today = set(a["class_section_id"] for a in today_attendance)
    classes_submitted_today = len(classes_with_attendance_today)
    classes_pending_today = total_class_sections - classes_submitted_today
    
    return {
        "total_students": len(active_students),
        "total_teachers": len(active_teachers),
        "total_class_sections": total_class_sections,
        "today_attendance_percentage": round(today_attendance_percentage, 2) if today_attendance_percentage is not None else None,
        "today_present": today_present,
        "today_absent": today_absent,
        "classes_submitted_today": classes_submitted_today,
        "classes_pending_today": max(0, classes_pending_today),
    }


def get_recent_attendance(store: dict[str, Any], limit: int = 10) -> dict:
    grouped = {}
    for att in store[ATTENDANCE].values():
        key = (att["class_section_id"], att["date"])
        if key not in grouped:
            grouped[key] = {
                "class_section_id": att["class_section_id"],
                "date": att["date"],
                "records": [],
                "submitted_at": att["submitted_at"],
            }
        grouped[key]["records"].append(att)
        if att["submitted_at"] > grouped[key]["submitted_at"]:
            grouped[key]["submitted_at"] = att["submitted_at"]
    
    items = list(grouped.values())
    items.sort(key=lambda x: x["submitted_at"], reverse=True)
    items = items[:limit]
    
    result = []
    for item in items:
        cs = store[CLASS_SECTIONS].get(item["class_section_id"], {})
        present_count = sum(1 for r in item["records"] if r.get("status") == "present")
        absent_count = sum(1 for r in item["records"] if r.get("status") == "absent")
        total_count = len(item["records"])
        
        result.append({
            "class_section_id": item["class_section_id"],
            "class_name": cs.get("class_name", ""),
            "section": cs.get("section", ""),
            "date": item["date"],
            "present_count": present_count,
            "absent_count": absent_count,
            "total_count": total_count,
            "submitted_at": item["submitted_at"],
        })
    
    return {"items": result}


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    
    store = get_store()
    
    if store[STUDENTS]:
        return
    
    now = datetime.utcnow()
    today = date.today()
    
    teacher1_id = str(uuid.uuid4())
    teacher2_id = str(uuid.uuid4())
    teacher3_id = str(uuid.uuid4())
    
    store[TEACHERS][teacher1_id] = {
        "id": teacher1_id,
        "first_name": "Sarah",
        "last_name": "Johnson",
        "email": "sarah.johnson@school.edu",
        "phone": "+1-555-0101",
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    
    store[TEACHERS][teacher2_id] = {
        "id": teacher2_id,
        "first_name": "Michael",
        "last_name": "Chen",
        "email": "michael.chen@school.edu",
        "phone": "+1-555-0102",
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    
    store[TEACHERS][teacher3_id] = {
        "id": teacher3_id,
        "first_name": "Emily",
        "last_name": "Williams",
        "email": "emily.williams@school.edu",
        "phone": "+1-555-0103",
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    
    cs1_id = str(uuid.uuid4())
    cs2_id = str(uuid.uuid4())
    cs3_id = str(uuid.uuid4())
    cs4_id = str(uuid.uuid4())
    
    store[CLASS_SECTIONS][cs1_id] = {
        "id": cs1_id,
        "class_name": "10",
        "section": "A",
        "strength": 30,
        "room_number": "101",
        "teacher_id": teacher1_id,
        "academic_year": "2024-25",
        "created_at": now,
        "updated_at": now,
    }
    
    store[CLASS_SECTIONS][cs2_id] = {
        "id": cs2_id,
        "class_name": "10",
        "section": "B",
        "strength": 28,
        "room_number": "102",
        "teacher_id": teacher2_id,
        "academic_year": "2024-25",
        "created_at": now,
        "updated_at": now,
    }
    
    store[CLASS_SECTIONS][cs3_id] = {
        "id": cs3_id,
        "class_name": "9",
        "section": "A",
        "strength": 32,
        "room_number": "201",
        "teacher_id": teacher3_id,
        "academic_year": "2024-25",
        "created_at": now,
        "updated_at": now,
    }
    
    store[CLASS_SECTIONS][cs4_id] = {
        "id": cs4_id,
        "class_name": "9",
        "section": "B",
        "strength": 30,
        "room_number": "202",
        "teacher_id": None,
        "academic_year": "2024-25",
        "created_at": now,
        "updated_at": now,
    }
    
    students_data = [
        {"name": "Alice Thompson", "roll_number": "10A001", "class_name": "10", "section": "A", "dob": date(2009, 3, 15), "contact": "+1-555-1001"},
        {"name": "Bob Martinez", "roll_number": "10A002", "class_name": "10", "section": "A", "dob": date(2009, 5, 22), "contact": "+1-555-1002"},
        {"name": "Carol Davis", "roll_number": "10A003", "class_name": "10", "section": "A", "dob": date(2009, 7, 8), "contact": "+1-555-1003"},
        {"name": "David Lee", "roll_number": "10A004", "class_name": "10", "section": "A", "dob": date(2009, 1, 30), "contact": "+1-555-1004"},
        {"name": "Emma Wilson", "roll_number": "10B001", "class_name": "10", "section": "B", "dob": date(2009, 11, 12), "contact": "+1-555-1005"},
        {"name": "Frank Brown", "roll_number": "10B002", "class_name": "10", "section": "B", "dob": date(2009, 9, 3), "contact": "+1-555-1006"},
        {"name": "Grace Kim", "roll_number": "9A001", "class_name": "9", "section": "A", "dob": date(2010, 4, 18), "contact": "+1-555-1007"},
        {"name": "Henry Patel", "roll_number": "9A002", "class_name": "9", "section": "A", "dob": date(2010, 6, 25), "contact": "+1-555-1008"},
        {"name": "Isabella Garcia", "roll_number": "9B001", "class_name": "9", "section": "B", "dob": date(2010, 2, 14), "contact": "+1-555-1009"},
        {"name": "Jack Robinson", "roll_number": "9B002", "class_name": "9", "section": "B", "dob": date(2010, 8, 7), "contact": "+1-555-1010"},
    ]
    
    student_ids = {}
    for sd in students_data:
        sid = str(uuid.uuid4())
        student_ids[sd["roll_number"]] = sid
        store[STUDENTS][sid] = {
            "id": sid,
            "name": sd["name"],
            "roll_number": sd["roll_number"],
            "class_name": sd["class_name"],
            "section": sd["section"],
            "date_of_birth": sd["dob"],
            "parent_contact": sd["contact"],
            "status": "active",
            "created_at": now,
            "updated_at": now,
        }
    
    yesterday = today - timedelta(days=1)
    
    attendance_data = [
        (student_ids["10A001"], cs1_id, yesterday, "present"),
        (student_ids["10A002"], cs1_id, yesterday, "present"),
        (student_ids["10A003"], cs1_id, yesterday, "absent"),
        (student_ids["10A004"], cs1_id, yesterday, "present"),
        (student_ids["10B001"], cs2_id, yesterday, "present"),
        (student_ids["10B002"], cs2_id, yesterday, "leave"),
        (student_ids["9A001"], cs3_id, yesterday, "present"),
        (student_ids["9A002"], cs3_id, yesterday, "half_day"),
    ]
    
    for student_id, class_section_id, att_date, status in attendance_data:
        att_id = str(uuid.uuid4())
        submitted = now - timedelta(hours=20)
        store[ATTENDANCE][att_id] = {
            "id": att_id,
            "student_id": student_id,
            "class_section_id": class_section_id,
            "date": att_date,
            "status": status,
            "remarks": None,
            "submitted_at": submitted,
            "created_at": submitted,
            "updated_at": submitted,
        }