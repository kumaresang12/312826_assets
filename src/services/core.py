import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import (
    StudentCreate, StudentUpdate, ClassCreate, ClassUpdate,
    AttendanceCreate, AttendanceUpdate, BulkAttendanceCreate
)
from src.database import get_store

_student_counter = 0
_class_counter = 0


def _next_student_number(store: dict[str, Any]) -> str:
    global _student_counter
    _student_counter = max(_student_counter, len(store["students"]))
    _student_counter += 1
    return f"STU-{_student_counter:06d}"


def _next_class_code(store: dict[str, Any]) -> str:
    global _class_counter
    _class_counter = max(_class_counter, len(store["classes"]))
    _class_counter += 1
    return f"CLS-{_class_counter:04d}"


def _get_class_name(store: dict[str, Any], class_id: Optional[str]) -> Optional[str]:
    if not class_id:
        return None
    cls = store["classes"].get(class_id)
    return cls["name"] if cls else None


def _get_student_count(store: dict[str, Any], class_id: str) -> int:
    return sum(1 for s in store["students"].values() if s.get("class_id") == class_id and s.get("status") == "active")


def _enrich_student(store: dict[str, Any], student: dict) -> dict:
    enriched = dict(student)
    enriched["class_name"] = _get_class_name(store, student.get("class_id"))
    return enriched


def _enrich_class(store: dict[str, Any], cls: dict) -> dict:
    enriched = dict(cls)
    enriched["student_count"] = _get_student_count(store, cls["id"])
    return enriched


def _enrich_attendance(store: dict[str, Any], record: dict) -> dict:
    enriched = dict(record)
    student = store["students"].get(record["student_id"], {})
    cls = store["classes"].get(record["class_id"], {})
    enriched["student_name"] = f"{student.get('first_name', '')} {student.get('last_name', '')}".strip()
    enriched["student_number"] = student.get("student_number", "")
    enriched["class_name"] = cls.get("name", "")
    return enriched


def _validate_time_order(check_in: Optional[str], check_out: Optional[str]) -> bool:
    if check_in and check_out:
        return check_out > check_in
    return True


# Student CRUD
def create_student(store: dict[str, Any], data: StudentCreate) -> dict:
    email_lower = data.email.lower()
    for s in store["students"].values():
        if s.get("email", "").lower() == email_lower:
            return {"error": "email_exists"}
    
    if data.class_id and data.class_id not in store["classes"]:
        return {"error": "class_not_found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "student_number": _next_student_number(store),
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["students"][record_id] = record
    return _enrich_student(store, record)


def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    student = store["students"].get(student_id)
    if not student:
        return None
    return _enrich_student(store, student)


def get_students(store: dict[str, Any], search: Optional[str] = None, class_id: Optional[str] = None,
                 status: Optional[str] = None, grade_level: Optional[str] = None,
                 sort_by: str = "last_name", order: str = "asc",
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store["students"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in i.get("first_name", "").lower() or
                 search_lower in i.get("last_name", "").lower() or
                 search_lower in i.get("email", "").lower() or
                 search_lower in i.get("student_number", "").lower()]
    
    if class_id:
        items = [i for i in items if i.get("class_id") == class_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if grade_level:
        items = [i for i in items if i.get("grade_level") == grade_level]
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": [_enrich_student(store, s) for s in paginated],
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_student(store: dict[str, Any], student_id: str, data: StudentUpdate) -> Optional[dict]:
    student = store["students"].get(student_id)
    if not student:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "email" in update_data:
        email_lower = update_data["email"].lower()
        for s in store["students"].values():
            if s["id"] != student_id and s.get("email", "").lower() == email_lower:
                return {"error": "email_exists"}
    
    if "class_id" in update_data and update_data["class_id"]:
        if update_data["class_id"] not in store["classes"]:
            return {"error": "class_not_found"}
    
    for field, value in update_data.items():
        student[field] = value
    student["updated_at"] = datetime.utcnow()
    
    return _enrich_student(store, student)


def delete_student(store: dict[str, Any], student_id: str) -> bool:
    student = store["students"].get(student_id)
    if not student:
        return False
    student["status"] = "inactive"
    student["updated_at"] = datetime.utcnow()
    return True


def export_students(store: dict[str, Any], class_id: Optional[str] = None, status: Optional[str] = None) -> str:
    items = list(store["students"].values())
    
    if class_id:
        items = [i for i in items if i.get("class_id") == class_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    
    lines = ["student_number,first_name,last_name,email,grade_level,class,status,enrollment_date"]
    for s in items:
        class_name = _get_class_name(store, s.get("class_id")) or ""
        enrollment_date = s.get("enrollment_date")
        if isinstance(enrollment_date, date):
            enrollment_date = enrollment_date.isoformat()
        lines.append(f"{s.get('student_number','')},{s.get('first_name','')},{s.get('last_name','')},{s.get('email','')},{s.get('grade_level','')},{class_name},{s.get('status','')},{enrollment_date or ''}")
    
    return "\n".join(lines)


# Class CRUD
def create_class(store: dict[str, Any], data: ClassCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "class_code": _next_class_code(store),
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["classes"][record_id] = record
    return _enrich_class(store, record)


def get_class(store: dict[str, Any], class_id: str) -> Optional[dict]:
    cls = store["classes"].get(class_id)
    if not cls:
        return None
    return _enrich_class(store, cls)


def get_classes(store: dict[str, Any], search: Optional[str] = None, academic_year: Optional[str] = None,
                status: Optional[str] = None, sort_by: str = "name", order: str = "asc",
                page: int = 1, page_size: int = 20) -> dict:
    items = list(store["classes"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in i.get("name", "").lower() or
                 search_lower in i.get("class_code", "").lower()]
    
    if academic_year:
        items = [i for i in items if i.get("academic_year") == academic_year]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": [_enrich_class(store, c) for c in paginated],
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_class(store: dict[str, Any], class_id: str, data: ClassUpdate) -> Optional[dict]:
    cls = store["classes"].get(class_id)
    if not cls:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        cls[field] = value
    cls["updated_at"] = datetime.utcnow()
    
    return _enrich_class(store, cls)


def delete_class(store: dict[str, Any], class_id: str) -> Any:
    cls = store["classes"].get(class_id)
    if not cls:
        return False
    
    has_attendance = any(r.get("class_id") == class_id for r in store["attendance_records"].values())
    if has_attendance:
        return {"error": "has_attendance"}
    
    cls["status"] = "archived"
    cls["updated_at"] = datetime.utcnow()
    return True


def list_class_students(store: dict[str, Any], class_id: str) -> dict:
    if class_id not in store["classes"]:
        return {"error": "class_not_found"}
    
    students = [s for s in store["students"].values() 
                if s.get("class_id") == class_id and s.get("status") == "active"]
    
    return {
        "items": [_enrich_student(store, s) for s in students],
        "total": len(students)
    }


# Attendance CRUD
def create_attendance_record(store: dict[str, Any], data: AttendanceCreate) -> dict:
    if data.student_id not in store["students"]:
        return {"error": "student_not_found"}
    
    if data.class_id not in store["classes"]:
        return {"error": "class_not_found"}
    
    student = store["students"][data.student_id]
    if student.get("class_id") != data.class_id:
        return {"error": "student_not_in_class"}
    
    if not _validate_time_order(data.check_in_time, data.check_out_time):
        return {"error": "invalid_time"}
    
    att_date = data.attendance_date
    for r in store["attendance_records"].values():
        r_date = r.get("attendance_date")
        if isinstance(r_date, str):
            r_date = date.fromisoformat(r_date)
        if (r.get("student_id") == data.student_id and 
            r.get("class_id") == data.class_id and 
            r_date == att_date):
            return {"error": "duplicate"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "version": 1,
        "created_at": now,
        "updated_at": now,
    }
    store["attendance_records"][record_id] = record
    return _enrich_attendance(store, record)


def get_attendance_record(store: dict[str, Any], attendance_id: str) -> Optional[dict]:
    record = store["attendance_records"].get(attendance_id)
    if not record:
        return None
    return _enrich_attendance(store, record)


def get_attendance_records(store: dict[str, Any], class_id: Optional[str] = None,
                           student_id: Optional[str] = None, att_date: Optional[str] = None,
                           date_from: Optional[str] = None, date_to: Optional[str] = None,
                           status: Optional[str] = None, sort_by: str = "attendance_date",
                           order: str = "desc", page: int = 1, page_size: int = 50) -> dict:
    items = list(store["attendance_records"].values())
    
    if class_id:
        items = [i for i in items if i.get("class_id") == class_id]
    
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    
    if att_date:
        target_date = date.fromisoformat(att_date)
        items = [i for i in items if _get_record_date(i) == target_date]
    
    if date_from:
        from_date = date.fromisoformat(date_from)
        items = [i for i in items if _get_record_date(i) >= from_date]
    
    if date_to:
        to_date = date.fromisoformat(date_to)
        items = [i for i in items if _get_record_date(i) <= to_date]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = order == "desc"
    if sort_by == "student_name":
        def get_student_name(r):
            s = store["students"].get(r.get("student_id"), {})
            return f"{s.get('last_name', '')} {s.get('first_name', '')}"
        items.sort(key=get_student_name, reverse=reverse)
    else:
        items.sort(key=lambda i: str(i.get(sort_by) or ""), reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": [_enrich_attendance(store, r) for r in paginated],
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def _get_record_date(record: dict) -> date:
    d = record.get("attendance_date")
    if isinstance(d, date):
        return d
    if isinstance(d, str):
        return date.fromisoformat(d)
    return date.today()


def update_attendance_record(store: dict[str, Any], attendance_id: str, data: AttendanceUpdate) -> Optional[dict]:
    record = store["attendance_records"].get(attendance_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "version" in update_data and update_data["version"] != record["version"]:
        return {"error": "version_conflict"}
    
    check_in = update_data.get("check_in_time", record.get("check_in_time"))
    check_out = update_data.get("check_out_time", record.get("check_out_time"))
    if not _validate_time_order(check_in, check_out):
        return {"error": "invalid_time"}
    
    for field, value in update_data.items():
        if field != "version":
            record[field] = value
    record["version"] = record.get("version", 1) + 1
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_attendance(store, record)


def delete_attendance_record(store: dict[str, Any], attendance_id: str) -> bool:
    if attendance_id not in store["attendance_records"]:
        return False
    del store["attendance_records"][attendance_id]
    return True


def validate_attendance_submission(store: dict[str, Any], data: BulkAttendanceCreate) -> dict:
    errors = []
    missing_students = []
    duplicate_records = []
    invalid_students = []
    
    if data.class_id not in store["classes"]:
        errors.append("Class not found")
        return {
            "is_valid": False,
            "total_students_in_class": 0,
            "records_provided": len(data.records),
            "missing_students": [],
            "duplicate_records": [],
            "invalid_students": [],
            "errors": errors
        }
    
    class_students = [s for s in store["students"].values() 
                      if s.get("class_id") == data.class_id and s.get("status") == "active"]
    class_student_ids = {s["id"] for s in class_students}
    
    provided_ids = []
    for rec in data.records:
        if rec.student_id not in store["students"]:
            invalid_students.append(rec.student_id)
        elif rec.student_id not in class_student_ids:
            invalid_students.append(rec.student_id)
        
        if rec.student_id in provided_ids:
            duplicate_records.append(rec.student_id)
        provided_ids.append(rec.student_id)
    
    valid_provided_ids = set(provided_ids) - set(invalid_students)
    missing_students = list(class_student_ids - valid_provided_ids)
    
    is_valid = (len(errors) == 0 and len(missing_students) == 0 and 
                len(duplicate_records) == 0 and len(invalid_students) == 0)
    
    if missing_students:
        errors.append(f"Missing attendance for {len(missing_students)} students")
    if duplicate_records:
        errors.append(f"Duplicate records for {len(duplicate_records)} students")
    if invalid_students:
        errors.append(f"Invalid students: {len(invalid_students)}")
    
    return {
        "is_valid": is_valid,
        "total_students_in_class": len(class_students),
        "records_provided": len(data.records),
        "missing_students": missing_students,
        "duplicate_records": list(set(duplicate_records)),
        "invalid_students": list(set(invalid_students)),
        "errors": errors
    }


def create_bulk_attendance(store: dict[str, Any], data: BulkAttendanceCreate) -> dict:
    if data.class_id not in store["classes"]:
        return {"error": "class_not_found"}
    
    validation = validate_attendance_submission(store, data)
    if not validation["is_valid"]:
        return {"error": "validation_failed", "message": "; ".join(validation["errors"])}
    
    created_count = 0
    updated_count = 0
    records = []
    
    for rec in data.records:
        existing = None
        att_date = data.attendance_date
        for r in store["attendance_records"].values():
            r_date = r.get("attendance_date")
            if isinstance(r_date, str):
                r_date = date.fromisoformat(r_date)
            if (r.get("student_id") == rec.student_id and 
                r.get("class_id") == data.class_id and 
                r_date == att_date):
                existing = r
                break
        
        if existing:
            existing["status"] = rec.status
            existing["check_in_time"] = rec.check_in_time
            existing["notes"] = rec.notes
            existing["recorded_by"] = data.recorded_by
            existing["version"] = existing.get("version", 1) + 1
            existing["updated_at"] = datetime.utcnow()
            records.append(_enrich_attendance(store, existing))
            updated_count += 1
        else:
            record_id = str(uuid.uuid4())
            now = datetime.utcnow()
            record = {
                "id": record_id,
                "student_id": rec.student_id,
                "class_id": data.class_id,
                "attendance_date": data.attendance_date,
                "status": rec.status,
                "check_in_time": rec.check_in_time,
                "check_out_time": None,
                "notes": rec.notes,
                "recorded_by": data.recorded_by,
                "version": 1,
                "created_at": now,
                "updated_at": now,
            }
            store["attendance_records"][record_id] = record
            records.append(_enrich_attendance(store, record))
            created_count += 1
    
    return {
        "success": True,
        "created_count": created_count,
        "updated_count": updated_count,
        "validation_passed": True,
        "records": records
    }


# Report functions
def get_dashboard_stats(store: dict[str, Any], date_str: Optional[str] = None) -> dict:
    target_date = date.fromisoformat(date_str) if date_str else date.today()
    
    total_students = sum(1 for s in store["students"].values() if s.get("status") == "active")
    total_classes = sum(1 for c in store["classes"].values() if c.get("status") == "active")
    
    today_records = [r for r in store["attendance_records"].values() 
                    if _get_record_date(r) == target_date]
    
    present_today = sum(1 for r in today_records if r.get("status") == "present")
    absent_today = sum(1 for r in today_records if r.get("status") == "absent")
    late_today = sum(1 for r in today_records if r.get("status") == "late")
    excused_today = sum(1 for r in today_records if r.get("status") == "excused")
    
    attendance_recorded = len(today_records)
    attendance_rate = 0.0
    if attendance_recorded > 0:
        attendance_rate = ((present_today + late_today) / attendance_recorded) * 100
    
    active_classes = [c for c in store["classes"].values() if c.get("status") == "active"]
    classes_with_attendance = set(r.get("class_id") for r in today_records)
    classes_completed = len(classes_with_attendance)
    classes_pending = len(active_classes) - classes_completed
    
    weekly_trend = []
    for i in range(7):
        trend_date = target_date - timedelta(days=6-i)
        day_records = [r for r in store["attendance_records"].values() 
                      if _get_record_date(r) == trend_date]
        if day_records:
            day_present = sum(1 for r in day_records if r.get("status") in ["present", "late"])
            day_rate = (day_present / len(day_records)) * 100
        else:
            day_rate = 0.0
        weekly_trend.append({"date": trend_date, "attendance_rate": round(day_rate, 2)})
    
    return {
        "date": target_date,
        "total_students": total_students,
        "total_classes": total_classes,
        "attendance_recorded_today": attendance_recorded,
        "present_today": present_today,
        "absent_today": absent_today,
        "late_today": late_today,
        "excused_today": excused_today,
        "attendance_rate_today": round(attendance_rate, 2),
        "classes_completed_today": classes_completed,
        "classes_pending_today": max(0, classes_pending),
        "weekly_trend": weekly_trend
    }


def get_attendance_summary(store: dict[str, Any], class_id: Optional[str], student_id: Optional[str],
                           date_from_str: str, date_to_str: str, group_by: str = "day") -> dict:
    from_date = date.fromisoformat(date_from_str)
    to_date = date.fromisoformat(date_to_str)
    
    records = list(store["attendance_records"].values())
    records = [r for r in records if from_date <= _get_record_date(r) <= to_date]
    
    if class_id:
        records = [r for r in records if r.get("class_id") == class_id]
    if student_id:
        records = [r for r in records if r.get("student_id") == student_id]
    
    summary_by_status = {"present": 0, "absent": 0, "late": 0, "excused": 0, "early_departure": 0}
    for r in records:
        status = r.get("status")
        if status in summary_by_status:
            summary_by_status[status] += 1
    
    total_records = len(records)
    overall_rate = 0.0
    if total_records > 0:
        overall_rate = ((summary_by_status["present"] + summary_by_status["late"]) / total_records) * 100
    
    unique_dates = set(_get_record_date(r) for r in records)
    total_school_days = len(unique_dates)
    
    data = []
    if group_by == "day":
        grouped = {}
        for r in records:
            d = _get_record_date(r)
            period = d.isoformat()
            if period not in grouped:
                grouped[period] = {"present": 0, "absent": 0, "late": 0, "excused": 0, "early_departure": 0, "total": 0}
            grouped[period][r.get("status", "absent")] += 1
            grouped[period]["total"] += 1
        
        for period in sorted(grouped.keys()):
            g = grouped[period]
            rate = ((g["present"] + g["late"]) / g["total"]) * 100 if g["total"] > 0 else 0
            data.append({
                "period": period,
                "total_records": g["total"],
                "present": g["present"],
                "absent": g["absent"],
                "late": g["late"],
                "excused": g["excused"],
                "attendance_rate": round(rate, 2)
            })
    elif group_by == "week":
        grouped = {}
        for r in records:
            d = _get_record_date(r)
            week_start = d - timedelta(days=d.weekday())
            period = f"Week of {week_start.isoformat()}"
            if period not in grouped:
                grouped[period] = {"present": 0, "absent": 0, "late": 0, "excused": 0, "early_departure": 0, "total": 0}
            grouped[period][r.get("status", "absent")] += 1
            grouped[period]["total"] += 1
        
        for period in sorted(grouped.keys()):
            g = grouped[period]
            rate = ((g["present"] + g["late"]) / g["total"]) * 100 if g["total"] > 0 else 0
            data.append({
                "period": period,
                "total_records": g["total"],
                "present": g["present"],
                "absent": g["absent"],
                "late": g["late"],
                "excused": g["excused"],
                "attendance_rate": round(rate, 2)
            })
    else:
        grouped = {}
        for r in records:
            d = _get_record_date(r)
            period = f"{d.year}-{d.month:02d}"
            if period not in grouped:
                grouped[period] = {"present": 0, "absent": 0, "late": 0, "excused": 0, "early_departure": 0, "total": 0}
            grouped[period][r.get("status", "absent")] += 1
            grouped[period]["total"] += 1
        
        for period in sorted(grouped.keys()):
            g = grouped[period]
            rate = ((g["present"] + g["late"]) / g["total"]) * 100 if g["total"] > 0 else 0
            data.append({
                "period": period,
                "total_records": g["total"],
                "present": g["present"],
                "absent": g["absent"],
                "late": g["late"],
                "excused": g["excused"],
                "attendance_rate": round(rate, 2)
            })
    
    return {
        "date_from": from_date,
        "date_to": to_date,
        "total_school_days": total_school_days,
        "overall_attendance_rate": round(overall_rate, 2),
        "summary_by_status": summary_by_status,
        "data": data
    }


def export_attendance_summary(store: dict[str, Any], class_id: Optional[str],
                              date_from_str: str, date_to_str: str) -> str:
    summary = get_attendance_summary(store, class_id, None, date_from_str, date_to_str, "day")
    
    lines = ["date,total_records,present,absent,late,excused,attendance_rate"]
    for item in summary["data"]:
        lines.append(f"{item['period']},{item['total_records']},{item['present']},{item['absent']},{item['late']},{item['excused']},{item['attendance_rate']}")
    
    return "\n".join(lines)


def get_student_attendance_report(store: dict[str, Any], student_id: str,
                                  date_from_str: Optional[str], date_to_str: Optional[str]) -> dict:
    student = store["students"].get(student_id)
    if not student:
        return {"error": "student_not_found"}
    
    today = date.today()
    from_date = date.fromisoformat(date_from_str) if date_from_str else today - timedelta(days=30)
    to_date = date.fromisoformat(date_to_str) if date_to_str else today
    
    records = [r for r in store["attendance_records"].values()
               if r.get("student_id") == student_id and from_date <= _get_record_date(r) <= to_date]
    
    days_present = sum(1 for r in records if r.get("status") == "present")
    days_absent = sum(1 for r in records if r.get("status") == "absent")
    days_late = sum(1 for r in records if r.get("status") == "late")
    days_excused = sum(1 for r in records if r.get("status") == "excused")
    
    total = len(records)
    attendance_rate = 0.0
    if total > 0:
        attendance_rate = ((days_present + days_late) / total) * 100
    
    unique_dates = set(_get_record_date(r) for r in records)
    total_school_days = len(unique_dates)
    
    absences = [r for r in records if r.get("status") == "absent"]
    absences.sort(key=lambda r: _get_record_date(r), reverse=True)
    recent_absences = [_enrich_attendance(store, r) for r in absences[:5]]
    
    return {
        "student": _enrich_student(store, student),
        "date_from": from_date,
        "date_to": to_date,
        "total_school_days": total_school_days,
        "days_present": days_present,
        "days_absent": days_absent,
        "days_late": days_late,
        "days_excused": days_excused,
        "attendance_rate": round(attendance_rate, 2),
        "recent_absences": recent_absences
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store["classes"]:
        return
    
    today = date.today()
    
    # Create classes
    class1 = create_class(store, ClassCreate(
        name="Introduction to Computer Science",
        description="Fundamentals of programming and computational thinking",
        academic_year="2024-2025",
        room_number="CS-101",
        schedule="MWF 9:00-10:00",
        capacity=30,
        status="active"
    ))
    
    class2 = create_class(store, ClassCreate(
        name="Advanced Mathematics",
        description="Calculus and linear algebra",
        academic_year="2024-2025",
        room_number="MATH-201",
        schedule="TTh 10:30-12:00",
        capacity=25,
        status="active"
    ))
    
    class3 = create_class(store, ClassCreate(
        name="English Literature",
        description="Survey of American and British literature",
        academic_year="2024-2025",
        room_number="ENG-105",
        schedule="MWF 11:00-12:00",
        capacity=35,
        status="active"
    ))
    
    # Create students
    student1 = create_student(store, StudentCreate(
        first_name="Emma",
        last_name="Johnson",
        email="emma.johnson@school.edu",
        phone="555-0101",
        date_of_birth=date(2006, 3, 15),
        grade_level="junior",
        class_id=class1["id"],
        status="active",
        enrollment_date=today - timedelta(days=365),
        emergency_contact_name="Sarah Johnson",
        emergency_contact_phone="555-0102"
    ))
    
    student2 = create_student(store, StudentCreate(
        first_name="Liam",
        last_name="Williams",
        email="liam.williams@school.edu",
        phone="555-0201",
        date_of_birth=date(2005, 7, 22),
        grade_level="senior",
        class_id=class1["id"],
        status="active",
        enrollment_date=today - timedelta(days=730),
        emergency_contact_name="Michael Williams",
        emergency_contact_phone="555-0202"
    ))
    
    student3 = create_student(store, StudentCreate(
        first_name="Olivia",
        last_name="Brown",
        email="olivia.brown@school.edu",
        phone="555-0301",
        date_of_birth=date(2007, 11, 8),
        grade_level="sophomore",
        class_id=class1["id"],
        status="active",
        enrollment_date=today - timedelta(days=180),
        emergency_contact_name="Jennifer Brown",
        emergency_contact_phone="555-0302"
    ))
    
    student4 = create_student(store, StudentCreate(
        first_name="Noah",
        last_name="Davis",
        email="noah.davis@school.edu",
        phone="555-0401",
        date_of_birth=date(2008, 1, 30),
        grade_level="freshman",
        class_id=class2["id"],
        status="active",
        enrollment_date=today - timedelta(days=90),
        emergency_contact_name="Robert Davis",
        emergency_contact_phone="555-0402"
    ))
    
    student5 = create_student(store, StudentCreate(
        first_name="Sophia",
        last_name="Miller",
        email="sophia.miller@school.edu",
        phone="555-0501",
        date_of_birth=date(2006, 5, 12),
        grade_level="junior",
        class_id=class2["id"],
        status="active",
        enrollment_date=today - timedelta(days=400),
        emergency_contact_name="Lisa Miller",
        emergency_contact_phone="555-0502"
    ))
    
    # Create attendance records for the past week
    for i in range(5):
        record_date = today - timedelta(days=i)
        if record_date.weekday() < 5:
            # Class 1 attendance
            create_attendance_record(store, AttendanceCreate(
                student_id=student1["id"],
                class_id=class1["id"],
                attendance_date=record_date,
                status="present",
                check_in_time="09:00",
                recorded_by="Mr. Smith"
            ))
            create_attendance_record(store, AttendanceCreate(
                student_id=student2["id"],
                class_id=class1["id"],
                attendance_date=record_date,
                status="present" if i % 3 != 0 else "late",
                check_in_time="09:00" if i % 3 != 0 else "09:15",
                recorded_by="Mr. Smith"
            ))
            create_attendance_record(store, AttendanceCreate(
                student_id=student3["id"],
                class_id=class1["id"],
                attendance_date=record_date,
                status="present" if i != 2 else "absent",
                check_in_time="09:00" if i != 2 else None,
                notes="Doctor appointment" if i == 2 else None,
                recorded_by="Mr. Smith"
            ))
            
            # Class 2 attendance
            create_attendance_record(store, AttendanceCreate(
                student_id=student4["id"],
                class_id=class2["id"],
                attendance_date=record_date,
                status="present",
                check_in_time="10:30",
                recorded_by="Ms. Anderson"
            ))
            create_attendance_record(store, AttendanceCreate(
                student_id=student5["id"],
                class_id=class2["id"],
                attendance_date=record_date,
                status="present" if i % 2 == 0 else "excused",
                check_in_time="10:30" if i % 2 == 0 else None,
                notes="Family event" if i % 2 != 0 else None,
                recorded_by="Ms. Anderson"
            ))