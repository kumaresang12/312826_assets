import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    ClassCreate,
    ClassUpdate,
    StudentCreate,
    StudentUpdate,
    AttendanceCreate,
    AttendanceUpdate,
    AttendanceDraftCreate,
)
from src.database import get_store


# Collection names
CLASSES = "classes"
STUDENTS = "students"
ATTENDANCE = "attendance"
DRAFTS = "attendance_drafts"
AUDIT_LOGS = "audit_logs"


def _get_class_name(store: dict[str, Any], class_id: str) -> Optional[str]:
    """Get formatted class name from class_id."""
    cls = store[CLASSES].get(class_id)
    if cls:
        return f"{cls['name']} - {cls['section']}"
    return None


def _get_student_count(store: dict[str, Any], class_id: str) -> int:
    """Count students in a class."""
    return sum(
        1 for s in store[STUDENTS].values() if s.get("class_id") == class_id
    )


def _enrich_student(store: dict[str, Any], student: dict) -> dict:
    """Add class_name to student record."""
    result = dict(student)
    result["class_name"] = _get_class_name(store, student.get("class_id", ""))
    return result


def _enrich_attendance(store: dict[str, Any], attendance: dict) -> dict:
    """Add computed fields to attendance record."""
    result = dict(attendance)
    result["class_name"] = _get_class_name(store, attendance.get("class_id", ""))
    
    records = attendance.get("records", [])
    enriched_records = []
    for rec in records:
        enriched_rec = dict(rec)
        student = store[STUDENTS].get(rec.get("student_id", ""))
        if student:
            enriched_rec["student_name"] = student.get("name")
            enriched_rec["roll_number"] = student.get("roll_number")
        enriched_records.append(enriched_rec)
    result["records"] = enriched_records
    
    result["present_count"] = sum(1 for r in records if r.get("status") == "present")
    result["absent_count"] = sum(1 for r in records if r.get("status") == "absent")
    result["total_count"] = len(records)
    
    # Check if editable (within 7 days)
    attendance_date = attendance.get("date")
    if isinstance(attendance_date, str):
        attendance_date = date.fromisoformat(attendance_date)
    today = date.today()
    result["is_editable"] = attendance_date >= (today - timedelta(days=7))
    
    return result


# Class functions
def create_class(store: dict[str, Any], data: ClassCreate) -> Optional[dict]:
    """Create new class with name/section/academic_year."""
    # Check for duplicate
    for cls in store[CLASSES].values():
        if (
            cls.get("name") == data.name
            and cls.get("section") == data.section
            and cls.get("academic_year") == data.academic_year
        ):
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "section": data.section,
        "academic_year": data.academic_year,
        "student_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store[CLASSES][record_id] = record
    return record


def get_classes(
    store: dict[str, Any],
    academic_year: Optional[str] = None,
    search: Optional[str] = None,
    sort_by: str = "name",
    order: str = "asc",
) -> list:
    """Filter by academic_year and search on name/section."""
    items = list(store[CLASSES].values())
    
    if academic_year:
        items = [i for i in items if i.get("academic_year") == academic_year]
    
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("section", "")).lower()
        ]
    
    # Update student counts
    for item in items:
        item["student_count"] = _get_student_count(store, item["id"])
    
    # Sort
    reverse = order == "desc"
    if sort_by == "student_count":
        items.sort(key=lambda i: i.get("student_count", 0), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    return items


def get_class(store: dict[str, Any], class_id: str) -> Optional[dict]:
    """Return class by ID."""
    cls = store[CLASSES].get(class_id)
    if cls:
        result = dict(cls)
        result["student_count"] = _get_student_count(store, class_id)
        return result
    return None


def update_class(store: dict[str, Any], class_id: str, data: ClassUpdate) -> Optional[dict]:
    """Partial update of name/section/academic_year."""
    record = store[CLASSES].get(class_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        if value is not None:
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    result = dict(record)
    result["student_count"] = _get_student_count(store, class_id)
    return result


def delete_class(store: dict[str, Any], class_id: str) -> bool:
    """Delete class with cascade to students, attendance, drafts."""
    if class_id not in store[CLASSES]:
        return False
    
    # Cascade delete students
    student_ids_to_delete = [
        sid for sid, s in store[STUDENTS].items() if s.get("class_id") == class_id
    ]
    for sid in student_ids_to_delete:
        del store[STUDENTS][sid]
    
    # Cascade delete attendance
    attendance_ids_to_delete = [
        aid for aid, a in store[ATTENDANCE].items() if a.get("class_id") == class_id
    ]
    for aid in attendance_ids_to_delete:
        # Also delete associated audit logs
        audit_ids_to_delete = [
            lid for lid, log in store[AUDIT_LOGS].items() if log.get("attendance_id") == aid
        ]
        for lid in audit_ids_to_delete:
            del store[AUDIT_LOGS][lid]
        del store[ATTENDANCE][aid]
    
    # Cascade delete drafts
    draft_ids_to_delete = [
        did for did, d in store[DRAFTS].items() if d.get("class_id") == class_id
    ]
    for did in draft_ids_to_delete:
        del store[DRAFTS][did]
    
    del store[CLASSES][class_id]
    return True


# Student functions
def create_student(store: dict[str, Any], data: StudentCreate) -> Optional[dict]:
    """Create student; validate unique (class_id, roll_number)."""
    # Check for duplicate roll number in class
    for student in store[STUDENTS].values():
        if (
            student.get("class_id") == data.class_id
            and student.get("roll_number") == data.roll_number
        ):
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "roll_number": data.roll_number,
        "class_id": data.class_id,
        "email": data.email,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    store[STUDENTS][record_id] = record
    return _enrich_student(store, record)


def get_students(
    store: dict[str, Any],
    class_id: Optional[str] = None,
    is_active: Optional[bool] = None,
    search: Optional[str] = None,
    sort_by: str = "roll_number",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Filter by class, active status; search on name/roll_number; paginate."""
    items = list(store[STUDENTS].values())
    
    if class_id:
        items = [i for i in items if i.get("class_id") == class_id]
    
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
    
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("roll_number", "")).lower()
        ]
    
    # Enrich with class_name
    items = [_enrich_student(store, i) for i in items]
    
    # Sort
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def get_students_by_class(
    store: dict[str, Any],
    class_id: str,
    is_active: Optional[bool] = None,
    search: Optional[str] = None,
    sort_by: str = "roll_number",
    order: str = "asc",
) -> list:
    """Get roster for specific class."""
    items = [
        i for i in store[STUDENTS].values() if i.get("class_id") == class_id
    ]
    
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
    
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("name", "")).lower()
            or search_lower in str(i.get("roll_number", "")).lower()
        ]
    
    # Enrich with class_name
    items = [_enrich_student(store, i) for i in items]
    
    # Sort
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    return items


def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    """Return student by ID."""
    student = store[STUDENTS].get(student_id)
    if student:
        return _enrich_student(store, student)
    return None


def update_student(store: dict[str, Any], student_id: str, data: StudentUpdate) -> Optional[Any]:
    """Partial update of name/roll_number/email/is_active."""
    record = store[STUDENTS].get(student_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check for duplicate roll number if updating
    if "roll_number" in update_data and update_data["roll_number"] != record.get("roll_number"):
        for student in store[STUDENTS].values():
            if (
                student.get("id") != student_id
                and student.get("class_id") == record.get("class_id")
                and student.get("roll_number") == update_data["roll_number"]
            ):
                return "duplicate"
    
    for field, value in update_data.items():
        if value is not None:
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_student(store, record)


def delete_student(store: dict[str, Any], student_id: str) -> bool:
    """Delete student record."""
    if student_id not in store[STUDENTS]:
        return False
    del store[STUDENTS][student_id]
    return True


# Attendance functions
def create_attendance(store: dict[str, Any], data: AttendanceCreate) -> Any:
    """Submit final attendance."""
    attendance_date = data.date
    today = date.today()
    
    # Validate date not in future
    if attendance_date > today:
        return "future_date"
    
    # Check for duplicate
    for att in store[ATTENDANCE].values():
        att_date = att.get("date")
        if isinstance(att_date, str):
            att_date = date.fromisoformat(att_date)
        if att.get("class_id") == data.class_id and att_date == attendance_date:
            return "duplicate"
    
    # Validate all students belong to the class
    class_student_ids = {
        s["id"] for s in store[STUDENTS].values()
        if s.get("class_id") == data.class_id and s.get("is_active", True)
    }
    for rec in data.records:
        if rec.student_id not in class_student_ids:
            return "invalid_students"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    records_data = [{"student_id": r.student_id, "status": r.status} for r in data.records]
    
    record = {
        "id": record_id,
        "class_id": data.class_id,
        "date": attendance_date,
        "records": records_data,
        "status": "submitted",
        "submitted_at": now,
        "created_at": now,
        "updated_at": now,
    }
    store[ATTENDANCE][record_id] = record
    
    # Create audit log
    audit_id = str(uuid.uuid4())
    audit_record = {
        "id": audit_id,
        "attendance_id": record_id,
        "action_type": "CREATE",
        "old_values": None,
        "new_values": {"records": records_data},
        "created_at": now,
    }
    store[AUDIT_LOGS][audit_id] = audit_record
    
    return _enrich_attendance(store, record)


def get_attendance_records(
    store: dict[str, Any],
    class_id: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    status: Optional[str] = None,
    sort_by: str = "date",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Filter by class, date range, status; paginate."""
    items = list(store[ATTENDANCE].values())
    
    if class_id:
        items = [i for i in items if i.get("class_id") == class_id]
    
    if date_from:
        items = [
            i for i in items
            if (date.fromisoformat(i["date"]) if isinstance(i["date"], str) else i["date"]) >= date_from
        ]
    
    if date_to:
        items = [
            i for i in items
            if (date.fromisoformat(i["date"]) if isinstance(i["date"], str) else i["date"]) <= date_to
        ]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Enrich items
    items = [_enrich_attendance(store, i) for i in items]
    
    # Sort
    reverse = order == "desc"
    if sort_by == "class_name":
        items.sort(key=lambda i: i.get("class_name") or "", reverse=reverse)
    elif sort_by == "date":
        items.sort(
            key=lambda i: (date.fromisoformat(i["date"]) if isinstance(i["date"], str) else i["date"]),
            reverse=reverse
        )
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start: start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def get_attendance_by_class_date(
    store: dict[str, Any], class_id: str, attendance_date: date
) -> Optional[dict]:
    """Return attendance for specific class/date combo."""
    for att in store[ATTENDANCE].values():
        att_date = att.get("date")
        if isinstance(att_date, str):
            att_date = date.fromisoformat(att_date)
        if att.get("class_id") == class_id and att_date == attendance_date:
            return _enrich_attendance(store, att)
    return None


def get_attendance(store: dict[str, Any], attendance_id: str) -> Optional[dict]:
    """Return attendance by ID."""
    att = store[ATTENDANCE].get(attendance_id)
    if att:
        return _enrich_attendance(store, att)
    return None


def update_attendance(
    store: dict[str, Any], attendance_id: str, data: AttendanceUpdate
) -> Any:
    """Edit attendance records within 7-day window."""
    record = store[ATTENDANCE].get(attendance_id)
    if not record:
        return None
    
    # Check edit window
    attendance_date = record.get("date")
    if isinstance(attendance_date, str):
        attendance_date = date.fromisoformat(attendance_date)
    today = date.today()
    if attendance_date < (today - timedelta(days=7)):
        return "not_editable"
    
    # Validate all students belong to the class
    class_id = record.get("class_id")
    class_student_ids = {
        s["id"] for s in store[STUDENTS].values()
        if s.get("class_id") == class_id and s.get("is_active", True)
    }
    for rec in data.records:
        if rec.student_id not in class_student_ids:
            return "invalid_students"
    
    old_records = record.get("records", [])
    new_records = [{"student_id": r.student_id, "status": r.status} for r in data.records]
    
    now = datetime.utcnow()
    record["records"] = new_records
    record["updated_at"] = now
    
    # Create audit log
    audit_id = str(uuid.uuid4())
    audit_record = {
        "id": audit_id,
        "attendance_id": attendance_id,
        "action_type": "EDIT",
        "old_values": {"records": old_records},
        "new_values": {"records": new_records},
        "created_at": now,
    }
    store[AUDIT_LOGS][audit_id] = audit_record
    
    return _enrich_attendance(store, record)


# Draft functions
def save_attendance_draft(
    store: dict[str, Any], class_id: str, data: AttendanceDraftCreate
) -> dict:
    """Upsert draft for (class_id, date)."""
    now = datetime.utcnow()
    records_data = [{"student_id": r.student_id, "status": r.status} for r in data.records]
    
    # Check if draft already exists
    for draft_id, draft in store[DRAFTS].items():
        draft_date = draft.get("date")
        if isinstance(draft_date, str):
            draft_date = date.fromisoformat(draft_date)
        if draft.get("class_id") == class_id and draft_date == data.date:
            # Update existing draft
            draft["records"] = records_data
            draft["last_saved_at"] = now
            return draft
    
    # Create new draft
    record_id = str(uuid.uuid4())
    record = {
        "id": record_id,
        "class_id": class_id,
        "date": data.date,
        "records": records_data,
        "last_saved_at": now,
        "created_at": now,
    }
    store[DRAFTS][record_id] = record
    return record


def get_attendance_draft(
    store: dict[str, Any], class_id: str, draft_date: date
) -> Optional[dict]:
    """Return draft for class/date."""
    for draft in store[DRAFTS].values():
        d_date = draft.get("date")
        if isinstance(d_date, str):
            d_date = date.fromisoformat(d_date)
        if draft.get("class_id") == class_id and d_date == draft_date:
            return draft
    return None


# Audit functions
def get_attendance_audit_logs(store: dict[str, Any], attendance_id: str) -> list:
    """Return all audit entries for attendance record."""
    logs = [
        log for log in store[AUDIT_LOGS].values()
        if log.get("attendance_id") == attendance_id
    ]
    logs.sort(key=lambda x: x.get("created_at", ""), reverse=True)
    return logs


# Dashboard functions
def get_dashboard_stats(
    store: dict[str, Any],
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
) -> dict:
    """Compute dashboard statistics."""
    today = date.today()
    
    total_classes = len(store[CLASSES])
    total_students = len(store[STUDENTS])
    
    # Attendance records within date range
    attendance_items = list(store[ATTENDANCE].values())
    if date_from:
        attendance_items = [
            a for a in attendance_items
            if (date.fromisoformat(a["date"]) if isinstance(a["date"], str) else a["date"]) >= date_from
        ]
    if date_to:
        attendance_items = [
            a for a in attendance_items
            if (date.fromisoformat(a["date"]) if isinstance(a["date"], str) else a["date"]) <= date_to
        ]
    
    # Attendance submitted today
    attendance_today = sum(
        1 for a in store[ATTENDANCE].values()
        if (date.fromisoformat(a["date"]) if isinstance(a["date"], str) else a["date"]) == today
        and a.get("status") == "submitted"
    )
    
    # Pending attendance today (classes without submitted attendance today)
    classes_with_attendance_today = {
        a.get("class_id") for a in store[ATTENDANCE].values()
        if (date.fromisoformat(a["date"]) if isinstance(a["date"], str) else a["date"]) == today
        and a.get("status") == "submitted"
    }
    pending_attendance_today = total_classes - len(classes_with_attendance_today)
    
    # Average attendance rate
    total_present = 0
    total_records = 0
    for att in attendance_items:
        records = att.get("records", [])
        total_records += len(records)
        total_present += sum(1 for r in records if r.get("status") == "present")
    
    average_attendance_rate = (
        (total_present / total_records * 100) if total_records > 0 else 0.0
    )
    
    # Recent attendance (last 5)
    all_attendance = list(store[ATTENDANCE].values())
    all_attendance.sort(
        key=lambda a: (
            date.fromisoformat(a["date"]) if isinstance(a["date"], str) else a["date"]
        ),
        reverse=True
    )
    recent = all_attendance[:5]
    
    recent_attendance = []
    for att in recent:
        att_date = att.get("date")
        if isinstance(att_date, str):
            att_date = date.fromisoformat(att_date)
        records = att.get("records", [])
        recent_attendance.append({
            "class_id": att.get("class_id"),
            "class_name": _get_class_name(store, att.get("class_id", "")) or "",
            "date": att_date,
            "present_count": sum(1 for r in records if r.get("status") == "present"),
            "absent_count": sum(1 for r in records if r.get("status") == "absent"),
            "status": att.get("status", "draft"),
        })
    
    return {
        "total_classes": total_classes,
        "total_students": total_students,
        "attendance_today": attendance_today,
        "pending_attendance_today": pending_attendance_today,
        "average_attendance_rate": round(average_attendance_rate, 2),
        "recent_attendance": recent_attendance,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[CLASSES]:
        return  # Already seeded
    
    # Create classes
    class1 = create_class(
        store,
        ClassCreate(name="Grade 10", section="A", academic_year="2024-2025")
    )
    class2 = create_class(
        store,
        ClassCreate(name="Grade 10", section="B", academic_year="2024-2025")
    )
    class3 = create_class(
        store,
        ClassCreate(name="Grade 11", section="A", academic_year="2024-2025")
    )
    
    # Create students for class 1
    student1 = create_student(
        store,
        StudentCreate(
            name="Alice Johnson", roll_number="001", class_id=class1["id"], email="alice@school.edu"
        )
    )
    student2 = create_student(
        store,
        StudentCreate(
            name="Bob Smith", roll_number="002", class_id=class1["id"], email="bob@school.edu"
        )
    )
    student3 = create_student(
        store,
        StudentCreate(
            name="Carol Williams", roll_number="003", class_id=class1["id"], email="carol@school.edu"
        )
    )
    
    # Create students for class 2
    student4 = create_student(
        store,
        StudentCreate(
            name="David Brown", roll_number="001", class_id=class2["id"], email="david@school.edu"
        )
    )
    student5 = create_student(
        store,
        StudentCreate(
            name="Emma Davis", roll_number="002", class_id=class2["id"], email="emma@school.edu"
        )
    )
    
    # Create students for class 3
    student6 = create_student(
        store,
        StudentCreate(
            name="Frank Miller", roll_number="001", class_id=class3["id"], email="frank@school.edu"
        )
    )
    student7 = create_student(
        store,
        StudentCreate(
            name="Grace Wilson", roll_number="002", class_id=class3["id"], email="grace@school.edu"
        )
    )
    
    # Create attendance records
    yesterday = date.today() - timedelta(days=1)
    two_days_ago = date.today() - timedelta(days=2)
    
    create_attendance(
        store,
        AttendanceCreate(
            class_id=class1["id"],
            date=yesterday,
            records=[
                {"student_id": student1["id"], "status": "present"},
                {"student_id": student2["id"], "status": "present"},
                {"student_id": student3["id"], "status": "absent"},
            ]
        )
    )
    
    create_attendance(
        store,
        AttendanceCreate(
            class_id=class1["id"],
            date=two_days_ago,
            records=[
                {"student_id": student1["id"], "status": "present"},
                {"student_id": student2["id"], "status": "absent"},
                {"student_id": student3["id"], "status": "present"},
            ]
        )
    )
    
    create_attendance(
        store,
        AttendanceCreate(
            class_id=class2["id"],
            date=yesterday,
            records=[
                {"student_id": student4["id"], "status": "present"},
                {"student_id": student5["id"], "status": "present"},
            ]
        )
    )