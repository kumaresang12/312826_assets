import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from collections import defaultdict

from src.schemas import (
    StudentCreateRequest, StudentUpdateRequest,
    CourseCreateRequest, CourseUpdateRequest,
    AttendanceCreateRequest, AttendanceUpdateRequest,
    BulkAttendanceRequest
)


def _create_audit_log(store: dict[str, Any], entity_type: str, entity_id: str, action: str, changes: Optional[dict] = None) -> None:
    log_id = str(uuid.uuid4())
    now = datetime.utcnow()
    store["audit_logs"][log_id] = {
        "id": log_id,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "action": action,
        "changes": changes,
        "performed_by": "system",
        "ip_address": None,
        "created_at": now
    }


def _calculate_student_attendance_percentage(store: dict[str, Any], student_id: str, course_id: Optional[str] = None) -> Optional[float]:
    records = [r for r in store["attendance"].values() if r["student_id"] == student_id]
    if course_id:
        records = [r for r in records if r["course_id"] == course_id]
    if not records:
        return None
    positive = sum(1 for r in records if r["status"] in ["present", "late", "excused"])
    return round((positive / len(records)) * 100, 2)


def _get_student_name(store: dict[str, Any], student_id: str) -> Optional[str]:
    student = store["students"].get(student_id)
    if student:
        return f"{student['first_name']} {student['last_name']}"
    return None


def _get_student_number(store: dict[str, Any], student_id: str) -> Optional[str]:
    student = store["students"].get(student_id)
    return student["student_number"] if student else None


def _get_course_info(store: dict[str, Any], course_id: str) -> tuple[Optional[str], Optional[str]]:
    course = store["courses"].get(course_id)
    if course:
        return course["course_code"], course["name"]
    return None, None


def _enrich_attendance_record(store: dict[str, Any], record: dict) -> dict:
    enriched = record.copy()
    enriched["student_name"] = _get_student_name(store, record["student_id"])
    enriched["student_number"] = _get_student_number(store, record["student_id"])
    code, name = _get_course_info(store, record["course_id"])
    enriched["course_code"] = code
    enriched["course_name"] = name
    return enriched


def _get_current_enrollment(store: dict[str, Any], course_id: str) -> int:
    return sum(1 for e in store["enrollments"].values() if e["course_id"] == course_id)


def _get_course_average_attendance(store: dict[str, Any], course_id: str) -> Optional[float]:
    enrollments = [e for e in store["enrollments"].values() if e["course_id"] == course_id]
    if not enrollments:
        return None
    percentages = []
    for e in enrollments:
        pct = _calculate_student_attendance_percentage(store, e["student_id"], course_id)
        if pct is not None:
            percentages.append(pct)
    if not percentages:
        return None
    return round(sum(percentages) / len(percentages), 2)


# Student Services
def create_student(store: dict[str, Any], data: StudentCreateRequest) -> dict:
    for s in store["students"].values():
        if s["student_number"] == data.student_number:
            return {"error": "Student number already exists"}
        if s["email"] == data.email:
            return {"error": "Email already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    if record.get("status") is None:
        record["status"] = "active"
    store["students"][record_id] = record
    _create_audit_log(store, "student", record_id, "create", {"new": data.model_dump()})
    result = record.copy()
    result["attendance_percentage"] = None
    return result


def get_students(store: dict[str, Any], search: str = None, status: str = None, program: str = None,
                 attendance_below: float = None, sort_by: str = "last_name", order: str = "asc",
                 page: int = 1, page_size: int = 20) -> dict:
    items = []
    for s in store["students"].values():
        student = s.copy()
        student["attendance_percentage"] = _calculate_student_attendance_percentage(store, s["id"])
        items.append(student)
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("first_name", "").lower() or
            search_lower in i.get("last_name", "").lower() or
            search_lower in i.get("student_number", "").lower() or
            search_lower in i.get("email", "").lower()
        )]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if program:
        items = [i for i in items if i.get("program") == program]
    
    if attendance_below is not None:
        items = [i for i in items if i.get("attendance_percentage") is not None and i["attendance_percentage"] < attendance_below]
    
    reverse = (order == "desc")
    if sort_by == "attendance_percentage":
        items.sort(key=lambda i: i.get("attendance_percentage") or 0, reverse=reverse)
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


def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    student = store["students"].get(student_id)
    if not student:
        return None
    result = student.copy()
    result["attendance_percentage"] = _calculate_student_attendance_percentage(store, student_id)
    return result


def update_student(store: dict[str, Any], student_id: str, data: StudentUpdateRequest) -> Optional[dict]:
    record = store["students"].get(student_id)
    if not record:
        return None
    
    old_values = record.copy()
    update_data = data.model_dump(exclude_unset=True)
    
    if "email" in update_data:
        for s in store["students"].values():
            if s["id"] != student_id and s["email"] == update_data["email"]:
                return {"error": "Email already exists"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    _create_audit_log(store, "student", student_id, "update", {"before": old_values, "after": record.copy()})
    
    result = record.copy()
    result["attendance_percentage"] = _calculate_student_attendance_percentage(store, student_id)
    return result


def delete_student(store: dict[str, Any], student_id: str) -> bool:
    if student_id not in store["students"]:
        return False
    
    enrollments_to_delete = [e["id"] for e in store["enrollments"].values() if e["student_id"] == student_id]
    for eid in enrollments_to_delete:
        del store["enrollments"][eid]
    
    attendance_to_delete = [a["id"] for a in store["attendance"].values() if a["student_id"] == student_id]
    for aid in attendance_to_delete:
        del store["attendance"][aid]
    
    del store["students"][student_id]
    _create_audit_log(store, "student", student_id, "delete")
    return True


def get_student_attendance_history(store: dict[str, Any], student_id: str, course_id: str = None,
                                   start_date: date = None, end_date: date = None,
                                   page: int = 1, page_size: int = 20) -> dict:
    if student_id not in store["students"]:
        return {"error": "Student not found"}
    
    items = [_enrich_attendance_record(store, r) for r in store["attendance"].values() if r["student_id"] == student_id]
    
    if course_id:
        items = [i for i in items if i["course_id"] == course_id]
    
    if start_date:
        items = [i for i in items if i["attendance_date"] >= start_date]
    
    if end_date:
        items = [i for i in items if i["attendance_date"] <= end_date]
    
    items.sort(key=lambda i: i.get("attendance_date") or date.min, reverse=True)
    
    total = len(items)
    start_idx = (page - 1) * page_size
    paginated = items[start_idx:start_idx + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


# Course Services
def create_course(store: dict[str, Any], data: CourseCreateRequest) -> dict:
    for c in store["courses"].values():
        if (c["course_code"] == data.course_code and 
            c["semester"] == data.semester and 
            c["academic_year"] == data.academic_year):
            return {"error": "Course with same code, semester and academic year already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["courses"][record_id] = record
    _create_audit_log(store, "course", record_id, "create", {"new": data.model_dump()})
    
    result = record.copy()
    result["current_enrollment"] = 0
    result["average_attendance"] = None
    return result


def get_courses(store: dict[str, Any], search: str = None, department: str = None, semester: str = None,
                academic_year: str = None, instructor_id: str = None, sort_by: str = "course_code",
                order: str = "asc", page: int = 1, page_size: int = 20) -> dict:
    items = []
    for c in store["courses"].values():
        course = c.copy()
        course["current_enrollment"] = _get_current_enrollment(store, c["id"])
        course["average_attendance"] = _get_course_average_attendance(store, c["id"])
        items.append(course)
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("course_code", "").lower() or
            search_lower in i.get("name", "").lower()
        )]
    
    if department:
        items = [i for i in items if i.get("department") == department]
    
    if semester:
        items = [i for i in items if i.get("semester") == semester]
    
    if academic_year:
        items = [i for i in items if i.get("academic_year") == academic_year]
    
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


def get_course(store: dict[str, Any], course_id: str) -> Optional[dict]:
    course = store["courses"].get(course_id)
    if not course:
        return None
    result = course.copy()
    result["current_enrollment"] = _get_current_enrollment(store, course_id)
    result["average_attendance"] = _get_course_average_attendance(store, course_id)
    return result


def update_course(store: dict[str, Any], course_id: str, data: CourseUpdateRequest) -> Optional[dict]:
    record = store["courses"].get(course_id)
    if not record:
        return None
    
    old_values = record.copy()
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    _create_audit_log(store, "course", course_id, "update", {"before": old_values, "after": record.copy()})
    
    result = record.copy()
    result["current_enrollment"] = _get_current_enrollment(store, course_id)
    result["average_attendance"] = _get_course_average_attendance(store, course_id)
    return result


def delete_course(store: dict[str, Any], course_id: str) -> bool:
    if course_id not in store["courses"]:
        return False
    
    enrollments_to_delete = [e["id"] for e in store["enrollments"].values() if e["course_id"] == course_id]
    for eid in enrollments_to_delete:
        del store["enrollments"][eid]
    
    attendance_to_delete = [a["id"] for a in store["attendance"].values() if a["course_id"] == course_id]
    for aid in attendance_to_delete:
        del store["attendance"][aid]
    
    del store["courses"][course_id]
    _create_audit_log(store, "course", course_id, "delete")
    return True


# Enrollment Services
def list_course_enrollments(store: dict[str, Any], course_id: str, page: int = 1, page_size: int = 50) -> dict:
    if course_id not in store["courses"]:
        return {"error": "Course not found"}
    
    course = store["courses"][course_id]
    items = []
    for e in store["enrollments"].values():
        if e["course_id"] == course_id:
            enriched = e.copy()
            enriched["student_name"] = _get_student_name(store, e["student_id"])
            enriched["student_number"] = _get_student_number(store, e["student_id"])
            enriched["course_code"] = course["course_code"]
            enriched["course_name"] = course["name"]
            enriched["attendance_percentage"] = _calculate_student_attendance_percentage(store, e["student_id"], course_id)
            items.append(enriched)
    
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


def enroll_student(store: dict[str, Any], course_id: str, student_id: str) -> dict:
    if course_id not in store["courses"]:
        return {"error": "Course not found"}
    if student_id not in store["students"]:
        return {"error": "Student not found"}
    
    for e in store["enrollments"].values():
        if e["course_id"] == course_id and e["student_id"] == student_id:
            return {"error": "Student is already enrolled in this course"}
    
    course = store["courses"][course_id]
    if course.get("max_enrollment"):
        current = _get_current_enrollment(store, course_id)
        if current >= course["max_enrollment"]:
            return {"error": "Course has reached maximum enrollment"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    today = date.today()
    record = {
        "id": record_id,
        "student_id": student_id,
        "course_id": course_id,
        "enrollment_date": today,
        "created_at": now
    }
    store["enrollments"][record_id] = record
    _create_audit_log(store, "enrollment", record_id, "create", {"student_id": student_id, "course_id": course_id})
    
    student = store["students"][student_id]
    enriched = record.copy()
    enriched["student_name"] = f"{student['first_name']} {student['last_name']}"
    enriched["student_number"] = student["student_number"]
    enriched["course_code"] = course["course_code"]
    enriched["course_name"] = course["name"]
    enriched["attendance_percentage"] = None
    return enriched


def unenroll_student(store: dict[str, Any], enrollment_id: str) -> bool:
    if enrollment_id not in store["enrollments"]:
        return False
    del store["enrollments"][enrollment_id]
    _create_audit_log(store, "enrollment", enrollment_id, "delete")
    return True


# Attendance Services
def record_attendance(store: dict[str, Any], data: AttendanceCreateRequest) -> dict:
    if data.student_id not in store["students"]:
        return {"error": "Student not found"}
    if data.course_id not in store["courses"]:
        return {"error": "Course not found"}
    
    enrolled = any(e["student_id"] == data.student_id and e["course_id"] == data.course_id 
                   for e in store["enrollments"].values())
    if not enrolled:
        return {"error": "Student is not enrolled in this course"}
    
    for a in store["attendance"].values():
        if (a["student_id"] == data.student_id and 
            a["course_id"] == data.course_id and 
            a["attendance_date"] == data.attendance_date):
            return {"error": "Attendance record already exists for this student, course, and date"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "recorded_by": "system",
        "last_modified_by": None,
        "modification_reason": None,
        "created_at": now,
        "updated_at": now
    }
    store["attendance"][record_id] = record
    _create_audit_log(store, "attendance", record_id, "create", {"new": data.model_dump()})
    
    return _enrich_attendance_record(store, record)


def record_bulk_attendance(store: dict[str, Any], data: BulkAttendanceRequest) -> dict:
    if data.course_id not in store["courses"]:
        return {
            "success_count": 0,
            "failed_count": len(data.records),
            "records": [],
            "errors": [{"student_id": r.student_id, "error": "Course not found"} for r in data.records]
        }
    
    enrolled_students = {e["student_id"] for e in store["enrollments"].values() if e["course_id"] == data.course_id}
    
    success_records = []
    errors = []
    
    for record in data.records:
        if record.student_id not in store["students"]:
            errors.append({"student_id": record.student_id, "error": "Student not found"})
            continue
        
        if record.student_id not in enrolled_students:
            errors.append({"student_id": record.student_id, "error": "Student is not enrolled in this course"})
            continue
        
        duplicate = any(
            a["student_id"] == record.student_id and 
            a["course_id"] == data.course_id and 
            a["attendance_date"] == data.attendance_date
            for a in store["attendance"].values()
        )
        if duplicate:
            errors.append({"student_id": record.student_id, "error": "Attendance record already exists"})
            continue
        
        record_id = str(uuid.uuid4())
        now = datetime.utcnow()
        att_record = {
            "id": record_id,
            "student_id": record.student_id,
            "course_id": data.course_id,
            "attendance_date": data.attendance_date,
            "status": record.status,
            "notes": record.notes,
            "minutes_late": record.minutes_late,
            "recorded_by": "system",
            "last_modified_by": None,
            "modification_reason": None,
            "created_at": now,
            "updated_at": now
        }
        store["attendance"][record_id] = att_record
        _create_audit_log(store, "attendance", record_id, "create")
        success_records.append(_enrich_attendance_record(store, att_record))
    
    return {
        "success_count": len(success_records),
        "failed_count": len(errors),
        "records": success_records,
        "errors": errors
    }


def list_attendance_records(store: dict[str, Any], course_id: str = None, student_id: str = None,
                            status: str = None, attendance_date: date = None, start_date: date = None,
                            end_date: date = None, sort_by: str = "attendance_date", order: str = "desc",
                            page: int = 1, page_size: int = 20) -> dict:
    items = [_enrich_attendance_record(store, r) for r in store["attendance"].values()]
    
    if course_id:
        items = [i for i in items if i["course_id"] == course_id]
    
    if student_id:
        items = [i for i in items if i["student_id"] == student_id]
    
    if status:
        items = [i for i in items if i["status"] == status]
    
    if attendance_date:
        items = [i for i in items if i["attendance_date"] == attendance_date]
    
    if start_date:
        items = [i for i in items if i["attendance_date"] >= start_date]
    
    if end_date:
        items = [i for i in items if i["attendance_date"] <= end_date]
    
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


def get_attendance(store: dict[str, Any], attendance_id: str) -> Optional[dict]:
    record = store["attendance"].get(attendance_id)
    if not record:
        return None
    return _enrich_attendance_record(store, record)


def update_attendance(store: dict[str, Any], attendance_id: str, data: AttendanceUpdateRequest) -> Optional[dict]:
    record = store["attendance"].get(attendance_id)
    if not record:
        return None
    
    old_values = record.copy()
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        if field != "modification_reason":
            record[field] = value
    
    record["modification_reason"] = data.modification_reason
    record["last_modified_by"] = "system"
    record["updated_at"] = datetime.utcnow()
    
    _create_audit_log(store, "attendance", attendance_id, "update", {
        "before": old_values,
        "after": record.copy(),
        "reason": data.modification_reason
    })
    
    return _enrich_attendance_record(store, record)


def delete_attendance(store: dict[str, Any], attendance_id: str) -> bool:
    if attendance_id not in store["attendance"]:
        return False
    del store["attendance"][attendance_id]
    _create_audit_log(store, "attendance", attendance_id, "delete")
    return True


# Dashboard Services
def get_dashboard_overview(store: dict[str, Any]) -> dict:
    students = list(store["students"].values())
    total_students = len(students)
    active_students = sum(1 for s in students if s.get("status") == "active")
    total_courses = len(store["courses"])
    
    all_attendance = list(store["attendance"].values())
    if all_attendance:
        positive = sum(1 for a in all_attendance if a["status"] in ["present", "late", "excused"])
        overall_rate = round((positive / len(all_attendance)) * 100, 2)
    else:
        overall_rate = 0.0
    
    at_risk_count = 0
    for s in students:
        pct = _calculate_student_attendance_percentage(store, s["id"])
        if pct is not None and pct < 75:
            at_risk_count += 1
    
    today = date.today()
    todays_records = [a for a in all_attendance if a["attendance_date"] == today]
    todays_present = sum(1 for a in todays_records if a["status"] == "present")
    todays_absent = sum(1 for a in todays_records if a["status"] == "absent")
    
    by_status = {"present": 0, "absent": 0, "late": 0, "excused": 0, "sick": 0}
    for a in all_attendance:
        st = a.get("status")
        if st in by_status:
            by_status[st] += 1
    
    return {
        "total_students": total_students,
        "active_students": active_students,
        "total_courses": total_courses,
        "overall_attendance_rate": overall_rate,
        "at_risk_student_count": at_risk_count,
        "todays_attendance_count": len(todays_records),
        "todays_present_count": todays_present,
        "todays_absent_count": todays_absent,
        "attendance_by_status": by_status,
        "last_updated": datetime.utcnow()
    }


def get_at_risk_students(store: dict[str, Any], threshold: float = 75, course_id: str = None,
                         page: int = 1, page_size: int = 20) -> dict:
    items = []
    
    for s in store["students"].values():
        if s.get("status") != "active":
            continue
        
        if course_id:
            enrolled = any(e["student_id"] == s["id"] and e["course_id"] == course_id 
                          for e in store["enrollments"].values())
            if not enrolled:
                continue
            pct = _calculate_student_attendance_percentage(store, s["id"], course_id)
        else:
            pct = _calculate_student_attendance_percentage(store, s["id"])
        
        if pct is None:
            continue
        
        if pct < threshold:
            records = [r for r in store["attendance"].values() if r["student_id"] == s["id"]]
            if course_id:
                records = [r for r in records if r["course_id"] == course_id]
            
            total_absences = sum(1 for r in records if r["status"] == "absent")
            
            records.sort(key=lambda r: r["attendance_date"], reverse=True)
            consecutive = 0
            for r in records:
                if r["status"] == "absent":
                    consecutive += 1
                else:
                    break
            
            if pct >= 70:
                risk_level = "low"
            elif pct >= 60:
                risk_level = "medium"
            elif pct >= 50:
                risk_level = "high"
            else:
                risk_level = "critical"
            
            items.append({
                "id": s["id"],
                "student_number": s["student_number"],
                "first_name": s["first_name"],
                "last_name": s["last_name"],
                "email": s["email"],
                "program": s.get("program"),
                "attendance_percentage": pct,
                "total_absences": total_absences,
                "consecutive_absences": consecutive,
                "risk_level": risk_level
            })
    
    items.sort(key=lambda x: x["attendance_percentage"])
    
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


def get_attendance_trends(store: dict[str, Any], course_id: str = None, period: str = "weekly",
                          start_date: date = None, end_date: date = None) -> dict:
    records = list(store["attendance"].values())
    
    if course_id:
        records = [r for r in records if r["course_id"] == course_id]
    
    if not start_date:
        start_date = date.today() - timedelta(days=30)
    if not end_date:
        end_date = date.today()
    
    records = [r for r in records if start_date <= r["attendance_date"] <= end_date]
    
    def get_period_key(d: date) -> date:
        if period == "daily":
            return d
        elif period == "weekly":
            return d - timedelta(days=d.weekday())
        else:
            return d.replace(day=1)
    
    grouped = defaultdict(list)
    for r in records:
        key = get_period_key(r["attendance_date"])
        grouped[key].append(r)
    
    data_points = []
    for period_date in sorted(grouped.keys()):
        period_records = grouped[period_date]
        total = len(period_records)
        present = sum(1 for r in period_records if r["status"] in ["present", "late", "excused"])
        absent = sum(1 for r in period_records if r["status"] == "absent")
        rate = round((present / total) * 100, 2) if total > 0 else 0
        
        data_points.append({
            "date": period_date,
            "attendance_rate": rate,
            "present_count": present,
            "absent_count": absent,
            "total_count": total
        })
    
    return {
        "period": period,
        "data_points": data_points
    }


def get_course_performance(store: dict[str, Any], department: str = None, semester: str = None) -> dict:
    items = []
    
    for c in store["courses"].values():
        if department and c.get("department") != department:
            continue
        if semester and c.get("semester") != semester:
            continue
        
        enrolled_count = _get_current_enrollment(store, c["id"])
        avg_attendance = _get_course_average_attendance(store, c["id"])
        
        at_risk = 0
        enrollments = [e for e in store["enrollments"].values() if e["course_id"] == c["id"]]
        for e in enrollments:
            pct = _calculate_student_attendance_percentage(store, e["student_id"], c["id"])
            if pct is not None and pct < 75:
                at_risk += 1
        
        items.append({
            "course_id": c["id"],
            "course_code": c["course_code"],
            "course_name": c["name"],
            "department": c["department"],
            "instructor_name": c.get("instructor_name"),
            "enrolled_students": enrolled_count,
            "attendance_rate": avg_attendance or 0.0,
            "at_risk_count": at_risk
        })
    
    return {"items": items}


# Report Services
def generate_attendance_report(store: dict[str, Any], course_id: str = None, student_id: str = None,
                                start_date: date = None, end_date: date = None, format: str = "json") -> dict:
    records = list(store["attendance"].values())
    
    if course_id:
        records = [r for r in records if r["course_id"] == course_id]
    
    if student_id:
        records = [r for r in records if r["student_id"] == student_id]
    
    records = [r for r in records if start_date <= r["attendance_date"] <= end_date]
    
    enriched_records = [_enrich_attendance_record(store, r) for r in records]
    
    total = len(enriched_records)
    by_status = {"present": 0, "absent": 0, "late": 0, "excused": 0, "sick": 0}
    for r in enriched_records:
        st = r.get("status")
        if st in by_status:
            by_status[st] += 1
    
    positive = by_status["present"] + by_status["late"] + by_status["excused"]
    overall_rate = round((positive / total) * 100, 2) if total > 0 else 0.0
    
    return {
        "report_period": {
            "start_date": start_date,
            "end_date": end_date
        },
        "summary": {
            "total_records": total,
            "overall_attendance_rate": overall_rate,
            "by_status": by_status
        },
        "records": enriched_records
    }


# Audit Log Services
def list_audit_logs(store: dict[str, Any], entity_type: str = None, entity_id: str = None,
                    action: str = None, start_date: str = None, end_date: str = None,
                    page: int = 1, page_size: int = 20) -> dict:
    items = list(store["audit_logs"].values())
    
    if entity_type:
        items = [i for i in items if i["entity_type"] == entity_type]
    
    if entity_id:
        items = [i for i in items if i["entity_id"] == entity_id]
    
    if action:
        items = [i for i in items if i["action"] == action]
    
    if start_date:
        try:
            start_dt = datetime.fromisoformat(start_date.replace("Z", "+00:00"))
            items = [i for i in items if i["created_at"] >= start_dt]
        except ValueError:
            pass
    
    if end_date:
        try:
            end_dt = datetime.fromisoformat(end_date.replace("Z", "+00:00"))
            items = [i for i in items if i["created_at"] <= end_dt]
        except ValueError:
            pass
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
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


def seed_data() -> None:
    from src.database import get_store
    store = get_store()
    
    if store["students"]:
        return
    
    # Create students
    students_data = [
        StudentCreateRequest(
            student_number="STU-001",
            first_name="Emma",
            last_name="Johnson",
            email="emma.johnson@university.edu",
            phone="555-0101",
            date_of_birth=date(2002, 3, 15),
            address="123 Oak Street",
            city="Springfield",
            state="IL",
            zip_code="62701",
            program="Computer Science",
            major="Software Engineering",
            enrollment_date=date(2022, 9, 1),
            expected_graduation=date(2026, 5, 15),
            status="active",
            emergency_contact_name="Robert Johnson",
            emergency_contact_phone="555-0102",
            emergency_contact_relationship="Father"
        ),
        StudentCreateRequest(
            student_number="STU-002",
            first_name="Michael",
            last_name="Williams",
            email="michael.williams@university.edu",
            phone="555-0201",
            date_of_birth=date(2001, 7, 22),
            address="456 Elm Avenue",
            city="Springfield",
            state="IL",
            zip_code="62702",
            program="Computer Science",
            major="Data Science",
            enrollment_date=date(2021, 9, 1),
            expected_graduation=date(2025, 5, 15),
            status="active",
            emergency_contact_name="Sarah Williams",
            emergency_contact_phone="555-0202",
            emergency_contact_relationship="Mother"
        ),
        StudentCreateRequest(
            student_number="STU-003",
            first_name="Sofia",
            last_name="Martinez",
            email="sofia.martinez@university.edu",
            phone="555-0301",
            date_of_birth=date(2003, 1, 8),
            address="789 Pine Road",
            city="Springfield",
            state="IL",
            zip_code="62703",
            program="Business Administration",
            major="Marketing",
            enrollment_date=date(2023, 9, 1),
            expected_graduation=date(2027, 5, 15),
            status="active",
            emergency_contact_name="Maria Martinez",
            emergency_contact_phone="555-0302",
            emergency_contact_relationship="Mother"
        ),
        StudentCreateRequest(
            student_number="STU-004",
            first_name="James",
            last_name="Brown",
            email="james.brown@university.edu",
            phone="555-0401",
            date_of_birth=date(2002, 11, 30),
            address="321 Maple Lane",
            city="Springfield",
            state="IL",
            zip_code="62704",
            program="Engineering",
            major="Mechanical Engineering",
            enrollment_date=date(2022, 9, 1),
            expected_graduation=date(2026, 5, 15),
            status="active"
        ),
        StudentCreateRequest(
            student_number="STU-005",
            first_name="Olivia",
            last_name="Davis",
            email="olivia.davis@university.edu",
            phone="555-0501",
            date_of_birth=date(2001, 5, 12),
            address="654 Cedar Boulevard",
            city="Springfield",
            state="IL",
            zip_code="62705",
            program="Computer Science",
            major="Cybersecurity",
            enrollment_date=date(2021, 9, 1),
            expected_graduation=date(2025, 5, 15),
            status="active"
        )
    ]
    
    created_students = []
    for s in students_data:
        result = create_student(store, s)
        if "id" in result:
            created_students.append(result)
    
    # Create courses
    courses_data = [
        CourseCreateRequest(
            course_code="CS101",
            name="Introduction to Programming",
            description="Fundamentals of programming using Python",
            department="Computer Science",
            credits=3,
            semester="fall",
            academic_year="2024-2025",
            instructor_name="Dr. Alan Turing",
            schedule="MWF 10:00-11:00",
            location="Science Building 201",
            max_enrollment=30
        ),
        CourseCreateRequest(
            course_code="CS201",
            name="Data Structures and Algorithms",
            description="Advanced programming concepts and algorithm design",
            department="Computer Science",
            credits=4,
            semester="fall",
            academic_year="2024-2025",
            instructor_name="Dr. Grace Hopper",
            schedule="TTh 13:00-14:30",
            location="Science Building 305",
            max_enrollment=25
        ),
        CourseCreateRequest(
            course_code="BUS101",
            name="Introduction to Business",
            description="Overview of business concepts and practices",
            department="Business Administration",
            credits=3,
            semester="fall",
            academic_year="2024-2025",
            instructor_name="Prof. Warren Buffett",
            schedule="MWF 14:00-15:00",
            location="Business Hall 102",
            max_enrollment=40
        ),
        CourseCreateRequest(
            course_code="ENG201",
            name="Thermodynamics",
            description="Principles of energy and heat transfer",
            department="Engineering",
            credits=4,
            semester="fall",
            academic_year="2024-2025",
            instructor_name="Dr. Nikola Tesla",
            schedule="TTh 09:00-10:30",
            location="Engineering Building 401",
            max_enrollment=35
        )
    ]
    
    created_courses = []
    for c in courses_data:
        result = create_course(store, c)
        if "id" in result:
            created_courses.append(result)
    
    # Enroll students in courses
    if len(created_students) >= 5 and len(created_courses) >= 4:
        enroll_student(store, created_courses[0]["id"], created_students[0]["id"])
        enroll_student(store, created_courses[0]["id"], created_students[1]["id"])
        enroll_student(store, created_courses[0]["id"], created_students[4]["id"])
        
        enroll_student(store, created_courses[1]["id"], created_students[1]["id"])
        enroll_student(store, created_courses[1]["id"], created_students[4]["id"])
        
        enroll_student(store, created_courses[2]["id"], created_students[2]["id"])
        
        enroll_student(store, created_courses[3]["id"], created_students[3]["id"])
        
        # Create attendance records
        today = date.today()
        attendance_dates = [today - timedelta(days=i) for i in range(10)]
        
        statuses = ["present", "present", "present", "present", "late", "present", "absent", "present", "excused", "present"]
        
        for i, att_date in enumerate(attendance_dates):
            record_attendance(store, AttendanceCreateRequest(
                student_id=created_students[0]["id"],
                course_id=created_courses[0]["id"],
                attendance_date=att_date,
                status=statuses[i % len(statuses)]
            ))
        
        statuses2 = ["present", "present", "late", "present", "present", "present", "present", "sick", "present", "present"]
        for i, att_date in enumerate(attendance_dates):
            record_attendance(store, AttendanceCreateRequest(
                student_id=created_students[1]["id"],
                course_id=created_courses[0]["id"],
                attendance_date=att_date,
                status=statuses2[i % len(statuses2)]
            ))
        
        statuses3 = ["absent", "absent", "present", "absent", "late", "absent", "present", "absent", "absent", "present"]
        for i, att_date in enumerate(attendance_dates):
            record_attendance(store, AttendanceCreateRequest(
                student_id=created_students[4]["id"],
                course_id=created_courses[0]["id"],
                attendance_date=att_date,
                status=statuses3[i % len(statuses3)]
            ))
        
        for i, att_date in enumerate(attendance_dates[:5]):
            record_attendance(store, AttendanceCreateRequest(
                student_id=created_students[2]["id"],
                course_id=created_courses[2]["id"],
                attendance_date=att_date,
                status="present" if i % 2 == 0 else "late"
            ))
        
        for i, att_date in enumerate(attendance_dates[:5]):
            record_attendance(store, AttendanceCreateRequest(
                student_id=created_students[3]["id"],
                course_id=created_courses[3]["id"],
                attendance_date=att_date,
                status="present"
            ))