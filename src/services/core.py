"""Core business logic using in-memory storage."""
import csv
import io
import uuid
from datetime import date, datetime, timedelta
from typing import Any, Optional

from src.database import get_store
from src.schemas import (
    AcademicYearCreateRequest,
    AcademicYearUpdateRequest,
    AttendanceCreateRequest,
    AttendanceUpdateRequest,
    BulkAttendanceRequest,
    ClassCreateRequest,
    ClassUpdateRequest,
    DashboardWidgetsUpdateRequest,
    EmergencyContactCreateRequest,
    EmergencyContactUpdateRequest,
    MergeStudentsRequest,
    NotificationCreateRequest,
    NotificationUpdateRequest,
    ReportGenerateRequest,
    ReportScheduleCreateRequest,
    ReportScheduleUpdateRequest,
    SettingsUpdateRequest,
    StudentCreateRequest,
    StudentUpdateRequest,
    UserCreateRequest,
    UserUpdateRequest,
)

CHRONIC_THRESHOLD = 15.0
DEFAULT_USER_ID = "00000000-0000-0000-0000-000000000001"


def _now() -> datetime:
    return datetime.utcnow()


def _compute_full_name(first: str, middle: Optional[str], last: str, suffix: Optional[str]) -> str:
    parts = [first]
    if middle:
        parts.append(middle)
    parts.append(last)
    if suffix:
        parts.append(suffix)
    return " ".join(parts)


def _compute_attendance_stats(store: dict[str, Any], student_id: str) -> tuple[float, bool]:
    """Compute attendance percentage and chronic absentee status."""
    records = [r for r in store["attendance"].values() if r["student_id"] == student_id]
    if not records:
        return 100.0, False
    total = len(records)
    present_late = sum(1 for r in records if r["status"] in ("present", "late"))
    percentage = (present_late / total) * 100 if total > 0 else 100.0
    is_chronic = (100 - percentage) > CHRONIC_THRESHOLD
    return round(percentage, 2), is_chronic


def _enrich_student(store: dict[str, Any], student: dict) -> dict:
    """Add computed fields to student."""
    student["full_name"] = _compute_full_name(
        student["first_name"],
        student.get("middle_name"),
        student["last_name"],
        student.get("suffix"),
    )
    pct, chronic = _compute_attendance_stats(store, student["id"])
    student["attendance_percentage"] = pct
    student["is_chronic_absentee"] = chronic
    contacts = [c for c in store["emergency_contacts"].values() if c["student_id"] == student["id"]]
    for c in contacts:
        c["full_name"] = f"{c['first_name']} {c['last_name']}"
    student["emergency_contacts"] = sorted(contacts, key=lambda x: x.get("priority", 99))
    return student


def _log_audit(
    store: dict[str, Any],
    entity_type: str,
    entity_id: str,
    action: str,
    changes: dict,
    previous_values: Optional[dict] = None,
) -> None:
    """Log an audit entry."""
    user = list(store["users"].values())[0] if store["users"] else {"id": DEFAULT_USER_ID, "first_name": "System", "last_name": "User"}
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "action": action,
        "changes": changes,
        "previous_values": previous_values,
        "user_id": user.get("id", DEFAULT_USER_ID),
        "user_name": f"{user.get('first_name', 'System')} {user.get('last_name', 'User')}",
        "user_email": user.get("email"),
        "ip_address": "127.0.0.1",
        "user_agent": "API",
        "created_at": now,
    }
    store["audit_logs"][record_id] = record


# Student Functions
def create_student(store: dict[str, Any], data: StudentCreateRequest) -> dict:
    """Create a new student."""
    for s in store["students"].values():
        if s["student_id_number"] == data.student_id_number:
            return {"error": "Student ID number already exists"}
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["students"][record_id] = record
    _log_audit(store, "student", record_id, "create", data.model_dump())
    return _enrich_student(store, record)


def get_students(
    store: dict[str, Any],
    search: Optional[str] = None,
    grade_level: Optional[str] = None,
    section: Optional[str] = None,
    status: Optional[str] = None,
    chronic_absenteeism: Optional[bool] = None,
    sort_by: str = "last_name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Get students with filtering and pagination."""
    items = [_enrich_student(store, dict(s)) for s in store["students"].values()]
    if search:
        search_lower = search.lower()
        items = [
            i
            for i in items
            if search_lower in i.get("first_name", "").lower()
            or search_lower in i.get("last_name", "").lower()
            or search_lower in i.get("student_id_number", "").lower()
            or search_lower in (i.get("email") or "").lower()
        ]
    if grade_level:
        items = [i for i in items if i.get("grade_level") == grade_level]
    if section:
        items = [i for i in items if i.get("section") == section]
    if status:
        items = [i for i in items if i.get("status") == status]
    if chronic_absenteeism is not None:
        items = [i for i in items if i.get("is_chronic_absentee") == chronic_absenteeism]
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    return {
        "items": paginated,
        "meta": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size if page_size > 0 else 0,
        },
    }


def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    """Get a student by ID."""
    student = store["students"].get(student_id)
    if student:
        return _enrich_student(store, dict(student))
    return None


def update_student(store: dict[str, Any], student_id: str, data: StudentUpdateRequest) -> Optional[dict]:
    """Update a student."""
    record = store["students"].get(student_id)
    if not record:
        return None
    prev = dict(record)
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = _now()
    _log_audit(store, "student", student_id, "update", data.model_dump(exclude_unset=True), prev)
    return _enrich_student(store, record)


def delete_student(store: dict[str, Any], student_id: str) -> bool:
    """Delete a student."""
    if student_id not in store["students"]:
        return False
    _log_audit(store, "student", student_id, "delete", {})
    del store["students"][student_id]
    store["emergency_contacts"] = {k: v for k, v in store["emergency_contacts"].items() if v["student_id"] != student_id}
    store["attendance"] = {k: v for k, v in store["attendance"].items() if v["student_id"] != student_id}
    store["class_enrollments"] = {k: v for k, v in store["class_enrollments"].items() if v["student_id"] != student_id}
    return True


def bulk_import_students(store: dict[str, Any], content: bytes, filename: str, skip_duplicates: bool) -> dict:
    """Bulk import students from CSV."""
    errors = []
    successful = 0
    duplicates_skipped = 0
    try:
        text = content.decode("utf-8")
        reader = csv.DictReader(io.StringIO(text))
        rows = list(reader)
    except Exception as e:
        return {"total_rows": 0, "successful": 0, "failed": 1, "duplicates_skipped": 0, "errors": [{"row": 0, "field": None, "message": str(e)}]}
    for idx, row in enumerate(rows, start=1):
        try:
            student_id_number = row.get("student_id_number", "").strip()
            if not student_id_number:
                errors.append({"row": idx, "field": "student_id_number", "message": "Missing student ID number"})
                continue
            exists = any(s["student_id_number"] == student_id_number for s in store["students"].values())
            if exists:
                if skip_duplicates:
                    duplicates_skipped += 1
                    continue
                else:
                    errors.append({"row": idx, "field": "student_id_number", "message": "Duplicate student ID"})
                    continue
            dob_str = row.get("date_of_birth", "")
            try:
                dob = date.fromisoformat(dob_str) if dob_str else date.today()
            except ValueError:
                dob = date.today()
            data = StudentCreateRequest(
                student_id_number=student_id_number,
                first_name=row.get("first_name", "Unknown"),
                last_name=row.get("last_name", "Unknown"),
                date_of_birth=dob,
                grade_level=row.get("grade_level", "Unknown"),
                section=row.get("section", "A"),
            )
            create_student(store, data)
            successful += 1
        except Exception as e:
            errors.append({"row": idx, "field": None, "message": str(e)})
    return {
        "total_rows": len(rows),
        "successful": successful,
        "failed": len(errors),
        "duplicates_skipped": duplicates_skipped,
        "errors": errors,
    }


def list_duplicate_students(store: dict[str, Any], page: int = 1, page_size: int = 20) -> dict:
    """Find potential duplicate students."""
    students = list(store["students"].values())
    groups = []
    seen = set()
    for i, s1 in enumerate(students):
        if s1["id"] in seen:
            continue
        matches = []
        for j, s2 in enumerate(students):
            if i >= j or s2["id"] in seen:
                continue
            name_match = s1["first_name"].lower() == s2["first_name"].lower() and s1["last_name"].lower() == s2["last_name"].lower()
            dob_match = s1["date_of_birth"] == s2["date_of_birth"]
            if name_match and dob_match:
                matches.append(s2)
                seen.add(s2["id"])
        if matches:
            seen.add(s1["id"])
            all_students = [_enrich_student(store, dict(s1))] + [_enrich_student(store, dict(m)) for m in matches]
            groups.append({"match_score": 0.95, "match_reason": "Name and DOB match", "students": all_students})
    total = len(groups)
    start = (page - 1) * page_size
    paginated = groups[start : start + page_size]
    return {
        "items": paginated,
        "meta": {"page": page, "page_size": page_size, "total_items": total, "total_pages": (total + page_size - 1) // page_size if page_size > 0 else 0},
    }


def merge_students(store: dict[str, Any], data: MergeStudentsRequest) -> Optional[dict]:
    """Merge duplicate students into primary."""
    primary = store["students"].get(data.primary_student_id)
    if not primary:
        return None
    for sec_id in data.secondary_student_ids:
        if sec_id not in store["students"]:
            return {"error": f"Secondary student {sec_id} not found"}
    for sec_id in data.secondary_student_ids:
        for att in store["attendance"].values():
            if att["student_id"] == sec_id:
                att["student_id"] = data.primary_student_id
        for contact in store["emergency_contacts"].values():
            if contact["student_id"] == sec_id:
                contact["student_id"] = data.primary_student_id
        for enroll in store["class_enrollments"].values():
            if enroll["student_id"] == sec_id:
                enroll["student_id"] = data.primary_student_id
        del store["students"][sec_id]
    _log_audit(store, "student", data.primary_student_id, "update", {"merged": data.secondary_student_ids})
    return _enrich_student(store, primary)


def export_students(
    store: dict[str, Any],
    format: str,
    include_emergency_contacts: bool,
    grade_level: Optional[str],
    section: Optional[str],
) -> dict:
    """Export students to file."""
    items = [_enrich_student(store, dict(s)) for s in store["students"].values()]
    if grade_level:
        items = [i for i in items if i.get("grade_level") == grade_level]
    if section:
        items = [i for i in items if i.get("section") == section]
    if format == "csv":
        output = io.StringIO()
        fieldnames = ["student_id_number", "first_name", "last_name", "grade_level", "section", "status", "email"]
        writer = csv.DictWriter(output, fieldnames=fieldnames, extrasaction="ignore")
        writer.writeheader()
        for item in items:
            writer.writerow(item)
        return {"content": output.getvalue().encode(), "media_type": "text/csv", "filename": "students.csv"}
    elif format == "excel":
        output = io.StringIO()
        fieldnames = ["student_id_number", "first_name", "last_name", "grade_level", "section"]
        writer = csv.DictWriter(output, fieldnames=fieldnames, extrasaction="ignore")
        writer.writeheader()
        for item in items:
            writer.writerow(item)
        return {"content": output.getvalue().encode(), "media_type": "application/vnd.ms-excel", "filename": "students.xlsx"}
    elif format == "pdf":
        content = "Student Directory\n\n"
        for item in items:
            content += f"{item['student_id_number']}: {item['full_name']} - {item['grade_level']}\n"
        return {"content": content.encode(), "media_type": "application/pdf", "filename": "students.pdf"}
    return {"error": "Unsupported format"}


# Emergency Contact Functions
def create_emergency_contact(store: dict[str, Any], data: EmergencyContactCreateRequest) -> Optional[dict]:
    """Create an emergency contact."""
    if data.student_id not in store["students"]:
        return None
    existing = [c for c in store["emergency_contacts"].values() if c["student_id"] == data.student_id]
    if len(existing) >= 5:
        return {"error": "Maximum 5 emergency contacts per student"}
    record_id = str(uuid.uuid4())
    now = _now()
    priority = data.priority if data.priority else len(existing) + 1
    record = {
        "id": record_id,
        **data.model_dump(),
        "priority": priority,
        "created_at": now,
        "updated_at": now,
    }
    record["full_name"] = f"{record['first_name']} {record['last_name']}"
    store["emergency_contacts"][record_id] = record
    return record


def get_emergency_contacts(store: dict[str, Any], student_id: Optional[str] = None, page: int = 1, page_size: int = 20) -> dict:
    """Get emergency contacts with optional student filter."""
    items = list(store["emergency_contacts"].values())
    for item in items:
        item["full_name"] = f"{item['first_name']} {item['last_name']}"
    if student_id:
        items = [i for i in items if i["student_id"] == student_id]
    items.sort(key=lambda x: x.get("priority", 99))
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    return {
        "items": paginated,
        "meta": {"page": page, "page_size": page_size, "total_items": total, "total_pages": (total + page_size - 1) // page_size if page_size > 0 else 0},
    }


def get_emergency_contact(store: dict[str, Any], contact_id: str) -> Optional[dict]:
    """Get an emergency contact by ID."""
    contact = store["emergency_contacts"].get(contact_id)
    if contact:
        contact["full_name"] = f"{contact['first_name']} {contact['last_name']}"
    return contact


def update_emergency_contact(store: dict[str, Any], contact_id: str, data: EmergencyContactUpdateRequest) -> Optional[dict]:
    """Update an emergency contact."""
    record = store["emergency_contacts"].get(contact_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = _now()
    record["full_name"] = f"{record['first_name']} {record['last_name']}"
    return record


def delete_emergency_contact(store: dict[str, Any], contact_id: str) -> bool:
    """Delete an emergency contact."""
    if contact_id not in store["emergency_contacts"]:
        return False
    del store["emergency_contacts"][contact_id]
    return True


# Class Functions
def create_class(store: dict[str, Any], data: ClassCreateRequest) -> dict:
    """Create a new class."""
    if data.teacher_id:
        teacher = store["users"].get(data.teacher_id)
        if not teacher or teacher.get("role") not in ("teacher", "admin", "administrator"):
            return {"error": "Invalid teacher ID"}
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["classes"][record_id] = record
    return _enrich_class(store, record)


def _enrich_class(store: dict[str, Any], cls: dict) -> dict:
    """Add computed fields to class."""
    if cls.get("teacher_id"):
        teacher = store["users"].get(cls["teacher_id"])
        cls["teacher_name"] = f"{teacher['first_name']} {teacher['last_name']}" if teacher else None
    else:
        cls["teacher_name"] = None
    enrollments = [e for e in store["class_enrollments"].values() if e["class_id"] == cls["id"]]
    cls["student_count"] = len(enrollments)
    today = date.today()
    attendance_today = [
        a
        for a in store["attendance"].values()
        if a["class_id"] == cls["id"] and a["date"] == today
    ]
    if attendance_today:
        present = sum(1 for a in attendance_today if a["status"] in ("present", "late"))
        cls["attendance_percentage_today"] = round((present / len(attendance_today)) * 100, 2)
    else:
        cls["attendance_percentage_today"] = None
    return cls


def get_classes(
    store: dict[str, Any],
    search: Optional[str] = None,
    grade_level: Optional[str] = None,
    academic_year: Optional[str] = None,
    teacher_id: Optional[str] = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Get classes with filtering."""
    items = [_enrich_class(store, dict(c)) for c in store["classes"].values()]
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    if grade_level:
        items = [i for i in items if i.get("grade_level") == grade_level]
    if academic_year:
        items = [i for i in items if i.get("academic_year") == academic_year]
    if teacher_id:
        items = [i for i in items if i.get("teacher_id") == teacher_id]
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    return {
        "items": paginated,
        "meta": {"page": page, "page_size": page_size, "total_items": total, "total_pages": (total + page_size - 1) // page_size if page_size > 0 else 0},
    }


def get_class(store: dict[str, Any], class_id: str) -> Optional[dict]:
    """Get a class by ID."""
    cls = store["classes"].get(class_id)
    if cls:
        return _enrich_class(store, dict(cls))
    return None


def update_class(store: dict[str, Any], class_id: str, data: ClassUpdateRequest) -> Optional[dict]:
    """Update a class."""
    record = store["classes"].get(class_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = _now()
    return _enrich_class(store, record)


def delete_class(store: dict[str, Any], class_id: str) -> bool:
    """Delete a class."""
    if class_id not in store["classes"]:
        return False
    del store["classes"][class_id]
    store["class_enrollments"] = {k: v for k, v in store["class_enrollments"].items() if v["class_id"] != class_id}
    return True


def get_class_students(store: dict[str, Any], class_id: str, page: int = 1, page_size: int = 50) -> dict:
    """Get students enrolled in a class."""
    enrollments = [e for e in store["class_enrollments"].values() if e["class_id"] == class_id]
    student_ids = [e["student_id"] for e in enrollments]
    items = [_enrich_student(store, dict(s)) for s in store["students"].values() if s["id"] in student_ids]
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    return {
        "items": paginated,
        "meta": {"page": page, "page_size": page_size, "total_items": total, "total_pages": (total + page_size - 1) // page_size if page_size > 0 else 0},
    }


def add_student_to_class(store: dict[str, Any], class_id: str, student_id: str) -> Optional[dict]:
    """Add a student to a class."""
    if class_id not in store["classes"]:
        return None
    if student_id not in store["students"]:
        return None
    for e in store["class_enrollments"].values():
        if e["class_id"] == class_id and e["student_id"] == student_id:
            return {"error": "Student already enrolled"}
    record_id = str(uuid.uuid4())
    now = _now()
    record = {"id": record_id, "class_id": class_id, "student_id": student_id, "enrolled_at": now}
    store["class_enrollments"][record_id] = record
    return record


def remove_student_from_class(store: dict[str, Any], class_id: str, student_id: str) -> bool:
    """Remove a student from a class."""
    for eid, e in list(store["class_enrollments"].items()):
        if e["class_id"] == class_id and e["student_id"] == student_id:
            del store["class_enrollments"][eid]
            return True
    return False


# Attendance Functions
def _enrich_attendance(store: dict[str, Any], att: dict) -> dict:
    """Add computed fields to attendance."""
    student = store["students"].get(att["student_id"])
    if student:
        att["student_name"] = _compute_full_name(student["first_name"], student.get("middle_name"), student["last_name"], student.get("suffix"))
        att["student_id_number"] = student["student_id_number"]
    else:
        att["student_name"] = "Unknown"
        att["student_id_number"] = "Unknown"
    cls = store["classes"].get(att["class_id"])
    att["class_name"] = cls["name"] if cls else "Unknown"
    user = store["users"].get(att.get("marked_by_id", ""))
    att["marked_by_name"] = f"{user['first_name']} {user['last_name']}" if user else "System"
    return att


def mark_attendance(store: dict[str, Any], data: AttendanceCreateRequest) -> Optional[dict]:
    """Mark attendance for a student."""
    if data.student_id not in store["students"]:
        return None
    if data.class_id not in store["classes"]:
        return None
    for a in store["attendance"].values():
        if a["student_id"] == data.student_id and a["class_id"] == data.class_id and a["date"] == data.date:
            return {"error": "Attendance already marked for this date"}
    record_id = str(uuid.uuid4())
    now = _now()
    user = list(store["users"].values())[0] if store["users"] else None
    record = {
        "id": record_id,
        **data.model_dump(),
        "marked_by_id": user["id"] if user else DEFAULT_USER_ID,
        "is_corrected": False,
        "correction_reason": None,
        "created_at": now,
        "updated_at": now,
    }
    store["attendance"][record_id] = record
    _log_audit(store, "attendance", record_id, "create", data.model_dump())
    return _enrich_attendance(store, record)


def bulk_mark_attendance(store: dict[str, Any], data: BulkAttendanceRequest) -> Optional[dict]:
    """Bulk mark attendance for a class."""
    if data.class_id not in store["classes"]:
        return None
    records = []
    counts = {"present": 0, "absent": 0, "late": 0, "leave": 0}
    user = list(store["users"].values())[0] if store["users"] else None
    now = _now()
    for ar in data.attendance_records:
        if ar.student_id not in store["students"]:
            continue
        exists = any(
            a["student_id"] == ar.student_id and a["class_id"] == data.class_id and a["date"] == data.date
            for a in store["attendance"].values()
        )
        if exists:
            continue
        record_id = str(uuid.uuid4())
        record = {
            "id": record_id,
            "student_id": ar.student_id,
            "class_id": data.class_id,
            "date": data.date,
            "status": ar.status,
            "arrival_time": ar.arrival_time,
            "departure_time": None,
            "notes": ar.notes,
            "marked_by_id": user["id"] if user else DEFAULT_USER_ID,
            "is_corrected": False,
            "correction_reason": None,
            "created_at": now,
            "updated_at": now,
        }
        store["attendance"][record_id] = record
        records.append(_enrich_attendance(store, record))
        counts[ar.status] += 1
    enrollments = [e for e in store["class_enrollments"].values() if e["class_id"] == data.class_id]
    return {
        "class_id": data.class_id,
        "date": data.date,
        "total_students": len(enrollments),
        "marked_count": len(records),
        "present_count": counts["present"],
        "absent_count": counts["absent"],
        "late_count": counts["late"],
        "leave_count": counts["leave"],
        "attendance_records": records,
    }


def get_attendance_records(
    store: dict[str, Any],
    class_id: Optional[str] = None,
    student_id: Optional[str] = None,
    date_filter: Optional[date] = None,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    status: Optional[str] = None,
    sort_by: str = "date",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Get attendance records with filtering."""
    items = [_enrich_attendance(store, dict(a)) for a in store["attendance"].values()]
    if class_id:
        items = [i for i in items if i["class_id"] == class_id]
    if student_id:
        items = [i for i in items if i["student_id"] == student_id]
    if date_filter:
        items = [i for i in items if i["date"] == date_filter]
    if start_date:
        items = [i for i in items if i["date"] >= start_date]
    if end_date:
        items = [i for i in items if i["date"] <= end_date]
    if status:
        items = [i for i in items if i["status"] == status]
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    total = len(items)
    start_idx = (page - 1) * page_size
    paginated = items[start_idx : start_idx + page_size]
    return {
        "items": paginated,
        "meta": {"page": page, "page_size": page_size, "total_items": total, "total_pages": (total + page_size - 1) // page_size if page_size > 0 else 0},
    }


def get_attendance(store: dict[str, Any], attendance_id: str) -> Optional[dict]:
    """Get an attendance record by ID."""
    att = store["attendance"].get(attendance_id)
    if att:
        return _enrich_attendance(store, dict(att))
    return None


def update_attendance(store: dict[str, Any], attendance_id: str, data: AttendanceUpdateRequest) -> Optional[dict]:
    """Update an attendance record."""
    record = store["attendance"].get(attendance_id)
    if not record:
        return None
    prev = dict(record)
    record["status"] = data.status
    if data.arrival_time is not None:
        record["arrival_time"] = data.arrival_time
    if data.departure_time is not None:
        record["departure_time"] = data.departure_time
    if data.notes is not None:
        record["notes"] = data.notes
    record["correction_reason"] = data.correction_reason
    record["is_corrected"] = True
    record["updated_at"] = _now()
    _log_audit(store, "attendance", attendance_id, "update", data.model_dump(), prev)
    return _enrich_attendance(store, record)


def delete_attendance(store: dict[str, Any], attendance_id: str) -> bool:
    """Delete an attendance record."""
    if attendance_id not in store["attendance"]:
        return False
    _log_audit(store, "attendance", attendance_id, "delete", {})
    del store["attendance"][attendance_id]
    return True


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any], date_filter: Optional[date] = None) -> dict:
    """Get dashboard statistics."""
    today = date_filter or date.today()
    total_students = len(store["students"])
    total_classes = len(store["classes"])
    attendance_today = [a for a in store["attendance"].values() if a["date"] == today]
    present = sum(1 for a in attendance_today if a["status"] == "present")
    absent = sum(1 for a in attendance_today if a["status"] == "absent")
    late = sum(1 for a in attendance_today if a["status"] == "late")
    leave = sum(1 for a in attendance_today if a["status"] == "leave")
    marked_student_ids = {a["student_id"] for a in attendance_today}
    not_marked = total_students - len(marked_student_ids)
    total_marked = len(attendance_today)
    att_pct = round(((present + late) / total_marked) * 100, 2) if total_marked > 0 else 0.0
    chronic_count = 0
    for s in store["students"].values():
        _, is_chronic = _compute_attendance_stats(store, s["id"])
        if is_chronic:
            chronic_count += 1
    pending_notifications = sum(1 for n in store["notifications"].values() if n["status"] == "pending")
    classes_attendance = []
    for cls in store["classes"].values():
        enrollments = [e for e in store["class_enrollments"].values() if e["class_id"] == cls["id"]]
        student_count = len(enrollments)
        class_att = [a for a in attendance_today if a["class_id"] == cls["id"]]
        class_present = sum(1 for a in class_att if a["status"] in ("present", "late"))
        class_pct = round((class_present / len(class_att)) * 100, 2) if class_att else 0.0
        classes_attendance.append({
            "class_id": cls["id"],
            "class_name": cls["name"],
            "grade_level": cls["grade_level"],
            "student_count": student_count,
            "present_count": class_present,
            "attendance_percentage": class_pct,
        })
    return {
        "date": today,
        "total_students": total_students,
        "total_classes": total_classes,
        "attendance_today": {
            "present": present,
            "absent": absent,
            "late": late,
            "leave": leave,
            "not_marked": not_marked,
            "attendance_percentage": att_pct,
        },
        "chronic_absenteeism_count": chronic_count,
        "pending_notifications": pending_notifications,
        "classes_attendance": classes_attendance,
    }


def get_attendance_trends(
    store: dict[str, Any],
    period: str = "month",
    class_id: Optional[str] = None,
    grade_level: Optional[str] = None,
) -> dict:
    """Get attendance trends over time."""
    today = date.today()
    if period == "week":
        days = 7
    elif period == "month":
        days = 30
    elif period == "quarter":
        days = 90
    elif period == "year":
        days = 365
    else:
        days = 30
    start_date = today - timedelta(days=days)
    items = list(store["attendance"].values())
    if class_id:
        items = [i for i in items if i["class_id"] == class_id]
    if grade_level:
        class_ids = [c["id"] for c in store["classes"].values() if c["grade_level"] == grade_level]
        items = [i for i in items if i["class_id"] in class_ids]
    items = [i for i in items if i["date"] >= start_date and i["date"] <= today]
    by_date: dict[date, dict] = {}
    for item in items:
        d = item["date"]
        if d not in by_date:
            by_date[d] = {"present": 0, "absent": 0, "late": 0, "leave": 0, "total": 0}
        by_date[d][item["status"]] += 1
        by_date[d]["total"] += 1
    data_points = []
    for d in sorted(by_date.keys()):
        stats = by_date[d]
        pct = round(((stats["present"] + stats["late"]) / stats["total"]) * 100, 2) if stats["total"] > 0 else 0.0
        data_points.append({
            "date": d,
            "attendance_percentage": pct,
            "present": stats["present"],
            "absent": stats["absent"],
            "late": stats["late"],
            "leave": stats["leave"],
        })
    avg_pct = round(sum(dp["attendance_percentage"] for dp in data_points) / len(data_points), 2) if data_points else 0.0
    return {
        "period": period,
        "start_date": start_date,
        "end_date": today,
        "average_attendance_percentage": avg_pct,
        "data_points": data_points,
    }


def get_chronic_absenteeism_alerts(
    store: dict[str, Any],
    grade_level: Optional[str] = None,
    class_id: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Get students with chronic absenteeism."""
    students = list(store["students"].values())
    if grade_level:
        students = [s for s in students if s["grade_level"] == grade_level]
    if class_id:
        enrolled_ids = [e["student_id"] for e in store["class_enrollments"].values() if e["class_id"] == class_id]
        students = [s for s in students if s["id"] in enrolled_ids]
    chronic_students = []
    for s in students:
        pct, is_chronic = _compute_attendance_stats(store, s["id"])
        if is_chronic:
            records = [r for r in store["attendance"].values() if r["student_id"] == s["id"]]
            total_absences = sum(1 for r in records if r["status"] == "absent")
            absence_dates = [r["date"] for r in records if r["status"] == "absent"]
            last_absence = max(absence_dates) if absence_dates else None
            notification_sent = any(
                n["student_id"] == s["id"] and n["type"] == "chronic_absenteeism"
                for n in store["notifications"].values()
            )
            chronic_students.append({
                "student_id": s["id"],
                "student_name": _compute_full_name(s["first_name"], s.get("middle_name"), s["last_name"], s.get("suffix")),
                "student_id_number": s["student_id_number"],
                "grade_level": s["grade_level"],
                "section": s["section"],
                "absence_rate": round(100 - pct, 2),
                "total_absences": total_absences,
                "total_school_days": len(records),
                "last_absence_date": last_absence,
                "notification_sent": notification_sent,
            })
    total = len(chronic_students)
    start = (page - 1) * page_size
    paginated = chronic_students[start : start + page_size]
    return {
        "items": paginated,
        "meta": {"page": page, "page_size": page_size, "total_items": total, "total_pages": (total + page_size - 1) // page_size if page_size > 0 else 0},
    }


def get_dashboard_widgets(store: dict[str, Any]) -> dict:
    """Get dashboard widget configuration."""
    widgets = list(store["dashboard_widgets"].values())
    if not widgets:
        widgets = [
            {"widget_id": "stats", "widget_type": "stats_card", "title": "Statistics", "position": 1, "is_visible": True, "config": {}},
            {"widget_id": "chart", "widget_type": "attendance_chart", "title": "Attendance Chart", "position": 2, "is_visible": True, "config": {}},
            {"widget_id": "alerts", "widget_type": "chronic_alerts", "title": "Chronic Alerts", "position": 3, "is_visible": True, "config": {}},
        ]
    return {"widgets": widgets}


def update_dashboard_widgets(store: dict[str, Any], data: DashboardWidgetsUpdateRequest) -> dict:
    """Update dashboard widget configuration."""
    store["dashboard_widgets"].clear()
    for w in data.widgets:
        wid = str(uuid.uuid4())
        store["dashboard_widgets"][wid] = w.model_dump()
    return {"widgets": data.widgets}


# Notification Functions
def create_notification(store: dict[str, Any], data: NotificationCreateRequest) -> Optional[dict]:
    """Create a notification."""
    recipient = store["users"].get(data.recipient_id)
    if not recipient:
        return None
    record_id = str(uuid.uuid4())
    now = _now()
    student = store["students"].get(data.student_id) if data.student_id else None
    record = {
        "id": record_id,
        **data.model_dump(),
        "recipient_name": f"{recipient['first_name']} {recipient['last_name']}",
        "recipient_email": recipient.get("email"),
        "recipient_phone": recipient.get("phone"),
        "student_name": _compute_full_name(student["first_name"], student.get("middle_name"), student["last_name"], student.get("suffix")) if student else None,
        "status": "pending",
        "sent_at": None,
        "read_at": None,
        "error_message": None,
        "retry_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["notifications"][record_id] = record
    return record


def get_notifications(
    store: dict[str, Any],
    type_filter: Optional[str] = None,
    status: Optional[str] = None,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Get notifications with filtering."""
    items = list(store["notifications"].values())
    if type_filter:
        items = [i for i in items if i["type"] == type_filter]
    if status:
        items = [i for i in items if i["status"] == status]
    if start_date:
        items = [i for i in items if i["created_at"].date() >= start_date]
    if end_date:
        items = [i for i in items if i["created_at"].date() <= end_date]
    items.sort(key=lambda i: i["created_at"], reverse=True)
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    return {
        "items": paginated,
        "meta": {"page": page, "page_size": page_size, "total_items": total, "total_pages": (total + page_size - 1) // page_size if page_size > 0 else 0},
    }


def get_notification(store: dict[str, Any], notification_id: str) -> Optional[dict]:
    """Get a notification by ID."""
    return store["notifications"].get(notification_id)


def update_notification(store: dict[str, Any], notification_id: str, data: NotificationUpdateRequest) -> Optional[dict]:
    """Update a notification."""
    record = store["notifications"].get(notification_id)
    if not record:
        return None
    if data.status:
        record["status"] = data.status
        if data.status == "sent":
            record["sent_at"] = _now()
        elif data.status == "read":
            record["read_at"] = _now()
    record["updated_at"] = _now()
    return record


def delete_notification(store: dict[str, Any], notification_id: str) -> bool:
    """Delete a notification."""
    if notification_id not in store["notifications"]:
        return False
    del store["notifications"][notification_id]
    return True


def resend_notification(store: dict[str, Any], notification_id: str) -> Optional[dict]:
    """Resend a notification."""
    record = store["notifications"].get(notification_id)
    if not record:
        return None
    record["status"] = "pending"
    record["retry_count"] += 1
    record["error_message"] = None
    record["updated_at"] = _now()
    return record


# Report Functions
def generate_report(store: dict[str, Any], data: ReportGenerateRequest) -> dict:
    """Generate a report."""
    record_id = str(uuid.uuid4())
    now = _now()
    user = list(store["users"].values())[0] if store["users"] else {"id": DEFAULT_USER_ID, "first_name": "System", "last_name": "User"}
    record = {
        "id": record_id,
        "type": data.type,
        "format": data.format,
        "status": "completed",
        "file_name": f"{data.type}_{now.strftime('%Y%m%d')}.{data.format}",
        "file_size": 1024,
        "file_url": f"/reports/{record_id}/download",
        "parameters": data.model_dump(),
        "generated_by_id": user["id"],
        "generated_by_name": f"{user['first_name']} {user['last_name']}",
        "error_message": None,
        "started_at": now,
        "completed_at": now,
        "created_at": now,
        "updated_at": now,
    }
    store["reports"][record_id] = record
    return record


def get_reports(
    store: dict[str, Any],
    type_filter: Optional[str] = None,
    status: Optional[str] = None,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Get reports with filtering."""
    items = list(store["reports"].values())
    if type_filter:
        items = [i for i in items if i["type"] == type_filter]
    if status:
        items = [i for i in items if i["status"] == status]
    if start_date:
        items = [i for i in items if i["created_at"].date() >= start_date]
    if end_date:
        items = [i for i in items if i["created_at"].date() <= end_date]
    items.sort(key=lambda i: i["created_at"], reverse=True)
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    return {
        "items": paginated,
        "meta": {"page": page, "page_size": page_size, "total_items": total, "total_pages": (total + page_size - 1) // page_size if page_size > 0 else 0},
    }


def get_report(store: dict[str, Any], report_id: str) -> Optional[dict]:
    """Get a report by ID."""
    return store["reports"].get(report_id)


def delete_report(store: dict[str, Any], report_id: str) -> bool:
    """Delete a report."""
    if report_id not in store["reports"]:
        return False
    del store["reports"][report_id]
    return True


def download_report(store: dict[str, Any], report_id: str) -> Optional[dict]:
    """Download a report file."""
    report = store["reports"].get(report_id)
    if not report or report["status"] != "completed":
        return None
    content = f"Report: {report['type']}\nGenerated: {report['completed_at']}\n"
    media_types = {"pdf": "application/pdf", "excel": "application/vnd.ms-excel", "csv": "text/csv"}
    return {
        "content": content.encode(),
        "media_type": media_types.get(report["format"], "application/octet-stream"),
        "filename": report["file_name"],
    }


# Report Schedule Functions
def create_report_schedule(store: dict[str, Any], data: ReportScheduleCreateRequest) -> dict:
    """Create a report schedule."""
    record_id = str(uuid.uuid4())
    now = _now()
    user = list(store["users"].values())[0] if store["users"] else {"id": DEFAULT_USER_ID, "first_name": "System", "last_name": "User"}
    next_run = now + timedelta(days=1)
    cls = store["classes"].get(data.class_id) if data.class_id else None
    record = {
        "id": record_id,
        **data.model_dump(),
        "class_name": cls["name"] if cls else None,
        "last_run_at": None,
        "next_run_at": next_run,
        "created_by_id": user["id"],
        "created_by_name": f"{user['first_name']} {user['last_name']}",
        "created_at": now,
        "updated_at": now,
    }
    store["report_schedules"][record_id] = record
    return record


def get_report_schedules(
    store: dict[str, Any],
    type_filter: Optional[str] = None,
    is_active: Optional[bool] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Get report schedules with filtering."""
    items = list(store["report_schedules"].values())
    if type_filter:
        items = [i for i in items if i["type"] == type_filter]
    if is_active is not None:
        items = [i for i in items if i["is_active"] == is_active]
    items.sort(key=lambda i: i["created_at"], reverse=True)
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    return {
        "items": paginated,
        "meta": {"page": page, "page_size": page_size, "total_items": total, "total_pages": (total + page_size - 1) // page_size if page_size > 0 else 0},
    }


def get_report_schedule(store: dict[str, Any], schedule_id: str) -> Optional[dict]:
    """Get a report schedule by ID."""
    return store["report_schedules"].get(schedule_id)


def update_report_schedule(store: dict[str, Any], schedule_id: str, data: ReportScheduleUpdateRequest) -> Optional[dict]:
    """Update a report schedule."""
    record = store["report_schedules"].get(schedule_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = _now()
    return record


def delete_report_schedule(store: dict[str, Any], schedule_id: str) -> bool:
    """Delete a report schedule."""
    if schedule_id not in store["report_schedules"]:
        return False
    del store["report_schedules"][schedule_id]
    return True


# User Functions
def create_user(store: dict[str, Any], data: UserCreateRequest) -> dict:
    """Create a new user."""
    for u in store["users"].values():
        if u["email"] == data.email:
            return {"error": "Email already exists"}
    record_id = str(uuid.uuid4())
    now = _now()
    record = {
        "id": record_id,
        **data.model_dump(),
        "full_name": f"{data.first_name} {data.last_name}",
        "last_login_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["users"][record_id] = record
    return record


def get_users(
    store: dict[str, Any],
    search: Optional[str] = None,
    role: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "last_name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Get users with filtering."""
    items = list(store["users"].values())
    for item in items:
        item["full_name"] = f"{item['first_name']} {item['last_name']}"
    if search:
        search_lower = search.lower()
        items = [
            i
            for i in items
            if search_lower in i.get("first_name", "").lower()
            or search_lower in i.get("last_name", "").lower()
            or search_lower in i.get("email", "").lower()
        ]
    if role:
        items = [i for i in items if i.get("role") == role]
    if status:
        items = [i for i in items if i.get("status") == status]
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    return {
        "items": paginated,
        "meta": {"page": page, "page_size": page_size, "total_items": total, "total_pages": (total + page_size - 1) // page_size if page_size > 0 else 0},
    }


def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    """Get a user by ID."""
    user = store["users"].get(user_id)
    if user:
        user["full_name"] = f"{user['first_name']} {user['last_name']}"
    return user


def update_user(store: dict[str, Any], user_id: str, data: UserUpdateRequest) -> Optional[dict]:
    """Update a user."""
    record = store["users"].get(user_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = _now()
    record["full_name"] = f"{record['first_name']} {record['last_name']}"
    return record


def delete_user(store: dict[str, Any], user_id: str) -> bool:
    """Delete a user."""
    if user_id not in store["users"]:
        return False
    del store["users"][user_id]
    return True


# Audit Log Functions
def get_audit_logs(
    store: dict[str, Any],
    entity_type: Optional[str] = None,
    entity_id: Optional[str] = None,
    action: Optional[str] = None,
    user_id: Optional[str] = None,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Get audit logs with filtering."""
    items = list(store["audit_logs"].values())
    if entity_type:
        items = [i for i in items if i["entity_type"] == entity_type]
    if entity_id:
        items = [i for i in items if i["entity_id"] == entity_id]
    if action:
        items = [i for i in items if i["action"] == action]
    if user_id:
        items = [i for i in items if i["user_id"] == user_id]
    items.sort(key=lambda i: i["created_at"], reverse=True)
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    return {
        "items": paginated,
        "meta": {"page": page, "page_size": page_size, "total_items": total, "total_pages": (total + page_size - 1) // page_size if page_size > 0 else 0},
    }


def get_audit_log(store: dict[str, Any], log_id: str) -> Optional[dict]:
    """Get an audit log by ID."""
    return store["audit_logs"].get(log_id)


def get_entity_audit_trail(
    store: dict[str, Any],
    entity_type: str,
    entity_id: str,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Get audit trail for a specific entity."""
    items = [i for i in store["audit_logs"].values() if i["entity_type"] == entity_type and i["entity_id"] == entity_id]
    items.sort(key=lambda i: i["created_at"], reverse=True)
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    return {
        "items": paginated,
        "meta": {"page": page, "page_size": page_size, "total_items": total, "total_pages": (total + page_size - 1) // page_size if page_size > 0 else 0},
    }


# Settings Functions
def get_settings(store: dict[str, Any]) -> dict:
    """Get system settings."""
    if not store["settings"]:
        store["settings"]["default"] = {
            "school_name": "Lincoln Elementary School",
            "school_address": "123 Main Street, Springfield, IL 62701",
            "school_phone": "(555) 123-4567",
            "school_email": "info@lincolnelementary.edu",
            "timezone": "America/Chicago",
            "date_format": "MM/DD/YYYY",
            "time_format": "12h",
            "chronic_absenteeism_threshold": 15.0,
            "absence_notification_delay_minutes": 30,
            "auto_send_absence_notifications": True,
            "default_notification_channel": "email",
            "current_academic_year_id": None,
            "current_academic_year": None,
        }
    settings = list(store["settings"].values())[0]
    if settings.get("current_academic_year_id"):
        ay = store["academic_years"].get(settings["current_academic_year_id"])
        settings["current_academic_year"] = ay["name"] if ay else None
    return settings


def update_settings(store: dict[str, Any], data: SettingsUpdateRequest) -> dict:
    """Update system settings."""
    if not store["settings"]:
        get_settings(store)
    settings = list(store["settings"].values())[0]
    for field, value in data.model_dump(exclude_unset=True).items():
        settings[field] = value
    if settings.get("current_academic_year_id"):
        ay = store["academic_years"].get(settings["current_academic_year_id"])
        settings["current_academic_year"] = ay["name"] if ay else None
    return settings


# Academic Year Functions
def create_academic_year(store: dict[str, Any], data: AcademicYearCreateRequest) -> dict:
    """Create an academic year."""
    if data.start_date >= data.end_date:
        return {"error": "Start date must be before end date"}
    if data.is_current:
        for ay in store["academic_years"].values():
            ay["is_current"] = False
    record_id = str(uuid.uuid4())
    now = _now()
    total_days = (data.end_date - data.start_date).days
    weekdays = sum(1 for i in range(total_days) if (data.start_date + timedelta(days=i)).weekday() < 5)
    record = {
        "id": record_id,
        **data.model_dump(),
        "total_school_days": weekdays,
        "created_at": now,
        "updated_at": now,
    }
    store["academic_years"][record_id] = record
    return record


def get_academic_years(
    store: dict[str, Any],
    is_current: Optional[bool] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """Get academic years with filtering."""
    items = list(store["academic_years"].values())
    if is_current is not None:
        items = [i for i in items if i["is_current"] == is_current]
    items.sort(key=lambda i: i["start_date"], reverse=True)
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    return {
        "items": paginated,
        "meta": {"page": page, "page_size": page_size, "total_items": total, "total_pages": (total + page_size - 1) // page_size if page_size > 0 else 0},
    }


def get_academic_year(store: dict[str, Any], year_id: str) -> Optional[dict]:
    """Get an academic year by ID."""
    return store["academic_years"].get(year_id)


def update_academic_year(store: dict[str, Any], year_id: str, data: AcademicYearUpdateRequest) -> Optional[dict]:
    """Update an academic year."""
    record = store["academic_years"].get(year_id)
    if not record:
        return None
    if data.is_current:
        for ay in store["academic_years"].values():
            ay["is_current"] = False
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = _now()
    return record


def delete_academic_year(store: dict[str, Any], year_id: str) -> bool:
    """Delete an academic year."""
    if year_id not in store["academic_years"]:
        return False
    del store["academic_years"][year_id]
    return True


# Seed Data
def seed_data() -> None:
    """Populate the store with sample data."""
    store = get_store()
    if store["students"]:
        return
    now = _now()
    today = date.today()
    # Create Users
    users = [
        {"email": "admin@school.edu", "first_name": "Sarah", "last_name": "Johnson", "role": "admin", "phone": "(555) 111-2222", "status": "active"},
        {"email": "teacher1@school.edu", "first_name": "Michael", "last_name": "Chen", "role": "teacher", "phone": "(555) 222-3333", "status": "active"},
        {"email": "teacher2@school.edu", "first_name": "Emily", "last_name": "Williams", "role": "teacher", "phone": "(555) 333-4444", "status": "active"},
        {"email": "staff@school.edu", "first_name": "David", "last_name": "Martinez", "role": "office_staff", "phone": "(555) 444-5555", "status": "active"},
        {"email": "parent1@email.com", "first_name": "Jennifer", "last_name": "Thompson", "role": "parent", "phone": "(555) 555-6666", "status": "active"},
    ]
    for u in users:
        create_user(store, UserCreateRequest(**u))
    # Create Academic Year
    ay_data = AcademicYearCreateRequest(
        name="2024-2025",
        start_date=date(2024, 8, 15),
        end_date=date(2025, 6, 15),
        is_current=True,
    )
    ay = create_academic_year(store, ay_data)
    # Update settings with academic year
    update_settings(store, SettingsUpdateRequest(current_academic_year_id=ay["id"]))
    # Create Classes
    teacher_ids = [u["id"] for u in store["users"].values() if u["role"] == "teacher"]
    classes_data = [
        {"name": "Grade 3 - Section A", "grade_level": "3", "section": "A", "academic_year": "2024-2025", "teacher_id": teacher_ids[0] if teacher_ids else None, "room_number": "101", "capacity": 30},
        {"name": "Grade 3 - Section B", "grade_level": "3", "section": "B", "academic_year": "2024-2025", "teacher_id": teacher_ids[1] if len(teacher_ids) > 1 else None, "room_number": "102", "capacity": 30},
        {"name": "Grade 4 - Section A", "grade_level": "4", "section": "A", "academic_year": "2024-2025", "teacher_id": teacher_ids[0] if teacher_ids else None, "room_number": "201", "capacity": 28},
        {"name": "Grade 5 - Section A", "grade_level": "5", "section": "A", "academic_year": "2024-2025", "teacher_id": teacher_ids[1] if len(teacher_ids) > 1 else None, "room_number": "301", "capacity": 25},
    ]
    for c in classes_data:
        create_class(store, ClassCreateRequest(**c))
    class_ids = list(store["classes"].keys())
    # Create Students
    students_data = [
        {"student_id_number": "STU-2024-001", "first_name": "Emma", "middle_name": "Rose", "last_name": "Thompson", "date_of_birth": date(2015, 3, 15), "gender": "female", "grade_level": "3", "section": "A", "status": "active", "email": "emma.parent@email.com", "phone": "(555) 100-0001"},
        {"student_id_number": "STU-2024-002", "first_name": "Liam", "last_name": "Garcia", "date_of_birth": date(2015, 7, 22), "gender": "male", "grade_level": "3", "section": "A", "status": "active", "email": "liam.parent@email.com"},
        {"student_id_number": "STU-2024-003", "first_name": "Sophia", "middle_name": "Marie", "last_name": "Anderson", "date_of_birth": date(2015, 1, 8), "gender": "female", "grade_level": "3", "section": "B", "status": "active"},
        {"student_id_number": "STU-2024-004", "first_name": "Noah", "last_name": "Martinez", "date_of_birth": date(2014, 11, 30), "gender": "male", "grade_level": "4", "section": "A", "status": "active"},
        {"student_id_number": "STU-2024-005", "first_name": "Olivia", "last_name": "Johnson", "date_of_birth": date(2013, 5, 12), "gender": "female", "grade_level": "5", "section": "A", "status": "active"},
        {"student_id_number": "STU-2024-006", "first_name": "William", "middle_name": "James", "last_name": "Brown", "date_of_birth": date(2015, 9, 3), "gender": "male", "grade_level": "3", "section": "A", "status": "active"},
        {"student_id_number": "STU-2024-007", "first_name": "Ava", "last_name": "Davis", "date_of_birth": date(2014, 4, 18), "gender": "female", "grade_level": "4", "section": "A", "status": "active"},
        {"student_id_number": "STU-2024-008", "first_name": "James", "last_name": "Wilson", "date_of_birth": date(2013, 8, 25), "gender": "male", "grade_level": "5", "section": "A", "status": "inactive"},
    ]
    for s in students_data:
        create_student(store, StudentCreateRequest(**s))
    student_ids = list(store["students"].keys())
    # Create Emergency Contacts
    contacts_data = [
        {"student_id": student_ids[0], "first_name": "Jennifer", "last_name": "Thompson", "relationship": "mother", "phone_primary": "(555) 555-6666", "email": "jennifer.thompson@email.com", "is_primary": True, "can_pickup": True, "receive_notifications": True, "priority": 1},
        {"student_id": student_ids[0], "first_name": "Robert", "last_name": "Thompson", "relationship": "father", "phone_primary": "(555) 555-7777", "is_primary": False, "can_pickup": True, "receive_notifications": True, "priority": 2},
        {"student_id": student_ids[1], "first_name": "Maria", "last_name": "Garcia", "relationship": "mother", "phone_primary": "(555) 666-1111", "email": "maria.garcia@email.com", "is_primary": True, "can_pickup": True, "receive_notifications": True, "priority": 1},
        {"student_id": student_ids[2], "first_name": "Karen", "last_name": "Anderson", "relationship": "mother", "phone_primary": "(555) 777-2222", "is_primary": True, "can_pickup": True, "receive_notifications": True, "priority": 1},
        {"student_id": student_ids[3], "first_name": "Carlos", "last_name": "Martinez", "relationship": "father", "phone_primary": "(555) 888-3333", "is_primary": True, "can_pickup": True, "receive_notifications": True, "priority": 1},
        {"student_id": student_ids[4], "first_name": "Lisa", "last_name": "Johnson", "relationship": "mother", "phone_primary": "(555) 999-4444", "email": "lisa.johnson@email.com", "is_primary": True, "can_pickup": True, "receive_notifications": True, "priority": 1},
    ]
    for c in contacts_data:
        create_emergency_contact(store, EmergencyContactCreateRequest(**c))
    # Enroll students in classes
    enrollments = [
        (class_ids[0], student_ids[0]),
        (class_ids[0], student_ids[1]),
        (class_ids[0], student_ids[5]),
        (class_ids[1], student_ids[2]),
        (class_ids[2], student_ids[3]),
        (class_ids[2], student_ids[6]),
        (class_ids[3], student_ids[4]),
        (class_ids[3], student_ids[7]),
    ]
    for class_id, student_id in enrollments:
        add_student_to_class(store, class_id, student_id)
    # Create Attendance Records
    for days_ago in range(10):
        att_date = today - timedelta(days=days_ago)
        if att_date.weekday() >= 5:
            continue
        for class_id, student_id in enrollments:
            if student_id == student_ids[7]:
                continue
            if student_id == student_ids[2] and days_ago in (1, 3, 5, 7):
                status = "absent"
            elif days_ago == 2 and student_id == student_ids[0]:
                status = "late"
            else:
                status = "present"
            mark_attendance(
                store,
                AttendanceCreateRequest(
                    student_id=student_id,
                    class_id=class_id,
                    date=att_date,
                    status=status,
                    notes=None,
                ),
            )
    # Create Notifications
    parent_users = [u for u in store["users"].values() if u["role"] == "parent"]
    if parent_users:
        create_notification(
            store,
            NotificationCreateRequest(
                type="absence",
                recipient_type="parent",
                recipient_id=parent_users[0]["id"],
                student_id=student_ids[2],
                title="Student Absence Alert",
                message="Your child Sophia Anderson was marked absent today.",
                channel="email",
            ),
        )
    # Create Report Schedule
    create_report_schedule(
        store,
        ReportScheduleCreateRequest(
            name="Daily Attendance Report",
            type="daily_attendance",
            format="pdf",
            frequency="daily",
            time_of_day="16:00",
            recipients=["admin@school.edu"],
            is_active=True,
        ),
    )