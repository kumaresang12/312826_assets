import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
import csv
import io

from src.schemas import (
    StudentCreate, StudentUpdate,
    EmergencyContactCreate, EmergencyContactUpdate,
    ClassCreate, ClassUpdate,
    AttendanceRecordCreate, AttendanceRecordUpdate, BulkAttendanceRequest,
    UserCreate, UserUpdate,
    NotificationCreate, NotificationUpdate,
    ReportCreate,
    ScheduledReportCreate, ScheduledReportUpdate,
    SettingsUpdate,
    AcademicYearCreate, AcademicYearUpdate
)


def _next_student_number(store: dict[str, Any]) -> str:
    count = len(store["students"])
    return f"STU-{count + 1:06d}"


def _compute_age(date_of_birth: date) -> int:
    today = date.today()
    age = today.year - date_of_birth.year
    if (today.month, today.day) < (date_of_birth.month, date_of_birth.day):
        age -= 1
    return age


def _compute_full_name(record: dict) -> str:
    parts = [record.get("first_name", "")]
    if record.get("middle_name"):
        parts.append(record["middle_name"])
    parts.append(record.get("last_name", ""))
    return " ".join(parts)


def _compute_student_attendance(store: dict[str, Any], student_id: str) -> tuple[float, bool]:
    records = [r for r in store["attendance_records"].values() if r["student_id"] == student_id]
    if not records:
        return 100.0, False
    
    total = len(records)
    present = sum(1 for r in records if r["status"] in ["present", "late"])
    percentage = (present / total) * 100 if total > 0 else 100.0
    
    settings = _get_settings_record(store)
    threshold = settings.get("chronic_absenteeism_threshold", 15.0)
    is_chronic = (100 - percentage) > threshold
    
    return round(percentage, 2), is_chronic


def _count_emergency_contacts(store: dict[str, Any], student_id: str) -> int:
    return sum(1 for c in store["emergency_contacts"].values() if c["student_id"] == student_id)


def _get_class_name(store: dict[str, Any], class_id: Optional[str]) -> Optional[str]:
    if not class_id:
        return None
    cls = store["classes"].get(class_id)
    return cls["name"] if cls else None


def _get_teacher_name(store: dict[str, Any], teacher_id: Optional[str]) -> Optional[str]:
    if not teacher_id:
        return None
    user = store["users"].get(teacher_id)
    return f"{user['first_name']} {user['last_name']}" if user else None


def _get_student_name(store: dict[str, Any], student_id: str) -> str:
    student = store["students"].get(student_id)
    if student:
        return _compute_full_name(student)
    return ""


def _get_user_name(store: dict[str, Any], user_id: Optional[str]) -> Optional[str]:
    if not user_id:
        return None
    user = store["users"].get(user_id)
    return f"{user['first_name']} {user['last_name']}" if user else None


def _enrich_student(store: dict[str, Any], record: dict) -> dict:
    dob = record.get("date_of_birth")
    if isinstance(dob, str):
        dob = datetime.strptime(dob, "%Y-%m-%d").date()
    
    attendance_pct, is_chronic = _compute_student_attendance(store, record["id"])
    
    return {
        **record,
        "full_name": _compute_full_name(record),
        "age": _compute_age(dob) if dob else None,
        "class_name": _get_class_name(store, record.get("class_id")),
        "attendance_percentage": attendance_pct,
        "is_chronic_absentee": is_chronic,
        "emergency_contacts_count": _count_emergency_contacts(store, record["id"]),
        "date_of_birth": dob
    }


def _enrich_emergency_contact(store: dict[str, Any], record: dict) -> dict:
    return {
        **record,
        "student_name": _get_student_name(store, record["student_id"])
    }


def _enrich_class(store: dict[str, Any], record: dict) -> dict:
    student_count = sum(1 for s in store["students"].values() if s.get("class_id") == record["id"])
    
    today = date.today()
    attendance_records = [r for r in store["attendance_records"].values() 
                         if r["class_id"] == record["id"] and r["date"] == today]
    attendance_rate = None
    if attendance_records:
        present = sum(1 for r in attendance_records if r["status"] in ["present", "late"])
        attendance_rate = round((present / len(attendance_records)) * 100, 2)
    
    return {
        **record,
        "teacher_name": _get_teacher_name(store, record.get("teacher_id")),
        "student_count": student_count,
        "attendance_rate_today": attendance_rate
    }


def _enrich_attendance_record(store: dict[str, Any], record: dict) -> dict:
    student = store["students"].get(record["student_id"], {})
    return {
        **record,
        "student_name": _compute_full_name(student) if student else "",
        "student_id_number": student.get("student_id_number", ""),
        "class_name": _get_class_name(store, record["class_id"]),
        "marked_by_user_name": _get_user_name(store, record.get("marked_by_user_id"))
    }


def _enrich_user(record: dict) -> dict:
    return {
        **record,
        "full_name": f"{record['first_name']} {record['last_name']}"
    }


def _enrich_notification(store: dict[str, Any], record: dict) -> dict:
    return {
        **record,
        "student_name": _get_student_name(store, record.get("student_id")) if record.get("student_id") else None
    }


def _enrich_report(store: dict[str, Any], record: dict) -> dict:
    return {
        **record,
        "generated_by_user_name": _get_user_name(store, record.get("generated_by_user_id"))
    }


def _enrich_scheduled_report(record: dict) -> dict:
    cron = record.get("schedule_cron", "")
    description = f"Schedule: {cron}"
    
    next_run = datetime.utcnow() + timedelta(days=1)
    
    return {
        **record,
        "schedule_description": description,
        "next_run_at": next_run
    }


def _enrich_audit_log(store: dict[str, Any], record: dict) -> dict:
    return {
        **record,
        "user_name": _get_user_name(store, record.get("user_id"))
    }


def _enrich_academic_year(record: dict) -> dict:
    start = record.get("start_date")
    end = record.get("end_date")
    
    if isinstance(start, str):
        start = datetime.strptime(start, "%Y-%m-%d").date()
    if isinstance(end, str):
        end = datetime.strptime(end, "%Y-%m-%d").date()
    
    total_days = 0
    if start and end:
        delta = end - start
        total_days = delta.days
    
    return {
        **record,
        "total_school_days": total_days,
        "start_date": start,
        "end_date": end
    }


def _create_audit_log(store: dict[str, Any], entity_type: str, entity_id: str, 
                      action: str, changes: Optional[dict] = None) -> None:
    audit_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    users = list(store["users"].values())
    user_id = users[0]["id"] if users else str(uuid.uuid4())
    
    store["audit_logs"][audit_id] = {
        "id": audit_id,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "action": action,
        "user_id": user_id,
        "changes": changes,
        "ip_address": None,
        "user_agent": None,
        "created_at": now
    }


def _get_settings_record(store: dict[str, Any]) -> dict:
    if not store["settings"]:
        settings_id = str(uuid.uuid4())
        now = datetime.utcnow()
        store["settings"][settings_id] = {
            "id": settings_id,
            "school_name": "Sample School",
            "school_address": "123 Education Lane",
            "school_phone": "555-0100",
            "school_email": "info@sampleschool.edu",
            "timezone": "UTC",
            "academic_year": "2024-2025",
            "attendance_cutoff_time": "09:00",
            "late_threshold_minutes": 15,
            "chronic_absenteeism_threshold": 15.0,
            "auto_notification_enabled": True,
            "notification_delay_minutes": 30,
            "sms_enabled": False,
            "email_enabled": True,
            "updated_at": now
        }
    return list(store["settings"].values())[0]


# Student functions
def create_student(store: dict[str, Any], data: StudentCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    student_id_number = data.student_id_number or _next_student_number(store)
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "student_id_number": student_id_number,
        "created_at": now,
        "updated_at": now
    }
    store["students"][record_id] = record
    
    _create_audit_log(store, "student", record_id, "create", {"data": data.model_dump()})
    
    return _enrich_student(store, record)


def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    record = store["students"].get(student_id)
    if not record:
        return None
    return _enrich_student(store, record)


def get_students(store: dict[str, Any], search: str = None, grade_level: str = None,
                 section: str = None, status: str = None, chronic_absenteeism: bool = None,
                 sort_by: str = "last_name", order: str = "asc",
                 page: int = 1, page_size: int = 20) -> dict:
    items = [_enrich_student(store, r) for r in store["students"].values()]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in str(i.get("first_name", "")).lower() or
                 search_lower in str(i.get("last_name", "")).lower() or
                 search_lower in str(i.get("student_id_number", "")).lower() or
                 search_lower in str(i.get("email", "")).lower()]
    
    if grade_level:
        items = [i for i in items if i.get("grade_level") == grade_level]
    
    if section:
        items = [i for i in items if i.get("section") == section]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if chronic_absenteeism is not None:
        items = [i for i in items if i.get("is_chronic_absentee") == chronic_absenteeism]
    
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
        "total_pages": (total + page_size - 1) // page_size
    }


def update_student(store: dict[str, Any], student_id: str, data: StudentUpdate) -> Optional[dict]:
    record = store["students"].get(student_id)
    if not record:
        return None
    
    old_data = dict(record)
    
    for field, value in data.model_dump(exclude_unset=True).items():
        if field != "student_id_number":
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    _create_audit_log(store, "student", student_id, "update", 
                      {"before": old_data, "after": dict(record)})
    
    return _enrich_student(store, record)


def delete_student(store: dict[str, Any], student_id: str) -> bool:
    if student_id not in store["students"]:
        return False
    
    contacts_to_delete = [c_id for c_id, c in store["emergency_contacts"].items() 
                         if c["student_id"] == student_id]
    for c_id in contacts_to_delete:
        del store["emergency_contacts"][c_id]
    
    _create_audit_log(store, "student", student_id, "delete")
    
    del store["students"][student_id]
    return True


def bulk_import_students(store: dict[str, Any], content: bytes, filename: str, 
                        skip_duplicates: bool) -> dict:
    imported_count = 0
    skipped_count = 0
    error_count = 0
    errors = []
    
    try:
        text_content = content.decode('utf-8')
        reader = csv.DictReader(io.StringIO(text_content))
        
        for row_num, row in enumerate(reader, start=2):
            try:
                required_fields = ["first_name", "last_name", "date_of_birth", "gender", "grade_level", "section"]
                missing = [f for f in required_fields if not row.get(f)]
                if missing:
                    errors.append({"row": row_num, "message": f"Missing required fields: {', '.join(missing)}"})
                    error_count += 1
                    continue
                
                if skip_duplicates:
                    existing = [s for s in store["students"].values()
                               if s["first_name"].lower() == row["first_name"].lower()
                               and s["last_name"].lower() == row["last_name"].lower()
                               and str(s["date_of_birth"]) == row["date_of_birth"]]
                    if existing:
                        skipped_count += 1
                        continue
                
                dob = datetime.strptime(row["date_of_birth"], "%Y-%m-%d").date()
                
                student_data = StudentCreate(
                    first_name=row["first_name"],
                    last_name=row["last_name"],
                    date_of_birth=dob,
                    gender=row["gender"],
                    grade_level=row["grade_level"],
                    section=row["section"],
                    middle_name=row.get("middle_name"),
                    email=row.get("email"),
                    phone=row.get("phone")
                )
                
                create_student(store, student_data)
                imported_count += 1
                
            except Exception as e:
                errors.append({"row": row_num, "message": str(e)})
                error_count += 1
    
    except Exception as e:
        errors.append({"row": 0, "message": f"File parsing error: {str(e)}"})
        error_count += 1
    
    return {
        "imported_count": imported_count,
        "skipped_count": skipped_count,
        "error_count": error_count,
        "errors": errors
    }


def get_duplicate_students(store: dict[str, Any], page: int = 1, page_size: int = 20) -> dict:
    students = list(store["students"].values())
    duplicate_groups = []
    
    seen = set()
    for i, student in enumerate(students):
        if student["id"] in seen:
            continue
        
        key = (student["first_name"].lower(), student["last_name"].lower(), 
               str(student["date_of_birth"]))
        
        matches = [s for s in students[i+1:] 
                   if (s["first_name"].lower(), s["last_name"].lower(), 
                       str(s["date_of_birth"])) == key]
        
        if matches:
            group = [student] + matches
            seen.update([s["id"] for s in group])
            
            duplicate_groups.append({
                "match_score": 1.0,
                "match_reason": "Same first name, last name, and date of birth",
                "students": [_enrich_student(store, s) for s in group]
            })
    
    total = len(duplicate_groups)
    start = (page - 1) * page_size
    paginated = duplicate_groups[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def merge_students(store: dict[str, Any], primary_id: str, merge_ids: list[str]) -> Optional[dict]:
    primary = store["students"].get(primary_id)
    if not primary:
        return None
    
    for merge_id in merge_ids:
        if merge_id not in store["students"]:
            continue
        
        for contact_id, contact in list(store["emergency_contacts"].items()):
            if contact["student_id"] == merge_id:
                contact["student_id"] = primary_id
        
        for record_id, record in list(store["attendance_records"].items()):
            if record["student_id"] == merge_id:
                record["student_id"] = primary_id
        
        del store["students"][merge_id]
    
    _create_audit_log(store, "student", primary_id, "merge", 
                      {"merged_ids": merge_ids})
    
    return _enrich_student(store, primary)


def export_students(store: dict[str, Any], format: str, grade_level: str = None,
                   section: str = None, status: str = None) -> tuple[bytes, str, str]:
    items = list(store["students"].values())
    
    if grade_level:
        items = [i for i in items if i.get("grade_level") == grade_level]
    if section:
        items = [i for i in items if i.get("section") == section]
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if format == "csv":
        output = io.StringIO()
        if items:
            writer = csv.DictWriter(output, fieldnames=items[0].keys())
            writer.writeheader()
            writer.writerows(items)
        content = output.getvalue().encode('utf-8')
        return content, "text/csv", "students.csv"
    
    output = io.StringIO()
    if items:
        writer = csv.DictWriter(output, fieldnames=items[0].keys())
        writer.writeheader()
        writer.writerows(items)
    content = output.getvalue().encode('utf-8')
    return content, "application/octet-stream", f"students.{format}"


def get_student_attendance_summary(store: dict[str, Any], student_id: str,
                                   start_date: str = None, end_date: str = None) -> Optional[dict]:
    student = store["students"].get(student_id)
    if not student:
        return None
    
    records = [r for r in store["attendance_records"].values() if r["student_id"] == student_id]
    
    if start_date:
        start = datetime.strptime(start_date, "%Y-%m-%d").date()
        records = [r for r in records if r["date"] >= start]
    
    if end_date:
        end = datetime.strptime(end_date, "%Y-%m-%d").date()
        records = [r for r in records if r["date"] <= end]
    
    total_days = len(records)
    present_days = sum(1 for r in records if r["status"] == "present")
    absent_days = sum(1 for r in records if r["status"] == "absent")
    late_days = sum(1 for r in records if r["status"] == "late")
    excused_days = sum(1 for r in records if r["status"] == "excused")
    
    attendance_pct = (present_days + late_days) / total_days * 100 if total_days > 0 else 100.0
    
    settings = _get_settings_record(store)
    threshold = settings.get("chronic_absenteeism_threshold", 15.0)
    is_chronic = (100 - attendance_pct) > threshold
    
    period_start = min([r["date"] for r in records]) if records else date.today()
    period_end = max([r["date"] for r in records]) if records else date.today()
    
    return {
        "student_id": student_id,
        "student_name": _compute_full_name(student),
        "period_start": period_start,
        "period_end": period_end,
        "total_days": total_days,
        "present_days": present_days,
        "absent_days": absent_days,
        "late_days": late_days,
        "excused_days": excused_days,
        "attendance_percentage": round(attendance_pct, 2),
        "is_chronic_absentee": is_chronic
    }


# Emergency Contact functions
def create_emergency_contact(store: dict[str, Any], data: EmergencyContactCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    existing = [c for c in store["emergency_contacts"].values() if c["student_id"] == data.student_id]
    priority = data.priority_order or (len(existing) + 1)
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "priority_order": priority,
        "created_at": now,
        "updated_at": now
    }
    store["emergency_contacts"][record_id] = record
    
    return _enrich_emergency_contact(store, record)


def get_emergency_contact(store: dict[str, Any], contact_id: str) -> Optional[dict]:
    record = store["emergency_contacts"].get(contact_id)
    if not record:
        return None
    return _enrich_emergency_contact(store, record)


def get_emergency_contacts(store: dict[str, Any], student_id: str = None,
                          page: int = 1, page_size: int = 20) -> dict:
    items = [_enrich_emergency_contact(store, r) for r in store["emergency_contacts"].values()]
    
    if student_id:
        items = [i for i in items if i["student_id"] == student_id]
    
    items.sort(key=lambda i: i.get("priority_order", 99))
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def update_emergency_contact(store: dict[str, Any], contact_id: str, 
                            data: EmergencyContactUpdate) -> Optional[dict]:
    record = store["emergency_contacts"].get(contact_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_emergency_contact(store, record)


def delete_emergency_contact(store: dict[str, Any], contact_id: str) -> bool:
    if contact_id not in store["emergency_contacts"]:
        return False
    del store["emergency_contacts"][contact_id]
    return True


# Class functions
def create_class(store: dict[str, Any], data: ClassCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now
    }
    store["classes"][record_id] = record
    
    return _enrich_class(store, record)


def get_class(store: dict[str, Any], class_id: str) -> Optional[dict]:
    record = store["classes"].get(class_id)
    if not record:
        return None
    return _enrich_class(store, record)


def get_classes(store: dict[str, Any], search: str = None, grade_level: str = None,
               academic_year: str = None, teacher_id: str = None,
               sort_by: str = "name", order: str = "asc",
               page: int = 1, page_size: int = 20) -> dict:
    items = [_enrich_class(store, r) for r in store["classes"].values()]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("name", "")).lower()]
    
    if grade_level:
        items = [i for i in items if i.get("grade_level") == grade_level]
    
    if academic_year:
        items = [i for i in items if i.get("academic_year") == academic_year]
    
    if teacher_id:
        items = [i for i in items if i.get("teacher_id") == teacher_id]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def update_class(store: dict[str, Any], class_id: str, data: ClassUpdate) -> Optional[dict]:
    record = store["classes"].get(class_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_class(store, record)


def delete_class(store: dict[str, Any], class_id: str) -> bool:
    if class_id not in store["classes"]:
        return False
    del store["classes"][class_id]
    return True


def get_class_students(store: dict[str, Any], class_id: str, 
                      page: int = 1, page_size: int = 50) -> dict:
    items = [_enrich_student(store, s) for s in store["students"].values() 
             if s.get("class_id") == class_id]
    
    items.sort(key=lambda i: i.get("last_name", ""))
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }


# Attendance functions
def create_attendance_record(store: dict[str, Any], data: AttendanceRecordCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    users = list(store["users"].values())
    marked_by = users[0]["id"] if users else None
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "marked_by_user_id": marked_by,
        "correction_count": 0,
        "last_correction_reason": None,
        "created_at": now,
        "updated_at": now
    }
    store["attendance_records"][record_id] = record
    
    _create_audit_log(store, "attendance", record_id, "create", {"data": data.model_dump()})
    
    return _enrich_attendance_record(store, record)


def get_attendance_record(store: dict[str, Any], record_id: str) -> Optional[dict]:
    record = store["attendance_records"].get(record_id)
    if not record:
        return None
    return _enrich_attendance_record(store, record)


def get_attendance_records(store: dict[str, Any], student_id: str = None, class_id: str = None,
                          date: str = None, start_date: str = None, end_date: str = None,
                          status: str = None, sort_by: str = "date", order: str = "desc",
                          page: int = 1, page_size: int = 50) -> dict:
    items = [_enrich_attendance_record(store, r) for r in store["attendance_records"].values()]
    
    if student_id:
        items = [i for i in items if i["student_id"] == student_id]
    
    if class_id:
        items = [i for i in items if i["class_id"] == class_id]
    
    if date:
        target_date = datetime.strptime(date, "%Y-%m-%d").date()
        items = [i for i in items if i["date"] == target_date]
    
    if start_date:
        start = datetime.strptime(start_date, "%Y-%m-%d").date()
        items = [i for i in items if i["date"] >= start]
    
    if end_date:
        end = datetime.strptime(end_date, "%Y-%m-%d").date()
        items = [i for i in items if i["date"] <= end]
    
    if status:
        items = [i for i in items if i["status"] == status]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: str(i.get(sort_by) or ""), reverse=reverse)
    
    total = len(items)
    start_idx = (page - 1) * page_size
    paginated = items[start_idx:start_idx + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def update_attendance_record(store: dict[str, Any], record_id: str,
                            data: AttendanceRecordUpdate) -> Optional[dict]:
    record = store["attendance_records"].get(record_id)
    if not record:
        return None
    
    old_data = dict(record)
    
    for field, value in data.model_dump(exclude_unset=True).items():
        if field != "correction_reason":
            record[field] = value
    
    record["correction_count"] = record.get("correction_count", 0) + 1
    record["last_correction_reason"] = data.correction_reason
    record["updated_at"] = datetime.utcnow()
    
    _create_audit_log(store, "attendance", record_id, "update",
                      {"before": old_data, "after": dict(record), "reason": data.correction_reason})
    
    return _enrich_attendance_record(store, record)


def delete_attendance_record(store: dict[str, Any], record_id: str) -> bool:
    if record_id not in store["attendance_records"]:
        return False
    
    _create_audit_log(store, "attendance", record_id, "delete")
    
    del store["attendance_records"][record_id]
    return True


def bulk_create_attendance(store: dict[str, Any], data: BulkAttendanceRequest) -> dict:
    created_count = 0
    updated_count = 0
    records = []
    
    for item in data.records:
        existing = [r for r in store["attendance_records"].values()
                   if r["student_id"] == item.student_id 
                   and r["class_id"] == data.class_id
                   and r["date"] == data.date]
        
        if existing:
            record = existing[0]
            record["status"] = item.status
            if item.notes:
                record["notes"] = item.notes
            record["updated_at"] = datetime.utcnow()
            updated_count += 1
            records.append(_enrich_attendance_record(store, record))
        else:
            record_id = str(uuid.uuid4())
            now = datetime.utcnow()
            
            users = list(store["users"].values())
            marked_by = users[0]["id"] if users else None
            
            record = {
                "id": record_id,
                "student_id": item.student_id,
                "class_id": data.class_id,
                "date": data.date,
                "status": item.status,
                "notes": item.notes,
                "check_in_time": None,
                "check_out_time": None,
                "marked_by_user_id": marked_by,
                "correction_count": 0,
                "last_correction_reason": None,
                "created_at": now,
                "updated_at": now
            }
            store["attendance_records"][record_id] = record
            created_count += 1
            records.append(_enrich_attendance_record(store, record))
    
    return {
        "created_count": created_count,
        "updated_count": updated_count,
        "records": records
    }


def export_attendance(store: dict[str, Any], format: str, class_id: str = None,
                     start_date: str = None, end_date: str = None) -> tuple[bytes, str, str]:
    items = list(store["attendance_records"].values())
    
    if class_id:
        items = [i for i in items if i.get("class_id") == class_id]
    
    if start_date:
        start = datetime.strptime(start_date, "%Y-%m-%d").date()
        items = [i for i in items if i["date"] >= start]
    
    if end_date:
        end = datetime.strptime(end_date, "%Y-%m-%d").date()
        items = [i for i in items if i["date"] <= end]
    
    export_items = []
    for item in items:
        export_item = dict(item)
        export_item["date"] = str(export_item["date"])
        export_items.append(export_item)
    
    output = io.StringIO()
    if export_items:
        writer = csv.DictWriter(output, fieldnames=export_items[0].keys())
        writer.writeheader()
        writer.writerows(export_items)
    content = output.getvalue().encode('utf-8')
    
    content_type = "text/csv" if format == "csv" else "application/octet-stream"
    return content, content_type, f"attendance.{format}"


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any], date: str = None) -> dict:
    target_date = datetime.strptime(date, "%Y-%m-%d").date() if date else datetime.today().date()
    
    total_students = len(store["students"])
    total_classes = len(store["classes"])
    
    today_records = [r for r in store["attendance_records"].values() if r["date"] == target_date]
    
    present_today = sum(1 for r in today_records if r["status"] == "present")
    absent_today = sum(1 for r in today_records if r["status"] == "absent")
    late_today = sum(1 for r in today_records if r["status"] == "late")
    excused_today = sum(1 for r in today_records if r["status"] == "excused")
    
    attendance_rate_today = 0.0
    if today_records:
        attendance_rate_today = round((present_today + late_today) / len(today_records) * 100, 2)
    
    week_start = target_date - timedelta(days=target_date.weekday())
    week_records = [r for r in store["attendance_records"].values() 
                   if week_start <= r["date"] <= target_date]
    
    week_present = sum(1 for r in week_records if r["status"] in ["present", "late"])
    attendance_rate_week = round(week_present / len(week_records) * 100, 2) if week_records else 0.0
    
    month_start = target_date.replace(day=1)
    month_records = [r for r in store["attendance_records"].values()
                   if month_start <= r["date"] <= target_date]
    
    month_present = sum(1 for r in month_records if r["status"] in ["present", "late"])
    attendance_rate_month = round(month_present / len(month_records) * 100, 2) if month_records else 0.0
    
    chronic_count = 0
    settings = _get_settings_record(store)
    threshold = settings.get("chronic_absenteeism_threshold", 15.0)
    
    for student in store["students"].values():
        _, is_chronic = _compute_student_attendance(store, student["id"])
        if is_chronic:
            chronic_count += 1
    
    pending_notifications = sum(1 for n in store["notifications"].values() if n["status"] == "pending")
    
    classes_attendance = []
    for cls in store["classes"].values():
        cls_records = [r for r in today_records if r["class_id"] == cls["id"]]
        if cls_records:
            cls_present = sum(1 for r in cls_records if r["status"] in ["present", "late"])
            cls_absent = sum(1 for r in cls_records if r["status"] == "absent")
            cls_rate = round(cls_present / len(cls_records) * 100, 2)
            
            classes_attendance.append({
                "class_id": cls["id"],
                "class_name": cls["name"],
                "attendance_rate": cls_rate,
                "present_count": cls_present,
                "absent_count": cls_absent
            })
    
    return {
        "date": target_date,
        "total_students": total_students,
        "total_classes": total_classes,
        "present_today": present_today,
        "absent_today": absent_today,
        "late_today": late_today,
        "excused_today": excused_today,
        "attendance_rate_today": attendance_rate_today,
        "attendance_rate_week": attendance_rate_week,
        "attendance_rate_month": attendance_rate_month,
        "chronic_absentees_count": chronic_count,
        "pending_notifications": pending_notifications,
        "classes_attendance": classes_attendance
    }


def get_attendance_trends(store: dict[str, Any], period: str, 
                         class_id: str = None, grade_level: str = None) -> dict:
    today = date.today()
    
    if period == "week":
        days = 7
    elif period == "month":
        days = 30
    elif period == "quarter":
        days = 90
    else:
        days = 365
    
    data_points = []
    
    for i in range(days):
        target_date = today - timedelta(days=i)
        
        records = [r for r in store["attendance_records"].values() if r["date"] == target_date]
        
        if class_id:
            records = [r for r in records if r["class_id"] == class_id]
        
        if grade_level:
            student_ids = [s["id"] for s in store["students"].values() 
                         if s.get("grade_level") == grade_level]
            records = [r for r in records if r["student_id"] in student_ids]
        
        if records:
            present = sum(1 for r in records if r["status"] == "present")
            absent = sum(1 for r in records if r["status"] == "absent")
            late = sum(1 for r in records if r["status"] == "late")
            
            rate = round((present + late) / len(records) * 100, 2)
            
            data_points.append({
                "date": target_date,
                "attendance_rate": rate,
                "present_count": present,
                "absent_count": absent,
                "late_count": late
            })
    
    data_points.reverse()
    
    return {
        "period": period,
        "data_points": data_points
    }


def get_chronic_absenteeism_alerts(store: dict[str, Any], threshold: float = 15.0,
                                   class_id: str = None, page: int = 1, 
                                   page_size: int = 20) -> dict:
    alerts = []
    
    students = list(store["students"].values())
    if class_id:
        students = [s for s in students if s.get("class_id") == class_id]
    
    for student in students:
        records = [r for r in store["attendance_records"].values() if r["student_id"] == student["id"]]
        
        if not records:
            continue
        
        total = len(records)
        absent = sum(1 for r in records if r["status"] == "absent")
        absence_rate = (absent / total) * 100 if total > 0 else 0
        
        if absence_rate > threshold:
            absent_records = [r for r in records if r["status"] == "absent"]
            last_absence = max([r["date"] for r in absent_records]) if absent_records else None
            
            primary_contact = None
            for contact in store["emergency_contacts"].values():
                if contact["student_id"] == student["id"] and contact.get("is_primary"):
                    primary_contact = contact
                    break
            
            if not primary_contact:
                contacts = [c for c in store["emergency_contacts"].values() 
                           if c["student_id"] == student["id"]]
                if contacts:
                    primary_contact = min(contacts, key=lambda c: c.get("priority_order", 99))
            
            alerts.append({
                "student_id": student["id"],
                "student_name": _compute_full_name(student),
                "student_id_number": student.get("student_id_number", ""),
                "grade_level": student.get("grade_level", ""),
                "class_name": _get_class_name(store, student.get("class_id")),
                "absence_rate": round(absence_rate, 2),
                "absent_days": absent,
                "total_days": total,
                "last_absence_date": last_absence,
                "primary_contact_name": primary_contact["name"] if primary_contact else None,
                "primary_contact_phone": primary_contact["phone_primary"] if primary_contact else None
            })
    
    alerts.sort(key=lambda a: a["absence_rate"], reverse=True)
    
    total = len(alerts)
    start = (page - 1) * page_size
    paginated = alerts[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }


# User functions
def create_user(store: dict[str, Any], data: UserCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "last_login_at": None,
        "created_at": now,
        "updated_at": now
    }
    store["users"][record_id] = record
    
    return _enrich_user(record)


def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    record = store["users"].get(user_id)
    if not record:
        return None
    return _enrich_user(record)


def get_users(store: dict[str, Any], search: str = None, role: str = None,
             status: str = None, sort_by: str = "name", order: str = "asc",
             page: int = 1, page_size: int = 20) -> dict:
    items = [_enrich_user(r) for r in store["users"].values()]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in str(i.get("first_name", "")).lower() or
                 search_lower in str(i.get("last_name", "")).lower() or
                 search_lower in str(i.get("email", "")).lower()]
    
    if role:
        items = [i for i in items if i.get("role") == role]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if sort_by == "name":
        sort_by = "last_name"
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def update_user(store: dict[str, Any], user_id: str, data: UserUpdate) -> Optional[dict]:
    record = store["users"].get(user_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_user(record)


def delete_user(store: dict[str, Any], user_id: str) -> bool:
    if user_id not in store["users"]:
        return False
    del store["users"][user_id]
    return True


# Notification functions
def create_notification(store: dict[str, Any], data: NotificationCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "pending",
        "sent_at": None,
        "error_message": None,
        "retry_count": 0,
        "created_at": now,
        "updated_at": now
    }
    store["notifications"][record_id] = record
    
    return _enrich_notification(store, record)


def get_notification(store: dict[str, Any], notification_id: str) -> Optional[dict]:
    record = store["notifications"].get(notification_id)
    if not record:
        return None
    return _enrich_notification(store, record)


def get_notifications(store: dict[str, Any], type: str = None, status: str = None,
                     student_id: str = None, start_date: str = None, end_date: str = None,
                     page: int = 1, page_size: int = 20) -> dict:
    items = [_enrich_notification(store, r) for r in store["notifications"].values()]
    
    if type:
        items = [i for i in items if i.get("type") == type]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    
    if start_date:
        start = datetime.strptime(start_date, "%Y-%m-%d")
        items = [i for i in items if i["created_at"] >= start]
    
    if end_date:
        end = datetime.strptime(end_date, "%Y-%m-%d")
        items = [i for i in items if i["created_at"] <= end]
    
    items.sort(key=lambda i: i.get("created_at"), reverse=True)
    
    total = len(items)
    start_idx = (page - 1) * page_size
    paginated = items[start_idx:start_idx + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def update_notification(store: dict[str, Any], notification_id: str, 
                       data: NotificationUpdate) -> Optional[dict]:
    record = store["notifications"].get(notification_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_notification(store, record)


def resend_notification(store: dict[str, Any], notification_id: str) -> Optional[dict]:
    record = store["notifications"].get(notification_id)
    if not record:
        return None
    
    record["status"] = "pending"
    record["retry_count"] = record.get("retry_count", 0) + 1
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_notification(store, record)


# Report functions
def create_report(store: dict[str, Any], data: ReportCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    users = list(store["users"].values())
    generated_by = users[0]["id"] if users else None
    
    file_ext = data.format
    file_name = f"report_{record_id[:8]}.{file_ext}"
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "completed",
        "file_name": file_name,
        "file_size": 1024,
        "parameters": data.model_dump(),
        "generated_by_user_id": generated_by,
        "error_message": None,
        "completed_at": now,
        "created_at": now,
        "updated_at": now
    }
    store["reports"][record_id] = record
    
    return _enrich_report(store, record)


def get_report(store: dict[str, Any], report_id: str) -> Optional[dict]:
    record = store["reports"].get(report_id)
    if not record:
        return None
    return _enrich_report(store, record)


def get_reports(store: dict[str, Any], type: str = None, status: str = None,
               start_date: str = None, end_date: str = None,
               page: int = 1, page_size: int = 20) -> dict:
    items = [_enrich_report(store, r) for r in store["reports"].values()]
    
    if type:
        items = [i for i in items if i.get("type") == type]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if start_date:
        start = datetime.strptime(start_date, "%Y-%m-%d")
        items = [i for i in items if i["created_at"] >= start]
    
    if end_date:
        end = datetime.strptime(end_date, "%Y-%m-%d")
        items = [i for i in items if i["created_at"] <= end]
    
    items.sort(key=lambda i: i.get("created_at"), reverse=True)
    
    total = len(items)
    start_idx = (page - 1) * page_size
    paginated = items[start_idx:start_idx + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def delete_report(store: dict[str, Any], report_id: str) -> bool:
    if report_id not in store["reports"]:
        return False
    del store["reports"][report_id]
    return True


def get_report_content(store: dict[str, Any], report_id: str) -> bytes:
    report = store["reports"].get(report_id)
    if not report:
        return b""
    return b"Report content placeholder"


# Scheduled Report functions
def create_scheduled_report(store: dict[str, Any], data: ScheduledReportCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "last_run_at": None,
        "next_run_at": now + timedelta(days=1),
        "run_count": 0,
        "created_at": now,
        "updated_at": now
    }
    store["scheduled_reports"][record_id] = record
    
    return _enrich_scheduled_report(record)


def get_scheduled_report(store: dict[str, Any], report_id: str) -> Optional[dict]:
    record = store["scheduled_reports"].get(report_id)
    if not record:
        return None
    return _enrich_scheduled_report(record)


def get_scheduled_reports(store: dict[str, Any], type: str = None, is_active: bool = None,
                         page: int = 1, page_size: int = 20) -> dict:
    items = [_enrich_scheduled_report(r) for r in store["scheduled_reports"].values()]
    
    if type:
        items = [i for i in items if i.get("type") == type]
    
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
    
    items.sort(key=lambda i: i.get("name", ""))
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def update_scheduled_report(store: dict[str, Any], report_id: str,
                           data: ScheduledReportUpdate) -> Optional[dict]:
    record = store["scheduled_reports"].get(report_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    
    if data.schedule_cron:
        record["next_run_at"] = datetime.utcnow() + timedelta(days=1)
    
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_scheduled_report(record)


def delete_scheduled_report(store: dict[str, Any], report_id: str) -> bool:
    if report_id not in store["scheduled_reports"]:
        return False
    del store["scheduled_reports"][report_id]
    return True


# Audit Log functions
def get_entity_audit_logs(store: dict[str, Any], entity_type: str, entity_id: str,
                         page: int = 1, page_size: int = 20) -> dict:
    items = [_enrich_audit_log(store, r) for r in store["audit_logs"].values()
             if r["entity_type"] == entity_type and r["entity_id"] == entity_id]
    
    items.sort(key=lambda i: i.get("created_at"), reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def get_audit_logs(store: dict[str, Any], entity_type: str = None, entity_id: str = None,
                  action: str = None, user_id: str = None, start_date: str = None,
                  end_date: str = None, page: int = 1, page_size: int = 50) -> dict:
    items = [_enrich_audit_log(store, r) for r in store["audit_logs"].values()]
    
    if entity_type:
        items = [i for i in items if i.get("entity_type") == entity_type]
    
    if entity_id:
        items = [i for i in items if i.get("entity_id") == entity_id]
    
    if action:
        items = [i for i in items if i.get("action") == action]
    
    if user_id:
        items = [i for i in items if i.get("user_id") == user_id]
    
    if start_date:
        start = datetime.fromisoformat(start_date.replace("Z", "+00:00"))
        items = [i for i in items if i["created_at"] >= start]
    
    if end_date:
        end = datetime.fromisoformat(end_date.replace("Z", "+00:00"))
        items = [i for i in items if i["created_at"] <= end]
    
    items.sort(key=lambda i: i.get("created_at"), reverse=True)
    
    total = len(items)
    start_idx = (page - 1) * page_size
    paginated = items[start_idx:start_idx + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }


# Settings functions
def get_settings(store: dict[str, Any]) -> dict:
    return _get_settings_record(store)


def update_settings(store: dict[str, Any], data: SettingsUpdate) -> dict:
    settings = _get_settings_record(store)
    
    for field, value in data.model_dump(exclude_unset=True).items():
        settings[field] = value
    settings["updated_at"] = datetime.utcnow()
    
    _create_audit_log(store, "settings", settings["id"], "update", data.model_dump(exclude_unset=True))
    
    return settings


# Academic Year functions
def create_academic_year(store: dict[str, Any], data: AcademicYearCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    if data.is_current:
        for year in store["academic_years"].values():
            year["is_current"] = False
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now
    }
    store["academic_years"][record_id] = record
    
    return _enrich_academic_year(record)


def get_academic_year(store: dict[str, Any], year_id: str) -> Optional[dict]:
    record = store["academic_years"].get(year_id)
    if not record:
        return None
    return _enrich_academic_year(record)


def get_academic_years(store: dict[str, Any], page: int = 1, page_size: int = 20) -> dict:
    items = [_enrich_academic_year(r) for r in store["academic_years"].values()]
    
    items.sort(key=lambda i: i.get("start_date"), reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def update_academic_year(store: dict[str, Any], year_id: str, 
                        data: AcademicYearUpdate) -> Optional[dict]:
    record = store["academic_years"].get(year_id)
    if not record:
        return None
    
    if data.is_current:
        for year in store["academic_years"].values():
            if year["id"] != year_id:
                year["is_current"] = False
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_academic_year(record)


def delete_academic_year(store: dict[str, Any], year_id: str) -> bool:
    if year_id not in store["academic_years"]:
        return False
    del store["academic_years"][year_id]
    return True


def seed_data() -> None:
    from src.database import get_store
    store = get_store()
    
    if store["students"]:
        return
    
    _get_settings_record(store)
    
    user1 = create_user(store, UserCreate(
        email="admin@school.edu",
        first_name="Sarah",
        last_name="Johnson",
        role="admin",
        phone="555-0101",
        status="active"
    ))
    
    user2 = create_user(store, UserCreate(
        email="teacher1@school.edu",
        first_name="Michael",
        last_name="Williams",
        role="teacher",
        phone="555-0102",
        status="active"
    ))
    
    user3 = create_user(store, UserCreate(
        email="teacher2@school.edu",
        first_name="Emily",
        last_name="Davis",
        role="teacher",
        phone="555-0103",
        status="active"
    ))
    
    year1 = create_academic_year(store, AcademicYearCreate(
        name="2024-2025",
        start_date=date(2024, 8, 15),
        end_date=date(2025, 6, 15),
        is_current=True
    ))
    
    class1 = create_class(store, ClassCreate(
        name="Grade 5 - Section A",
        grade_level="5",
        section="A",
        academic_year="2024-2025",
        teacher_id=user2["id"],
        room_number="101",
        capacity=30,
        description="Fifth grade homeroom class"
    ))
    
    class2 = create_class(store, ClassCreate(
        name="Grade 6 - Section A",
        grade_level="6",
        section="A",
        academic_year="2024-2025",
        teacher_id=user3["id"],
        room_number="102",
        capacity=28,
        description="Sixth grade homeroom class"
    ))
    
    student1 = create_student(store, StudentCreate(
        first_name="Emma",
        middle_name="Rose",
        last_name="Thompson",
        date_of_birth=date(2014, 3, 15),
        gender="female",
        grade_level="5",
        section="A",
        class_id=class1["id"],
        email="emma.t@studentmail.edu",
        phone="555-1001",
        address_line1="123 Oak Street",
        city="Springfield",
        state="IL",
        postal_code="62701",
        country="USA",
        status="active"
    ))
    
    student2 = create_student(store, StudentCreate(
        first_name="James",
        last_name="Rodriguez",
        date_of_birth=date(2014, 7, 22),
        gender="male",
        grade_level="5",
        section="A",
        class_id=class1["id"],
        email="james.r@studentmail.edu",
        phone="555-1002",
        address_line1="456 Maple Avenue",
        city="Springfield",
        state="IL",
        postal_code="62702",
        country="USA",
        blood_type="A+",
        status="active"
    ))
    
    student3 = create_student(store, StudentCreate(
        first_name="Sophia",
        middle_name="Marie",
        last_name="Chen",
        date_of_birth=date(2013, 11, 8),
        gender="female",
        grade_level="6",
        section="A",
        class_id=class2["id"],
        email="sophia.c@studentmail.edu",
        phone="555-1003",
        address_line1="789 Pine Road",
        city="Springfield",
        state="IL",
        postal_code="62703",
        country="USA",
        allergies="Peanuts",
        status="active"
    ))
    
    student4 = create_student(store, StudentCreate(
        first_name="Ethan",
        last_name="Williams",
        date_of_birth=date(2013, 5, 30),
        gender="male",
        grade_level="6",
        section="A",
        class_id=class2["id"],
        email="ethan.w@studentmail.edu",
        phone="555-1004",
        address_line1="321 Elm Street",
        city="Springfield",
        state="IL",
        postal_code="62704",
        country="USA",
        status="active"
    ))
    
    create_emergency_contact(store, EmergencyContactCreate(
        student_id=student1["id"],
        name="Linda Thompson",
        relationship="parent",
        phone_primary="555-2001",
        phone_secondary="555-2002",
        email="linda.t@email.com",
        address="123 Oak Street, Springfield, IL 62701",
        is_primary=True,
        can_pickup=True,
        priority_order=1
    ))
    
    create_emergency_contact(store, EmergencyContactCreate(
        student_id=student2["id"],
        name="Maria Rodriguez",
        relationship="parent",
        phone_primary="555-2003",
        email="maria.r@email.com",
        is_primary=True,
        can_pickup=True,
        priority_order=1
    ))
    
    create_emergency_contact(store, EmergencyContactCreate(
        student_id=student3["id"],
        name="Wei Chen",
        relationship="parent",
        phone_primary="555-2004",
        phone_secondary="555-2005",
        email="wei.c@email.com",
        is_primary=True,
        can_pickup=True,
        priority_order=1
    ))
    
    today = date.today()
    for i in range(5):
        attendance_date = today - timedelta(days=i)
        
        create_attendance_record(store, AttendanceRecordCreate(
            student_id=student1["id"],
            class_id=class1["id"],
            date=attendance_date,
            status="present" if i != 2 else "absent",
            check_in_time="08:30",
            notes=None
        ))
        
        create_attendance_record(store, AttendanceRecordCreate(
            student_id=student2["id"],
            class_id=class1["id"],
            date=attendance_date,
            status="present" if i != 1 else "late",
            check_in_time="08:30" if i != 1 else "09:15",
            notes="Traffic delay" if i == 1 else None
        ))
        
        create_attendance_record(store, AttendanceRecordCreate(
            student_id=student3["id"],
            class_id=class2["id"],
            date=attendance_date,
            status="present",
            check_in_time="08:25",
            notes=None
        ))
        
        create_attendance_record(store, AttendanceRecordCreate(
            student_id=student4["id"],
            class_id=class2["id"],
            date=attendance_date,
            status="present" if i not in [0, 3] else "absent",
            check_in_time="08:30" if i not in [0, 3] else None,
            notes="Medical appointment" if i == 3 else None
        ))
    
    create_notification(store, NotificationCreate(
        type="absence",
        student_id=student1["id"],
        recipient_type="email",
        recipient_email="linda.t@email.com",
        subject="Absence Notification - Emma Thompson",
        message="This is to notify you that Emma Thompson was marked absent today."
    ))
    
    create_scheduled_report(store, ScheduledReportCreate(
        name="Daily Attendance Report",
        type="daily_attendance",
        format="pdf",
        schedule_cron="0 18 * * 1-5",
        recipients=["admin@school.edu", "principal@school.edu"],
        is_active=True
    ))