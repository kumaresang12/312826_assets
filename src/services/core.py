import uuid
import hashlib
import secrets
from datetime import datetime, date, timedelta
from typing import Any, Optional
import csv
import io

from src.schemas import (
    TeacherUpdateRequest,
    ClassCreateRequest, ClassUpdateRequest,
    StudentCreateRequest, StudentUpdateRequest,
    AttendanceBulkRequest, AttendanceBulkMarkRequest, AttendanceUpdateRequest
)


def _hash_password(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()


def _generate_token() -> str:
    return secrets.token_urlsafe(32)


def login_teacher(store: dict[str, Any], email: str, password: str) -> Optional[dict]:
    teachers = store.get("teachers", {})
    password_hash = _hash_password(password)
    
    for teacher in teachers.values():
        if teacher.get("email") == email and teacher.get("password_hash") == password_hash:
            access_token = _generate_token()
            refresh_token = _generate_token()
            
            store["refresh_tokens"][refresh_token] = {
                "teacher_id": teacher["id"],
                "created_at": datetime.utcnow(),
                "expires_at": datetime.utcnow() + timedelta(days=7)
            }
            
            store["tokens_blacklist"].setdefault("access_tokens", {})
            store["tokens_blacklist"]["access_tokens"][access_token] = {
                "teacher_id": teacher["id"],
                "expires_at": datetime.utcnow() + timedelta(minutes=15)
            }
            
            return {
                "access_token": access_token,
                "refresh_token": refresh_token,
                "token_type": "Bearer",
                "expires_in": 900
            }
    return None


def logout_teacher(store: dict[str, Any], token: str) -> None:
    if "access_tokens" in store.get("tokens_blacklist", {}):
        if token in store["tokens_blacklist"]["access_tokens"]:
            del store["tokens_blacklist"]["access_tokens"][token]


def refresh_token(store: dict[str, Any], refresh_tok: str) -> Optional[dict]:
    refresh_tokens = store.get("refresh_tokens", {})
    
    if refresh_tok not in refresh_tokens:
        return None
    
    token_data = refresh_tokens[refresh_tok]
    if datetime.utcnow() > token_data["expires_at"]:
        del refresh_tokens[refresh_tok]
        return None
    
    teacher_id = token_data["teacher_id"]
    del refresh_tokens[refresh_tok]
    
    new_access_token = _generate_token()
    new_refresh_token = _generate_token()
    
    store["refresh_tokens"][new_refresh_token] = {
        "teacher_id": teacher_id,
        "created_at": datetime.utcnow(),
        "expires_at": datetime.utcnow() + timedelta(days=7)
    }
    
    store["tokens_blacklist"].setdefault("access_tokens", {})
    store["tokens_blacklist"]["access_tokens"][new_access_token] = {
        "teacher_id": teacher_id,
        "expires_at": datetime.utcnow() + timedelta(minutes=15)
    }
    
    return {
        "access_token": new_access_token,
        "refresh_token": new_refresh_token,
        "token_type": "Bearer",
        "expires_in": 900
    }


def validate_access_token(store: dict[str, Any], token: str) -> Optional[str]:
    access_tokens = store.get("tokens_blacklist", {}).get("access_tokens", {})
    
    if token not in access_tokens:
        return None
    
    token_data = access_tokens[token]
    if datetime.utcnow() > token_data["expires_at"]:
        del access_tokens[token]
        return None
    
    return token_data["teacher_id"]


def get_teacher(store: dict[str, Any], teacher_id: str) -> Optional[dict]:
    teacher = store.get("teachers", {}).get(teacher_id)
    if teacher:
        return {k: v for k, v in teacher.items() if k != "password_hash"}
    return None


def update_teacher(store: dict[str, Any], teacher_id: str, data: TeacherUpdateRequest) -> Optional[dict]:
    teacher = store.get("teachers", {}).get(teacher_id)
    if not teacher:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        if value is not None:
            teacher[field] = value
    teacher["updated_at"] = datetime.utcnow()
    
    return {k: v for k, v in teacher.items() if k != "password_hash"}


def _get_student_count(store: dict[str, Any], class_id: str) -> int:
    return sum(1 for s in store.get("students", {}).values() if s.get("class_id") == class_id)


def create_class(store: dict[str, Any], teacher_id: str, data: ClassCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "teacher_id": teacher_id,
        **data.model_dump(),
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    store["classes"][record_id] = record
    return {**record, "student_count": 0}


def list_classes(
    store: dict[str, Any],
    teacher_id: str,
    search: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "name",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = [c for c in store.get("classes", {}).values() if c.get("teacher_id") == teacher_id]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    for item in items:
        item["student_count"] = _get_student_count(store, item["id"])
    
    reverse = (order == "desc")
    if sort_by == "student_count":
        items.sort(key=lambda i: i.get("student_count", 0), reverse=reverse)
    else:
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


def get_class(store: dict[str, Any], class_id: str) -> Optional[dict]:
    cls = store.get("classes", {}).get(class_id)
    if cls:
        return {**cls, "student_count": _get_student_count(store, class_id)}
    return None


def update_class(store: dict[str, Any], class_id: str, data: ClassUpdateRequest) -> Optional[dict]:
    cls = store.get("classes", {}).get(class_id)
    if not cls:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        if value is not None:
            cls[field] = value
    cls["updated_at"] = datetime.utcnow()
    
    return {**cls, "student_count": _get_student_count(store, class_id)}


def delete_class(store: dict[str, Any], class_id: str) -> bool:
    if class_id not in store.get("classes", {}):
        return False
    
    student_ids = [s["id"] for s in store.get("students", {}).values() if s.get("class_id") == class_id]
    for sid in student_ids:
        del store["students"][sid]
    
    attendance_ids = [a["id"] for a in store.get("attendance", {}).values() if a.get("class_id") == class_id]
    for aid in attendance_ids:
        del store["attendance"][aid]
    
    del store["classes"][class_id]
    return True


def _calculate_attendance_rate(store: dict[str, Any], student_id: str) -> Optional[float]:
    records = [a for a in store.get("attendance", {}).values() if a.get("student_id") == student_id]
    if not records:
        return None
    present = sum(1 for r in records if r.get("status") == "present")
    return round((present / len(records)) * 100, 2)


def create_student(store: dict[str, Any], class_id: str, data: StudentCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "class_id": class_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["students"][record_id] = record
    return {**record, "attendance_rate": None}


def list_students(
    store: dict[str, Any],
    class_id: str,
    search: Optional[str] = None,
    sort_by: str = "last_name",
    order: str = "asc"
) -> dict:
    items = [s for s in store.get("students", {}).values() if s.get("class_id") == class_id]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("first_name", "")).lower() or
            search_lower in str(i.get("last_name", "")).lower() or
            search_lower in str(i.get("student_number", "")).lower()
        )]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    for item in items:
        item["attendance_rate"] = _calculate_attendance_rate(store, item["id"])
    
    return {
        "items": items,
        "total": len(items)
    }


def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    student = store.get("students", {}).get(student_id)
    if student:
        return {**student, "attendance_rate": _calculate_attendance_rate(store, student_id)}
    return None


def update_student(store: dict[str, Any], student_id: str, data: StudentUpdateRequest) -> Optional[dict]:
    student = store.get("students", {}).get(student_id)
    if not student:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        if value is not None:
            student[field] = value
    student["updated_at"] = datetime.utcnow()
    
    return {**student, "attendance_rate": _calculate_attendance_rate(store, student_id)}


def delete_student(store: dict[str, Any], student_id: str) -> bool:
    if student_id not in store.get("students", {}):
        return False
    
    attendance_ids = [a["id"] for a in store.get("attendance", {}).values() if a.get("student_id") == student_id]
    for aid in attendance_ids:
        del store["attendance"][aid]
    
    del store["students"][student_id]
    return True


def import_students_csv(store: dict[str, Any], class_id: str, content: str) -> dict:
    errors = []
    imported = 0
    
    try:
        reader = csv.DictReader(io.StringIO(content))
        for row_num, row in enumerate(reader, start=2):
            first_name = row.get("first_name", "").strip()
            last_name = row.get("last_name", "").strip()
            
            if not first_name or not last_name:
                errors.append({"row": row_num, "message": "Missing required fields: first_name and last_name"})
                continue
            
            record_id = str(uuid.uuid4())
            now = datetime.utcnow()
            record = {
                "id": record_id,
                "class_id": class_id,
                "first_name": first_name,
                "last_name": last_name,
                "student_number": row.get("student_number", "").strip() or None,
                "email": row.get("email", "").strip() or None,
                "created_at": now,
                "updated_at": now,
            }
            store["students"][record_id] = record
            imported += 1
    except Exception as e:
        errors.append({"row": 1, "message": f"CSV parsing error: {str(e)}"})
    
    return {
        "imported_count": imported,
        "failed_count": len(errors),
        "errors": errors
    }


def export_students_csv(store: dict[str, Any], class_id: str) -> str:
    students = [s for s in store.get("students", {}).values() if s.get("class_id") == class_id]
    
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["first_name", "last_name", "student_number", "email"])
    
    for student in students:
        writer.writerow([
            student.get("first_name", ""),
            student.get("last_name", ""),
            student.get("student_number", "") or "",
            student.get("email", "") or ""
        ])
    
    return output.getvalue()


def _get_student_name(store: dict[str, Any], student_id: str) -> str:
    student = store.get("students", {}).get(student_id)
    if student:
        return f"{student.get('first_name', '')} {student.get('last_name', '')}"
    return ""


def mark_attendance(store: dict[str, Any], class_id: str, data: AttendanceBulkRequest) -> dict:
    created = 0
    updated = 0
    
    for record in data.records:
        existing = None
        for att in store.get("attendance", {}).values():
            if att.get("student_id") == record.student_id and att.get("date") == data.date:
                existing = att
                break
        
        if existing:
            existing["status"] = record.status
            existing["notes"] = record.notes
            existing["updated_at"] = datetime.utcnow()
            updated += 1
        else:
            record_id = str(uuid.uuid4())
            now = datetime.utcnow()
            att_record = {
                "id": record_id,
                "student_id": record.student_id,
                "class_id": class_id,
                "date": data.date,
                "status": record.status,
                "notes": record.notes,
                "created_at": now,
                "updated_at": now,
            }
            store["attendance"][record_id] = att_record
            created += 1
    
    return {"records_created": created, "records_updated": updated}


def bulk_mark_attendance(store: dict[str, Any], class_id: str, data: AttendanceBulkMarkRequest) -> dict:
    students = [s for s in store.get("students", {}).values() if s.get("class_id") == class_id]
    created = 0
    updated = 0
    
    for student in students:
        existing = None
        for att in store.get("attendance", {}).values():
            if att.get("student_id") == student["id"] and att.get("date") == data.date:
                existing = att
                break
        
        if existing:
            existing["status"] = data.status
            existing["updated_at"] = datetime.utcnow()
            updated += 1
        else:
            record_id = str(uuid.uuid4())
            now = datetime.utcnow()
            att_record = {
                "id": record_id,
                "student_id": student["id"],
                "class_id": class_id,
                "date": data.date,
                "status": data.status,
                "notes": None,
                "created_at": now,
                "updated_at": now,
            }
            store["attendance"][record_id] = att_record
            created += 1
    
    return {"records_created": created, "records_updated": updated}


def list_attendance(
    store: dict[str, Any],
    class_id: str,
    date_filter: Optional[date] = None,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    student_id: Optional[str] = None,
    status: Optional[str] = None
) -> dict:
    items = [a for a in store.get("attendance", {}).values() if a.get("class_id") == class_id]
    
    if date_filter:
        items = [i for i in items if i.get("date") == date_filter]
    
    if start_date:
        items = [i for i in items if i.get("date") and i["date"] >= start_date]
    
    if end_date:
        items = [i for i in items if i.get("date") and i["date"] <= end_date]
    
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    for item in items:
        item["student_name"] = _get_student_name(store, item.get("student_id", ""))
    
    return {"items": items, "total": len(items)}


def update_attendance(store: dict[str, Any], attendance_id: str, data: AttendanceUpdateRequest) -> Optional[dict]:
    record = store.get("attendance", {}).get(attendance_id)
    if not record:
        return None
    
    record["status"] = data.status
    if data.notes is not None:
        record["notes"] = data.notes
    record["updated_at"] = datetime.utcnow()
    record["student_name"] = _get_student_name(store, record.get("student_id", ""))
    
    return record


def export_attendance_csv(
    store: dict[str, Any],
    class_id: str,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None
) -> str:
    items = [a for a in store.get("attendance", {}).values() if a.get("class_id") == class_id]
    
    if start_date:
        items = [i for i in items if i.get("date") and i["date"] >= start_date]
    
    if end_date:
        items = [i for i in items if i.get("date") and i["date"] <= end_date]
    
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["student_name", "date", "status", "notes"])
    
    for item in items:
        student_name = _get_student_name(store, item.get("student_id", ""))
        writer.writerow([
            student_name,
            str(item.get("date", "")),
            item.get("status", ""),
            item.get("notes", "") or ""
        ])
    
    return output.getvalue()


def get_attendance_summary(
    store: dict[str, Any],
    class_id: str,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None
) -> dict:
    students = [s for s in store.get("students", {}).values() if s.get("class_id") == class_id]
    attendance_records = [a for a in store.get("attendance", {}).values() if a.get("class_id") == class_id]
    
    if start_date:
        attendance_records = [a for a in attendance_records if a.get("date") and a["date"] >= start_date]
    
    if end_date:
        attendance_records = [a for a in attendance_records if a.get("date") and a["date"] <= end_date]
    
    unique_dates = set(a.get("date") for a in attendance_records if a.get("date"))
    total_days = len(unique_dates)
    
    student_summaries = []
    total_present = 0
    total_records = 0
    
    for student in students:
        student_records = [a for a in attendance_records if a.get("student_id") == student["id"]]
        days_present = sum(1 for r in student_records if r.get("status") == "present")
        days_absent = sum(1 for r in student_records if r.get("status") == "absent")
        
        total_present += days_present
        total_records += len(student_records)
        
        rate = 0.0
        if student_records:
            rate = round((days_present / len(student_records)) * 100, 2)
        
        student_summaries.append({
            "student_id": student["id"],
            "student_name": f"{student.get('first_name', '')} {student.get('last_name', '')}",
            "days_present": days_present,
            "days_absent": days_absent,
            "attendance_rate": rate
        })
    
    overall_rate = 0.0
    if total_records > 0:
        overall_rate = round((total_present / total_records) * 100, 2)
    
    return {
        "class_id": class_id,
        "total_students": len(students),
        "total_days": total_days,
        "overall_attendance_rate": overall_rate,
        "student_summaries": student_summaries
    }


def get_dashboard_stats(store: dict[str, Any], teacher_id: str) -> dict:
    classes = [c for c in store.get("classes", {}).values() if c.get("teacher_id") == teacher_id]
    active_classes = [c for c in classes if c.get("status") == "active"]
    
    total_students = 0
    for cls in classes:
        total_students += _get_student_count(store, cls["id"])
    
    today = date.today()
    today_attendance = [a for a in store.get("attendance", {}).values() if a.get("date") == today]
    
    today_rate = None
    if today_attendance:
        present = sum(1 for a in today_attendance if a.get("status") == "present")
        today_rate = round((present / len(today_attendance)) * 100, 2)
    
    classes_needing = 0
    for cls in active_classes:
        students = [s for s in store.get("students", {}).values() if s.get("class_id") == cls["id"]]
        if students:
            class_attendance = [a for a in today_attendance if a.get("class_id") == cls["id"]]
            if not class_attendance:
                classes_needing += 1
    
    return {
        "total_classes": len(classes),
        "total_students": total_students,
        "active_classes": len(active_classes),
        "today_attendance_rate": today_rate,
        "classes_needing_attendance": classes_needing
    }


def seed_data() -> None:
    from src.database import get_store
    store = get_store()
    
    if store.get("teachers"):
        return
    
    teacher_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    store["teachers"][teacher_id] = {
        "id": teacher_id,
        "email": "teacher@school.edu",
        "password_hash": _hash_password("password123"),
        "first_name": "John",
        "last_name": "Smith",
        "created_at": now,
        "updated_at": now,
    }
    
    class1_id = str(uuid.uuid4())
    store["classes"][class1_id] = {
        "id": class1_id,
        "teacher_id": teacher_id,
        "name": "Mathematics 101",
        "description": "Introduction to Algebra and Geometry",
        "subject": "Mathematics",
        "room": "Room 201",
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    
    class2_id = str(uuid.uuid4())
    store["classes"][class2_id] = {
        "id": class2_id,
        "teacher_id": teacher_id,
        "name": "English Literature",
        "description": "Classic and Modern Literature",
        "subject": "English",
        "room": "Room 105",
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    
    class3_id = str(uuid.uuid4())
    store["classes"][class3_id] = {
        "id": class3_id,
        "teacher_id": teacher_id,
        "name": "History 2023",
        "description": "World History Overview",
        "subject": "History",
        "room": "Room 302",
        "status": "archived",
        "created_at": now,
        "updated_at": now,
    }
    
    students_data = [
        {"first_name": "Alice", "last_name": "Johnson", "student_number": "STU001", "email": "alice@school.edu", "class_id": class1_id},
        {"first_name": "Bob", "last_name": "Williams", "student_number": "STU002", "email": "bob@school.edu", "class_id": class1_id},
        {"first_name": "Carol", "last_name": "Davis", "student_number": "STU003", "email": "carol@school.edu", "class_id": class1_id},
        {"first_name": "David", "last_name": "Miller", "student_number": "STU004", "email": "david@school.edu", "class_id": class2_id},
        {"first_name": "Emma", "last_name": "Wilson", "student_number": "STU005", "email": "emma@school.edu", "class_id": class2_id},
    ]
    
    student_ids = []
    for s_data in students_data:
        student_id = str(uuid.uuid4())
        student_ids.append((student_id, s_data["class_id"]))
        store["students"][student_id] = {
            "id": student_id,
            "class_id": s_data["class_id"],
            "first_name": s_data["first_name"],
            "last_name": s_data["last_name"],
            "student_number": s_data["student_number"],
            "email": s_data["email"],
            "created_at": now,
            "updated_at": now,
        }
    
    yesterday = date.today() - timedelta(days=1)
    two_days_ago = date.today() - timedelta(days=2)
    
    attendance_data = [
        {"student_id": student_ids[0][0], "class_id": class1_id, "date": yesterday, "status": "present"},
        {"student_id": student_ids[1][0], "class_id": class1_id, "date": yesterday, "status": "present"},
        {"student_id": student_ids[2][0], "class_id": class1_id, "date": yesterday, "status": "absent"},
        {"student_id": student_ids[0][0], "class_id": class1_id, "date": two_days_ago, "status": "present"},
        {"student_id": student_ids[1][0], "class_id": class1_id, "date": two_days_ago, "status": "absent"},
        {"student_id": student_ids[2][0], "class_id": class1_id, "date": two_days_ago, "status": "present"},
        {"student_id": student_ids[3][0], "class_id": class2_id, "date": yesterday, "status": "present"},
        {"student_id": student_ids[4][0], "class_id": class2_id, "date": yesterday, "status": "present"},
    ]
    
    for a_data in attendance_data:
        att_id = str(uuid.uuid4())
        store["attendance"][att_id] = {
            "id": att_id,
            "student_id": a_data["student_id"],
            "class_id": a_data["class_id"],
            "date": a_data["date"],
            "status": a_data["status"],
            "notes": None,
            "created_at": now,
            "updated_at": now,
        }