import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import (
    StudentCreate, StudentUpdate,
    ClassCreate, ClassUpdate,
    AttendanceRecordCreate, AttendanceRecordUpdate, AttendanceBatchCreate,
    ReportCreate
)

_student_counter = 0
_report_counter = 0


def _next_student_number(store: dict[str, Any]) -> str:
    global _student_counter
    _student_counter = max(_student_counter, len(store["students"]))
    _student_counter += 1
    return f"STU-{_student_counter:06d}"


def _next_report_number(store: dict[str, Any]) -> str:
    global _report_counter
    _report_counter = max(_report_counter, len(store["reports"]))
    _report_counter += 1
    return f"RPT-{_report_counter:06d}"


# Student Functions
def create_student(store: dict[str, Any], data: StudentCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "student_number": _next_student_number(store),
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    record["full_name"] = f"{record['first_name']} {record['last_name']}"
    record["has_accommodation"] = record["has_iep"] or record["has_504_plan"]
    store["students"][record_id] = record
    return record


def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    student = store["students"].get(student_id)
    if student:
        student["full_name"] = f"{student['first_name']} {student['last_name']}"
        student["has_accommodation"] = student.get("has_iep", False) or student.get("has_504_plan", False)
    return student


def get_students(store: dict[str, Any], search: str = None, grade_level: str = None,
                 enrollment_status: str = None, has_accommodation: bool = None,
                 sort_by: str = "last_name", order: str = "asc",
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store["students"].values())
    
    for item in items:
        item["full_name"] = f"{item['first_name']} {item['last_name']}"
        item["has_accommodation"] = item.get("has_iep", False) or item.get("has_504_plan", False)
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in i.get("first_name", "").lower() or
                 search_lower in i.get("last_name", "").lower() or
                 search_lower in i.get("student_number", "").lower()]
    
    if grade_level:
        items = [i for i in items if i.get("grade_level") == grade_level]
    
    if enrollment_status:
        items = [i for i in items if i.get("enrollment_status") == enrollment_status]
    
    if has_accommodation is not None:
        items = [i for i in items if i.get("has_accommodation") == has_accommodation]
    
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
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def update_student(store: dict[str, Any], student_id: str, data: StudentUpdate) -> Optional[dict]:
    record = store["students"].get(student_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        if field != "student_number":
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    record["full_name"] = f"{record['first_name']} {record['last_name']}"
    record["has_accommodation"] = record.get("has_iep", False) or record.get("has_504_plan", False)
    return record


def delete_student(store: dict[str, Any], student_id: str) -> bool:
    if student_id not in store["students"]:
        return False
    store["students"][student_id]["enrollment_status"] = "inactive"
    store["students"][student_id]["updated_at"] = datetime.utcnow()
    return True


# Class Functions
def create_class(store: dict[str, Any], data: ClassCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["classes"][record_id] = record
    return _enrich_class(store, record)


def _enrich_class(store: dict[str, Any], class_record: dict) -> dict:
    class_id = class_record["id"]
    enrollment_count = sum(1 for e in store["enrollments"].values() if e.get("class_id") == class_id)
    class_record["current_enrollment"] = enrollment_count
    return class_record


def get_class(store: dict[str, Any], class_id: str) -> Optional[dict]:
    class_record = store["classes"].get(class_id)
    if class_record:
        return _enrich_class(store, class_record)
    return None


def get_classes(store: dict[str, Any], search: str = None, teacher_id: str = None,
                grade_level: str = None, subject: str = None, period: int = None,
                sort_by: str = "period", order: str = "asc",
                page: int = 1, page_size: int = 20) -> dict:
    items = [_enrich_class(store, c.copy()) for c in store["classes"].values()]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("class_name", "").lower()]
    
    if grade_level:
        items = [i for i in items if i.get("grade_level") == grade_level]
    
    if subject:
        items = [i for i in items if subject.lower() in i.get("subject", "").lower()]
    
    if period is not None:
        items = [i for i in items if i.get("period") == period]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or 0, reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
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
    enrollments_to_delete = [eid for eid, e in store["enrollments"].items() if e.get("class_id") == class_id]
    for eid in enrollments_to_delete:
        del store["enrollments"][eid]
    attendance_to_delete = [aid for aid, a in store["attendance_records"].items() if a.get("class_id") == class_id]
    for aid in attendance_to_delete:
        del store["attendance_records"][aid]
    return True


# Enrollment Functions
def list_class_enrollments(store: dict[str, Any], class_id: str) -> dict:
    enrollments = [e for e in store["enrollments"].values() if e.get("class_id") == class_id]
    enriched = []
    for e in enrollments:
        student = store["students"].get(e["student_id"], {})
        enriched.append({
            **e,
            "student_name": f"{student.get('first_name', '')} {student.get('last_name', '')}",
            "student_number": student.get("student_number", "")
        })
    return {"items": enriched, "total": len(enriched)}


def check_enrollment_exists(store: dict[str, Any], class_id: str, student_id: str) -> bool:
    return any(e.get("class_id") == class_id and e.get("student_id") == student_id 
               for e in store["enrollments"].values())


def enroll_student(store: dict[str, Any], class_id: str, student_id: str) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    student = store["students"].get(student_id, {})
    record = {
        "id": record_id,
        "class_id": class_id,
        "student_id": student_id,
        "enrolled_at": now,
        "student_name": f"{student.get('first_name', '')} {student.get('last_name', '')}",
        "student_number": student.get("student_number", "")
    }
    store["enrollments"][record_id] = record
    return record


def remove_enrollment(store: dict[str, Any], class_id: str, enrollment_id: str) -> bool:
    enrollment = store["enrollments"].get(enrollment_id)
    if not enrollment or enrollment.get("class_id") != class_id:
        return False
    del store["enrollments"][enrollment_id]
    return True


# Attendance Functions
def check_attendance_exists(store: dict[str, Any], student_id: str, class_id: str, record_date: date) -> bool:
    return any(
        a.get("student_id") == student_id and 
        a.get("class_id") == class_id and 
        a.get("date") == record_date
        for a in store["attendance_records"].values()
    )


def _enrich_attendance_record(store: dict[str, Any], record: dict) -> dict:
    student = store["students"].get(record["student_id"], {})
    class_obj = store["classes"].get(record["class_id"], {})
    record["student_name"] = f"{student.get('first_name', '')} {student.get('last_name', '')}"
    record["student_number"] = student.get("student_number", "")
    record["class_name"] = class_obj.get("class_name", "")
    return record


def create_attendance_record(store: dict[str, Any], data: AttendanceRecordCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["attendance_records"][record_id] = record
    return _enrich_attendance_record(store, record)


def create_attendance_records_batch(store: dict[str, Any], data: AttendanceBatchCreate) -> dict:
    created_records = []
    for item in data.records:
        record_id = str(uuid.uuid4())
        now = datetime.utcnow()
        record = {
            "id": record_id,
            "student_id": item.student_id,
            "class_id": data.class_id,
            "date": data.date,
            "status": item.status,
            "reason_code": item.reason_code,
            "notes": item.notes,
            "arrival_time": item.arrival_time,
            "created_at": now,
            "updated_at": now,
        }
        store["attendance_records"][record_id] = record
        created_records.append(_enrich_attendance_record(store, record))
    return {"created_count": len(created_records), "records": created_records}


def get_attendance_record(store: dict[str, Any], record_id: str) -> Optional[dict]:
    record = store["attendance_records"].get(record_id)
    if record:
        return _enrich_attendance_record(store, record.copy())
    return None


def get_attendance_records(store: dict[str, Any], class_id: str = None, student_id: str = None,
                           date_filter: date = None, start_date: date = None, end_date: date = None,
                           status: str = None, sort_by: str = "date", order: str = "desc",
                           page: int = 1, page_size: int = 20) -> dict:
    items = [_enrich_attendance_record(store, r.copy()) for r in store["attendance_records"].values()]
    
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
    
    reverse = (order == "desc")
    if sort_by == "student_name":
        items.sort(key=lambda i: i.get("student_name") or "", reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start_idx = (page - 1) * page_size
    paginated = items[start_idx:start_idx + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def update_attendance_record(store: dict[str, Any], record_id: str, data: AttendanceRecordUpdate) -> Optional[dict]:
    record = store["attendance_records"].get(record_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        if field not in ["student_id", "class_id", "date"]:
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_attendance_record(store, record)


def delete_attendance_record(store: dict[str, Any], record_id: str) -> bool:
    if record_id not in store["attendance_records"]:
        return False
    del store["attendance_records"][record_id]
    return True


# Student Attendance Summary
def get_student_attendance_summary(store: dict[str, Any], student_id: str, 
                                   start_date: date = None, end_date: date = None) -> dict:
    student = store["students"].get(student_id, {})
    records = [r for r in store["attendance_records"].values() if r.get("student_id") == student_id]
    
    if start_date:
        records = [r for r in records if r.get("date") and r["date"] >= start_date]
    if end_date:
        records = [r for r in records if r.get("date") and r["date"] <= end_date]
    
    total_days = len(records)
    present_count = sum(1 for r in records if r.get("status") == "present")
    absent_count = sum(1 for r in records if r.get("status") == "absent")
    late_count = sum(1 for r in records if r.get("status") == "late")
    excused_count = sum(1 for r in records if r.get("status") == "excused")
    unexcused_count = sum(1 for r in records if r.get("status") == "unexcused")
    
    attendance_rate = ((present_count + late_count) / total_days * 100) if total_days > 0 else 100.0
    absence_rate = ((absent_count + unexcused_count) / total_days * 100) if total_days > 0 else 0.0
    
    return {
        "student_id": student_id,
        "student_name": f"{student.get('first_name', '')} {student.get('last_name', '')}",
        "total_days": total_days,
        "present_count": present_count,
        "absent_count": absent_count,
        "late_count": late_count,
        "excused_count": excused_count,
        "unexcused_count": unexcused_count,
        "attendance_rate": round(attendance_rate, 2),
        "is_chronic_absence": absence_rate > 10
    }


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any], date_filter: date, class_id: str = None) -> dict:
    students = [s for s in store["students"].values() if s.get("enrollment_status") == "active"]
    classes = list(store["classes"].values())
    
    if class_id:
        classes = [c for c in classes if c.get("id") == class_id]
    
    today_records = [r for r in store["attendance_records"].values() if r.get("date") == date_filter]
    if class_id:
        today_records = [r for r in today_records if r.get("class_id") == class_id]
    
    classes_with_attendance = set(r.get("class_id") for r in today_records)
    attendance_taken = len(classes_with_attendance)
    attendance_pending = len(classes) - attendance_taken
    
    present_today = sum(1 for r in today_records if r.get("status") == "present")
    absent_today = sum(1 for r in today_records if r.get("status") in ["absent", "unexcused"])
    late_today = sum(1 for r in today_records if r.get("status") == "late")
    
    total_records = len(today_records)
    daily_rate = ((present_today + late_today) / total_records * 100) if total_records > 0 else 0.0
    
    chronic_count = 0
    for student in students:
        student_records = [r for r in store["attendance_records"].values() if r.get("student_id") == student["id"]]
        if student_records:
            absent = sum(1 for r in student_records if r.get("status") in ["absent", "unexcused"])
            if (absent / len(student_records) * 100) > 10:
                chronic_count += 1
    
    accommodations_count = sum(1 for s in students if s.get("has_iep") or s.get("has_504_plan"))
    
    return {
        "date": date_filter,
        "total_students": len(students),
        "total_classes": len(classes),
        "attendance_taken_today": attendance_taken,
        "attendance_pending_today": attendance_pending,
        "present_today": present_today,
        "absent_today": absent_today,
        "late_today": late_today,
        "daily_attendance_rate": round(daily_rate, 2),
        "chronic_absence_count": chronic_count,
        "students_with_accommodations": accommodations_count
    }


def get_chronic_absences(store: dict[str, Any], threshold_percent: float = 10,
                         grade_level: str = None, page: int = 1, page_size: int = 20) -> dict:
    students = [s for s in store["students"].values() if s.get("enrollment_status") == "active"]
    if grade_level:
        students = [s for s in students if s.get("grade_level") == grade_level]
    
    chronic_records = []
    for student in students:
        student_records = [r for r in store["attendance_records"].values() if r.get("student_id") == student["id"]]
        total_days = len(student_records)
        if total_days == 0:
            continue
        
        absent_days = sum(1 for r in student_records if r.get("status") in ["absent", "unexcused"])
        absence_rate = (absent_days / total_days * 100)
        
        if absence_rate > threshold_percent:
            absent_records = [r for r in student_records if r.get("status") in ["absent", "unexcused"]]
            last_absence = max((r.get("date") for r in absent_records), default=None) if absent_records else None
            
            chronic_records.append({
                "student_id": student["id"],
                "student_name": f"{student.get('first_name', '')} {student.get('last_name', '')}",
                "student_number": student.get("student_number", ""),
                "grade_level": student.get("grade_level", ""),
                "total_days": total_days,
                "absent_days": absent_days,
                "absence_rate": round(absence_rate, 2),
                "has_accommodation": student.get("has_iep", False) or student.get("has_504_plan", False),
                "last_absence_date": last_absence
            })
    
    chronic_records.sort(key=lambda x: x["absence_rate"], reverse=True)
    
    total = len(chronic_records)
    start = (page - 1) * page_size
    paginated = chronic_records[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def get_attendance_trend(store: dict[str, Any], start_date: date, end_date: date,
                         granularity: str = "daily", class_id: str = None) -> dict:
    records = list(store["attendance_records"].values())
    if class_id:
        records = [r for r in records if r.get("class_id") == class_id]
    
    records = [r for r in records if r.get("date") and start_date <= r["date"] <= end_date]
    
    if granularity == "daily":
        grouped = {}
        current = start_date
        while current <= end_date:
            grouped[current] = []
            current += timedelta(days=1)
        for r in records:
            if r["date"] in grouped:
                grouped[r["date"]].append(r)
        
        data_points = []
        for d in sorted(grouped.keys()):
            day_records = grouped[d]
            total = len(day_records)
            present = sum(1 for r in day_records if r.get("status") == "present")
            absent = sum(1 for r in day_records if r.get("status") in ["absent", "unexcused"])
            late = sum(1 for r in day_records if r.get("status") == "late")
            rate = ((present + late) / total * 100) if total > 0 else 0.0
            data_points.append({
                "date": d,
                "attendance_rate": round(rate, 2),
                "present_count": present + late,
                "absent_count": absent,
                "total_count": total
            })
    elif granularity == "weekly":
        from collections import defaultdict
        weeks = defaultdict(list)
        for r in records:
            week_start = r["date"] - timedelta(days=r["date"].weekday())
            weeks[week_start].append(r)
        
        data_points = []
        for week_start in sorted(weeks.keys()):
            week_records = weeks[week_start]
            total = len(week_records)
            present = sum(1 for r in week_records if r.get("status") == "present")
            absent = sum(1 for r in week_records if r.get("status") in ["absent", "unexcused"])
            late = sum(1 for r in week_records if r.get("status") == "late")
            rate = ((present + late) / total * 100) if total > 0 else 0.0
            data_points.append({
                "date": week_start,
                "attendance_rate": round(rate, 2),
                "present_count": present + late,
                "absent_count": absent,
                "total_count": total
            })
    else:
        from collections import defaultdict
        months = defaultdict(list)
        for r in records:
            month_start = r["date"].replace(day=1)
            months[month_start].append(r)
        
        data_points = []
        for month_start in sorted(months.keys()):
            month_records = months[month_start]
            total = len(month_records)
            present = sum(1 for r in month_records if r.get("status") == "present")
            absent = sum(1 for r in month_records if r.get("status") in ["absent", "unexcused"])
            late = sum(1 for r in month_records if r.get("status") == "late")
            rate = ((present + late) / total * 100) if total > 0 else 0.0
            data_points.append({
                "date": month_start,
                "attendance_rate": round(rate, 2),
                "present_count": present + late,
                "absent_count": absent,
                "total_count": total
            })
    
    return {"data_points": data_points}


# Report Functions
def create_report(store: dict[str, Any], data: ReportCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    class_name = None
    if data.class_id:
        class_obj = store["classes"].get(data.class_id)
        if class_obj:
            class_name = class_obj.get("class_name")
    
    title = data.title or f"{data.report_type.replace('_', ' ').title()} Report"
    
    record = {
        "id": record_id,
        "report_number": _next_report_number(store),
        "report_type": data.report_type,
        "title": title,
        "status": "completed",
        "start_date": data.start_date,
        "end_date": data.end_date,
        "class_id": data.class_id,
        "class_name": class_name,
        "grade_level": data.grade_level,
        "include_details": data.include_details,
        "file_url": f"/api/v1/reports/{record_id}/download",
        "error_message": None,
        "created_at": now,
        "completed_at": now,
    }
    store["reports"][record_id] = record
    return record


def get_report(store: dict[str, Any], report_id: str) -> Optional[dict]:
    return store["reports"].get(report_id)


def get_reports(store: dict[str, Any], report_type: str = None, status: str = None,
                start_date: date = None, end_date: date = None,
                sort_by: str = "created_at", order: str = "desc",
                page: int = 1, page_size: int = 20) -> dict:
    items = list(store["reports"].values())
    
    if report_type:
        items = [i for i in items if i.get("report_type") == report_type]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if start_date:
        items = [i for i in items if i.get("start_date") and i["start_date"] >= start_date]
    
    if end_date:
        items = [i for i in items if i.get("end_date") and i["end_date"] <= end_date]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start_idx = (page - 1) * page_size
    paginated = items[start_idx:start_idx + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def delete_report(store: dict[str, Any], report_id: str) -> bool:
    if report_id not in store["reports"]:
        return False
    del store["reports"][report_id]
    return True


def generate_report_content(store: dict[str, Any], report: dict, format: str) -> bytes:
    report_type = report.get("report_type", "")
    start_date = report.get("start_date")
    end_date = report.get("end_date")
    class_id = report.get("class_id")
    grade_level = report.get("grade_level")
    
    records = list(store["attendance_records"].values())
    if class_id:
        records = [r for r in records if r.get("class_id") == class_id]
    if start_date:
        records = [r for r in records if r.get("date") and r["date"] >= start_date]
    if end_date:
        records = [r for r in records if r.get("date") and r["date"] <= end_date]
    
    if format == "csv":
        lines = ["student_id,student_name,class_id,date,status,notes"]
        for r in records:
            student = store["students"].get(r.get("student_id"), {})
            student_name = f"{student.get('first_name', '')} {student.get('last_name', '')}"
            lines.append(f"{r.get('student_id','')},{student_name},{r.get('class_id','')},{r.get('date','')},{r.get('status','')},{r.get('notes','')}")
        return "\n".join(lines).encode("utf-8")
    else:
        content = f"Report: {report.get('title', '')}\n"
        content += f"Type: {report_type}\n"
        content += f"Period: {start_date} to {end_date}\n"
        content += f"Total Records: {len(records)}\n"
        return content.encode("utf-8")


# Seed Data
def seed_data() -> None:
    from src.database import get_store
    store = get_store()
    
    if store["students"]:
        return
    
    today = date.today()
    
    student1 = create_student(store, StudentCreate(
        first_name="Emma",
        last_name="Johnson",
        date_of_birth=today - timedelta(days=4000),
        grade_level="9",
        enrollment_status="active",
        email="emma.johnson@school.edu",
        phone="555-0101",
        has_iep=False,
        has_504_plan=False
    ))
    
    student2 = create_student(store, StudentCreate(
        first_name="Liam",
        last_name="Williams",
        date_of_birth=today - timedelta(days=4100),
        grade_level="9",
        enrollment_status="active",
        email="liam.williams@school.edu",
        phone="555-0102",
        has_iep=True,
        has_504_plan=False,
        accommodation_notes="Extended time on tests"
    ))
    
    student3 = create_student(store, StudentCreate(
        first_name="Olivia",
        last_name="Brown",
        date_of_birth=today - timedelta(days=3900),
        grade_level="10",
        enrollment_status="active",
        email="olivia.brown@school.edu",
        phone="555-0103",
        has_iep=False,
        has_504_plan=True,
        accommodation_notes="Preferential seating"
    ))
    
    student4 = create_student(store, StudentCreate(
        first_name="Noah",
        last_name="Davis",
        date_of_birth=today - timedelta(days=4200),
        grade_level="10",
        enrollment_status="active",
        email="noah.davis@school.edu",
        phone="555-0104",
        has_iep=False,
        has_504_plan=False
    ))
    
    class1 = create_class(store, ClassCreate(
        class_name="Algebra I",
        subject="Mathematics",
        period=1,
        room_number="101",
        teacher_name="Mr. Smith",
        grade_level="9",
        max_capacity=30,
        schedule_days="MWF"
    ))
    
    class2 = create_class(store, ClassCreate(
        class_name="English Literature",
        subject="English",
        period=2,
        room_number="202",
        teacher_name="Ms. Garcia",
        grade_level="9",
        max_capacity=28,
        schedule_days="TTh"
    ))
    
    class3 = create_class(store, ClassCreate(
        class_name="Biology",
        subject="Science",
        period=3,
        room_number="303",
        teacher_name="Dr. Wilson",
        grade_level="10",
        max_capacity=25,
        schedule_days="MWF"
    ))
    
    enroll_student(store, class1["id"], student1["id"])
    enroll_student(store, class1["id"], student2["id"])
    enroll_student(store, class2["id"], student1["id"])
    enroll_student(store, class2["id"], student2["id"])
    enroll_student(store, class3["id"], student3["id"])
    enroll_student(store, class3["id"], student4["id"])
    
    for i in range(5):
        record_date = today - timedelta(days=i)
        
        create_attendance_record(store, AttendanceRecordCreate(
            student_id=student1["id"],
            class_id=class1["id"],
            date=record_date,
            status="present"
        ))
        
        status = "present" if i != 2 else "absent"
        create_attendance_record(store, AttendanceRecordCreate(
            student_id=student2["id"],
            class_id=class1["id"],
            date=record_date,
            status=status,
            reason_code="illness" if status == "absent" else None
        ))
        
        create_attendance_record(store, AttendanceRecordCreate(
            student_id=student3["id"],
            class_id=class3["id"],
            date=record_date,
            status="present" if i % 2 == 0 else "late",
            arrival_time="08:15" if i % 2 != 0 else None
        ))
        
        create_attendance_record(store, AttendanceRecordCreate(
            student_id=student4["id"],
            class_id=class3["id"],
            date=record_date,
            status="present"
        ))