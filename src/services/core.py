import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    StudentCreate, StudentUpdate,
    CourseCreate, CourseUpdate,
    AttendanceCreate, AttendanceUpdate, BulkAttendanceCreate,
    LeaveRequestCreate, LeaveRequestUpdate
)


# Helper functions
def _next_student_number(store: dict[str, Any]) -> str:
    count = len(store["students"])
    return f"STU-{count + 1:06d}"


def _next_leave_request_number(store: dict[str, Any]) -> str:
    count = len(store["leave_requests"])
    return f"LR-{count + 1:06d}"


def _compute_attendance_rate(store: dict[str, Any], student_id: str) -> Optional[float]:
    records = [r for r in store["attendance_records"].values() if r["student_id"] == student_id]
    if not records:
        return None
    present_late = sum(1 for r in records if r["status"] in ["present", "late"])
    return round((present_late / len(records)) * 100, 2)


def _compute_enrolled_count(store: dict[str, Any], course_id: str) -> int:
    student_ids = set()
    for r in store["attendance_records"].values():
        if r["course_id"] == course_id:
            student_ids.add(r["student_id"])
    return len(student_ids)


def _get_student_details(store: dict[str, Any], student_id: str) -> dict:
    student = store["students"].get(student_id)
    if student:
        return {
            "student_name": f"{student['first_name']} {student['last_name']}",
            "student_number": student["student_number"]
        }
    return {"student_name": None, "student_number": None}


def _get_course_details(store: dict[str, Any], course_id: str) -> dict:
    course = store["courses"].get(course_id)
    if course:
        return {
            "course_name": course["name"],
            "course_code": course["course_code"]
        }
    return {"course_name": None, "course_code": None}


def _compute_duration_days(start_date: date, end_date: date) -> int:
    return (end_date - start_date).days + 1


# Student Functions
def create_student(store: dict[str, Any], data: StudentCreate) -> dict:
    # Validate email uniqueness
    for student in store["students"].values():
        if student["email"].lower() == data.email.lower():
            return {"error": "Email already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    enrollment = data.enrollment_date if data.enrollment_date else date.today()
    
    record = {
        "id": record_id,
        "student_number": _next_student_number(store),
        "first_name": data.first_name,
        "last_name": data.last_name,
        "email": data.email,
        "phone": data.phone,
        "date_of_birth": data.date_of_birth,
        "program": data.program,
        "enrollment_date": enrollment,
        "address": data.address,
        "emergency_contact_name": data.emergency_contact_name,
        "emergency_contact_phone": data.emergency_contact_phone,
        "status": data.status or "active",
        "created_at": now,
        "updated_at": now
    }
    store["students"][record_id] = record
    result = dict(record)
    result["attendance_rate"] = _compute_attendance_rate(store, record_id)
    return result


def get_students(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    program: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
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
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if program:
        items = [i for i in items if i.get("program", "").lower() == program.lower()]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    result_items = []
    for item in paginated:
        result = dict(item)
        result["attendance_rate"] = _compute_attendance_rate(store, item["id"])
        result_items.append(result)
    
    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    record = store["students"].get(student_id)
    if not record:
        return None
    result = dict(record)
    result["attendance_rate"] = _compute_attendance_rate(store, student_id)
    return result


def update_student(store: dict[str, Any], student_id: str, data: StudentUpdate) -> Optional[dict]:
    record = store["students"].get(student_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate email uniqueness if changed
    if "email" in update_data and update_data["email"]:
        for sid, student in store["students"].items():
            if sid != student_id and student["email"].lower() == update_data["email"].lower():
                return {"error": "Email already exists"}
    
    for field, value in update_data.items():
        if value is not None:
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    result = dict(record)
    result["attendance_rate"] = _compute_attendance_rate(store, student_id)
    return result


def delete_student(store: dict[str, Any], student_id: str) -> bool:
    if student_id not in store["students"]:
        return False
    
    # Cascade delete attendance records
    to_delete = [aid for aid, a in store["attendance_records"].items() if a["student_id"] == student_id]
    for aid in to_delete:
        del store["attendance_records"][aid]
    
    # Cascade delete leave requests
    to_delete = [lid for lid, l in store["leave_requests"].items() if l["student_id"] == student_id]
    for lid in to_delete:
        del store["leave_requests"][lid]
    
    del store["students"][student_id]
    return True


# Course Functions
def create_course(store: dict[str, Any], data: CourseCreate) -> dict:
    # Validate course_code uniqueness
    for course in store["courses"].values():
        if course["course_code"].lower() == data.course_code.lower():
            return {"error": "Course code already exists"}
    
    # Validate dates
    if data.end_date < data.start_date:
        return {"error": "End date must be on or after start date"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "name": data.name,
        "course_code": data.course_code,
        "description": data.description,
        "instructor_name": data.instructor_name,
        "start_date": data.start_date,
        "end_date": data.end_date,
        "schedule": data.schedule,
        "room": data.room,
        "capacity": data.capacity,
        "status": data.status or "active",
        "created_at": now,
        "updated_at": now
    }
    store["courses"][record_id] = record
    result = dict(record)
    result["enrolled_count"] = _compute_enrolled_count(store, record_id)
    return result


def get_courses(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    instructor_id: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["courses"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in i.get("name", "").lower() or
                 search_lower in i.get("course_code", "").lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    result_items = []
    for item in paginated:
        result = dict(item)
        result["enrolled_count"] = _compute_enrolled_count(store, item["id"])
        result_items.append(result)
    
    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def get_course(store: dict[str, Any], course_id: str) -> Optional[dict]:
    record = store["courses"].get(course_id)
    if not record:
        return None
    result = dict(record)
    result["enrolled_count"] = _compute_enrolled_count(store, course_id)
    return result


def update_course(store: dict[str, Any], course_id: str, data: CourseUpdate) -> Optional[dict]:
    record = store["courses"].get(course_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate dates if changed
    start = update_data.get("start_date", record["start_date"])
    end = update_data.get("end_date", record["end_date"])
    if end < start:
        return {"error": "End date must be on or after start date"}
    
    for field, value in update_data.items():
        if value is not None:
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    result = dict(record)
    result["enrolled_count"] = _compute_enrolled_count(store, course_id)
    return result


def delete_course(store: dict[str, Any], course_id: str) -> bool:
    if course_id not in store["courses"]:
        return False
    
    # Cascade delete attendance records
    to_delete = [aid for aid, a in store["attendance_records"].items() if a["course_id"] == course_id]
    for aid in to_delete:
        del store["attendance_records"][aid]
    
    del store["courses"][course_id]
    return True


# Attendance Functions
def create_attendance_record(store: dict[str, Any], data: AttendanceCreate) -> dict:
    # Validate student exists
    if data.student_id not in store["students"]:
        return {"error": "Student not found"}
    
    # Validate course exists
    if data.course_id not in store["courses"]:
        return {"error": "Course not found"}
    
    recorded_at = data.recorded_at if data.recorded_at else datetime.utcnow()
    record_date = recorded_at.date()
    
    # Check for duplicate attendance
    for att in store["attendance_records"].values():
        if (att["student_id"] == data.student_id and 
            att["course_id"] == data.course_id and
            att["recorded_at"].date() == record_date):
            return {"error": "Attendance already recorded for this student, course, and date"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "student_id": data.student_id,
        "course_id": data.course_id,
        "status": data.status,
        "method": data.method,
        "notes": data.notes,
        "recorded_at": recorded_at,
        "created_at": now,
        "updated_at": now
    }
    store["attendance_records"][record_id] = record
    
    result = dict(record)
    result.update(_get_student_details(store, data.student_id))
    result.update(_get_course_details(store, data.course_id))
    return result


def create_bulk_attendance(store: dict[str, Any], data: BulkAttendanceCreate) -> dict:
    # Validate course exists
    if data.course_id not in store["courses"]:
        return {"error": "Course not found"}
    
    # Validate all students exist
    for record in data.records:
        if record.student_id not in store["students"]:
            return {"error": f"Student {record.student_id} not found"}
    
    created_records = []
    now = datetime.utcnow()
    record_date = now.date()
    
    for rec in data.records:
        # Check for duplicate
        duplicate = False
        for att in store["attendance_records"].values():
            if (att["student_id"] == rec.student_id and 
                att["course_id"] == data.course_id and
                att["recorded_at"].date() == record_date):
                duplicate = True
                break
        
        if duplicate:
            continue
        
        record_id = str(uuid.uuid4())
        record = {
            "id": record_id,
            "student_id": rec.student_id,
            "course_id": data.course_id,
            "status": rec.status,
            "method": data.method or "manual",
            "notes": rec.notes,
            "recorded_at": now,
            "created_at": now,
            "updated_at": now
        }
        store["attendance_records"][record_id] = record
        
        result = dict(record)
        result.update(_get_student_details(store, rec.student_id))
        result.update(_get_course_details(store, data.course_id))
        created_records.append(result)
    
    return {
        "created_count": len(created_records),
        "records": created_records
    }


def get_attendance_records(
    store: dict[str, Any],
    student_id: str = None,
    course_id: str = None,
    status: str = None,
    method: str = None,
    date_from: date = None,
    date_to: date = None,
    sort_by: str = "recorded_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["attendance_records"].values())
    
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    
    if course_id:
        items = [i for i in items if i.get("course_id") == course_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if method:
        items = [i for i in items if i.get("method") == method]
    
    if date_from:
        items = [i for i in items if i.get("recorded_at") and i["recorded_at"].date() >= date_from]
    
    if date_to:
        items = [i for i in items if i.get("recorded_at") and i["recorded_at"].date() <= date_to]
    
    # Custom sorting for student_name and course_name
    if sort_by == "student_name":
        items.sort(
            key=lambda i: _get_student_details(store, i["student_id"]).get("student_name") or "",
            reverse=(order == "desc")
        )
    elif sort_by == "course_name":
        items.sort(
            key=lambda i: _get_course_details(store, i["course_id"]).get("course_name") or "",
            reverse=(order == "desc")
        )
    else:
        reverse = (order == "desc")
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    result_items = []
    for item in paginated:
        result = dict(item)
        result.update(_get_student_details(store, item["student_id"]))
        result.update(_get_course_details(store, item["course_id"]))
        result_items.append(result)
    
    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def get_attendance_record(store: dict[str, Any], attendance_id: str) -> Optional[dict]:
    record = store["attendance_records"].get(attendance_id)
    if not record:
        return None
    result = dict(record)
    result.update(_get_student_details(store, record["student_id"]))
    result.update(_get_course_details(store, record["course_id"]))
    return result


def update_attendance_record(store: dict[str, Any], attendance_id: str, data: AttendanceUpdate) -> Optional[dict]:
    record = store["attendance_records"].get(attendance_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        if value is not None:
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    result = dict(record)
    result.update(_get_student_details(store, record["student_id"]))
    result.update(_get_course_details(store, record["course_id"]))
    return result


def delete_attendance_record(store: dict[str, Any], attendance_id: str) -> bool:
    if attendance_id not in store["attendance_records"]:
        return False
    del store["attendance_records"][attendance_id]
    return True


# Leave Request Functions
def create_leave_request(store: dict[str, Any], data: LeaveRequestCreate) -> dict:
    # Validate student exists
    if data.student_id not in store["students"]:
        return {"error": "Student not found"}
    
    # Validate dates
    if data.end_date < data.start_date:
        return {"error": "End date must be on or after start date"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "request_number": _next_leave_request_number(store),
        "student_id": data.student_id,
        "leave_type": data.leave_type,
        "start_date": data.start_date,
        "end_date": data.end_date,
        "reason": data.reason,
        "supporting_document_url": data.supporting_document_url,
        "status": "pending",
        "reviewer_notes": None,
        "reviewed_at": None,
        "created_at": now,
        "updated_at": now
    }
    store["leave_requests"][record_id] = record
    
    result = dict(record)
    result.update(_get_student_details(store, data.student_id))
    result["duration_days"] = _compute_duration_days(data.start_date, data.end_date)
    return result


def get_leave_requests(
    store: dict[str, Any],
    student_id: str = None,
    status: str = None,
    leave_type: str = None,
    date_from: date = None,
    date_to: date = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["leave_requests"].values())
    
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if leave_type:
        items = [i for i in items if i.get("leave_type") == leave_type]
    
    if date_from:
        items = [i for i in items if i.get("start_date") and i["start_date"] >= date_from]
    
    if date_to:
        items = [i for i in items if i.get("end_date") and i["end_date"] <= date_to]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    result_items = []
    for item in paginated:
        result = dict(item)
        result.update(_get_student_details(store, item["student_id"]))
        result["duration_days"] = _compute_duration_days(item["start_date"], item["end_date"])
        result_items.append(result)
    
    return {
        "items": result_items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def get_leave_request(store: dict[str, Any], leave_request_id: str) -> Optional[dict]:
    record = store["leave_requests"].get(leave_request_id)
    if not record:
        return None
    result = dict(record)
    result.update(_get_student_details(store, record["student_id"]))
    result["duration_days"] = _compute_duration_days(record["start_date"], record["end_date"])
    return result


def update_leave_request(store: dict[str, Any], leave_request_id: str, data: LeaveRequestUpdate) -> Optional[dict]:
    record = store["leave_requests"].get(leave_request_id)
    if not record:
        return None
    
    if record["status"] != "pending":
        return {"error": "Can only update pending leave requests"}
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate dates if changed
    start = update_data.get("start_date", record["start_date"])
    end = update_data.get("end_date", record["end_date"])
    if end < start:
        return {"error": "End date must be on or after start date"}
    
    for field, value in update_data.items():
        if value is not None:
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    result = dict(record)
    result.update(_get_student_details(store, record["student_id"]))
    result["duration_days"] = _compute_duration_days(record["start_date"], record["end_date"])
    return result


def delete_leave_request(store: dict[str, Any], leave_request_id: str) -> Optional[bool]:
    record = store["leave_requests"].get(leave_request_id)
    if not record:
        return None
    
    if record["status"] != "pending":
        return False
    
    del store["leave_requests"][leave_request_id]
    return True


def approve_leave_request(store: dict[str, Any], leave_request_id: str, reviewer_notes: str = None) -> Optional[dict]:
    record = store["leave_requests"].get(leave_request_id)
    if not record:
        return None
    
    if record["status"] != "pending":
        return {"error": "Can only approve pending leave requests"}
    
    record["status"] = "approved"
    record["reviewer_notes"] = reviewer_notes
    record["reviewed_at"] = datetime.utcnow()
    record["updated_at"] = datetime.utcnow()
    
    result = dict(record)
    result.update(_get_student_details(store, record["student_id"]))
    result["duration_days"] = _compute_duration_days(record["start_date"], record["end_date"])
    return result


def reject_leave_request(store: dict[str, Any], leave_request_id: str, rejection_reason: str) -> Optional[dict]:
    record = store["leave_requests"].get(leave_request_id)
    if not record:
        return None
    
    if record["status"] != "pending":
        return {"error": "Can only reject pending leave requests"}
    
    record["status"] = "rejected"
    record["reviewer_notes"] = rejection_reason
    record["reviewed_at"] = datetime.utcnow()
    record["updated_at"] = datetime.utcnow()
    
    result = dict(record)
    result.update(_get_student_details(store, record["student_id"]))
    result["duration_days"] = _compute_duration_days(record["start_date"], record["end_date"])
    return result


# Dashboard Functions
def get_dashboard_stats(
    store: dict[str, Any],
    date_from: date = None,
    date_to: date = None,
    course_id: str = None
) -> dict:
    students = list(store["students"].values())
    courses = list(store["courses"].values())
    attendance = list(store["attendance_records"].values())
    leave_requests = list(store["leave_requests"].values())
    
    total_students = len(students)
    active_students = sum(1 for s in students if s.get("status") == "active")
    total_courses = len(courses)
    active_courses = sum(1 for c in courses if c.get("status") == "active")
    
    # Filter attendance by course if specified
    if course_id:
        attendance = [a for a in attendance if a.get("course_id") == course_id]
    
    # Today's attendance
    today = date.today()
    today_attendance = [a for a in attendance if a.get("recorded_at") and a["recorded_at"].date() == today]
    today_attendance_count = len(today_attendance)
    today_present_late = sum(1 for a in today_attendance if a.get("status") in ["present", "late"])
    today_attendance_rate = round((today_present_late / today_attendance_count) * 100, 2) if today_attendance_count > 0 else 0.0
    
    # Pending leave requests
    pending_leave_requests = sum(1 for lr in leave_requests if lr.get("status") == "pending")
    
    # Weekly attendance rate (last 7 days)
    week_ago = today - timedelta(days=7)
    weekly_attendance = [a for a in attendance if a.get("recorded_at") and a["recorded_at"].date() >= week_ago]
    weekly_present_late = sum(1 for a in weekly_attendance if a.get("status") in ["present", "late"])
    weekly_attendance_rate = round((weekly_present_late / len(weekly_attendance)) * 100, 2) if weekly_attendance else 0.0
    
    # Monthly attendance rate (last 30 days)
    month_ago = today - timedelta(days=30)
    monthly_attendance = [a for a in attendance if a.get("recorded_at") and a["recorded_at"].date() >= month_ago]
    monthly_present_late = sum(1 for a in monthly_attendance if a.get("status") in ["present", "late"])
    monthly_attendance_rate = round((monthly_present_late / len(monthly_attendance)) * 100, 2) if monthly_attendance else 0.0
    
    # Filter by date range if specified
    filtered_attendance = attendance
    if date_from:
        filtered_attendance = [a for a in filtered_attendance if a.get("recorded_at") and a["recorded_at"].date() >= date_from]
    if date_to:
        filtered_attendance = [a for a in filtered_attendance if a.get("recorded_at") and a["recorded_at"].date() <= date_to]
    
    # Attendance by status
    attendance_by_status = {
        "present": sum(1 for a in filtered_attendance if a.get("status") == "present"),
        "absent": sum(1 for a in filtered_attendance if a.get("status") == "absent"),
        "late": sum(1 for a in filtered_attendance if a.get("status") == "late"),
        "excused": sum(1 for a in filtered_attendance if a.get("status") == "excused")
    }
    
    return {
        "total_students": total_students,
        "active_students": active_students,
        "total_courses": total_courses,
        "active_courses": active_courses,
        "today_attendance_count": today_attendance_count,
        "today_attendance_rate": today_attendance_rate,
        "pending_leave_requests": pending_leave_requests,
        "weekly_attendance_rate": weekly_attendance_rate,
        "monthly_attendance_rate": monthly_attendance_rate,
        "attendance_by_status": attendance_by_status
    }


def get_attendance_trend(
    store: dict[str, Any],
    date_from: date,
    date_to: date,
    course_id: str = None,
    granularity: str = "daily"
) -> dict:
    attendance = list(store["attendance_records"].values())
    
    # Filter by course if specified
    if course_id:
        attendance = [a for a in attendance if a.get("course_id") == course_id]
    
    # Filter by date range
    attendance = [a for a in attendance if 
                  a.get("recorded_at") and 
                  date_from <= a["recorded_at"].date() <= date_to]
    
    # Group by date
    data_points = []
    current_date = date_from
    
    while current_date <= date_to:
        if granularity == "daily":
            day_records = [a for a in attendance if a["recorded_at"].date() == current_date]
            point_date = current_date
            current_date = current_date + timedelta(days=1)
        elif granularity == "weekly":
            week_end = current_date + timedelta(days=6)
            day_records = [a for a in attendance if current_date <= a["recorded_at"].date() <= week_end]
            point_date = current_date
            current_date = current_date + timedelta(days=7)
        else:  # monthly
            next_month = current_date.replace(day=28) + timedelta(days=4)
            month_end = next_month.replace(day=1) - timedelta(days=1)
            day_records = [a for a in attendance if current_date <= a["recorded_at"].date() <= month_end]
            point_date = current_date
            current_date = month_end + timedelta(days=1)
        
        present_count = sum(1 for a in day_records if a.get("status") == "present")
        absent_count = sum(1 for a in day_records if a.get("status") == "absent")
        late_count = sum(1 for a in day_records if a.get("status") == "late")
        excused_count = sum(1 for a in day_records if a.get("status") == "excused")
        
        total = len(day_records)
        present_late = present_count + late_count
        attendance_rate = round((present_late / total) * 100, 2) if total > 0 else 0.0
        
        data_points.append({
            "date": point_date,
            "present_count": present_count,
            "absent_count": absent_count,
            "late_count": late_count,
            "excused_count": excused_count,
            "attendance_rate": attendance_rate
        })
    
    return {"data_points": data_points}


def generate_attendance_report(
    store: dict[str, Any],
    date_from: date,
    date_to: date,
    course_id: str = None,
    student_id: str = None,
    format: str = "json"
) -> dict:
    attendance = list(store["attendance_records"].values())
    
    # Filter by date range
    attendance = [a for a in attendance if 
                  a.get("recorded_at") and 
                  date_from <= a["recorded_at"].date() <= date_to]
    
    # Filter by course if specified
    if course_id:
        attendance = [a for a in attendance if a.get("course_id") == course_id]
    
    # Filter by student if specified
    if student_id:
        attendance = [a for a in attendance if a.get("student_id") == student_id]
    
    # Compute summary
    total_records = len(attendance)
    present_count = sum(1 for a in attendance if a.get("status") == "present")
    absent_count = sum(1 for a in attendance if a.get("status") == "absent")
    late_count = sum(1 for a in attendance if a.get("status") == "late")
    excused_count = sum(1 for a in attendance if a.get("status") == "excused")
    
    present_late = present_count + late_count
    overall_attendance_rate = round((present_late / total_records) * 100, 2) if total_records > 0 else 0.0
    
    # Build records with details
    records = []
    for a in attendance:
        record = dict(a)
        record.update(_get_student_details(store, a["student_id"]))
        record.update(_get_course_details(store, a["course_id"]))
        records.append(record)
    
    return {
        "report_period": {
            "from": date_from,
            "to": date_to
        },
        "summary": {
            "total_records": total_records,
            "present_count": present_count,
            "absent_count": absent_count,
            "late_count": late_count,
            "excused_count": excused_count,
            "overall_attendance_rate": overall_attendance_rate
        },
        "records": records
    }


# Seed Data Function
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store["students"]:
        return  # Already seeded
    
    # Create sample students
    student1_data = StudentCreate(
        first_name="John",
        last_name="Smith",
        email="john.smith@university.edu",
        phone="+1-555-0101",
        date_of_birth=date(2000, 5, 15),
        program="Computer Science",
        enrollment_date=date(2022, 9, 1),
        address="123 College Ave, Boston, MA 02115",
        emergency_contact_name="Mary Smith",
        emergency_contact_phone="+1-555-0102",
        status="active"
    )
    student1 = create_student(store, student1_data)
    
    student2_data = StudentCreate(
        first_name="Emily",
        last_name="Johnson",
        email="emily.johnson@university.edu",
        phone="+1-555-0103",
        date_of_birth=date(2001, 3, 22),
        program="Data Science",
        enrollment_date=date(2022, 9, 1),
        address="456 University Blvd, Boston, MA 02116",
        emergency_contact_name="Robert Johnson",
        emergency_contact_phone="+1-555-0104",
        status="active"
    )
    student2 = create_student(store, student2_data)
    
    student3_data = StudentCreate(
        first_name="Michael",
        last_name="Brown",
        email="michael.brown@university.edu",
        phone="+1-555-0105",
        date_of_birth=date(1999, 11, 8),
        program="Computer Science",
        enrollment_date=date(2021, 9, 1),
        address="789 Campus Dr, Boston, MA 02117",
        emergency_contact_name="Lisa Brown",
        emergency_contact_phone="+1-555-0106",
        status="active"
    )
    student3 = create_student(store, student3_data)
    
    student4_data = StudentCreate(
        first_name="Sarah",
        last_name="Davis",
        email="sarah.davis@university.edu",
        phone="+1-555-0107",
        date_of_birth=date(2000, 7, 30),
        program="Information Systems",
        enrollment_date=date(2022, 1, 15),
        address="321 Student Lane, Boston, MA 02118",
        emergency_contact_name="James Davis",
        emergency_contact_phone="+1-555-0108",
        status="inactive"
    )
    student4 = create_student(store, student4_data)
    
    # Create sample courses
    today = date.today()
    course1_data = CourseCreate(
        name="Introduction to Programming",
        course_code="CS101",
        description="Fundamentals of programming using Python",
        instructor_name="Dr. Alice Thompson",
        start_date=today - timedelta(days=30),
        end_date=today + timedelta(days=60),
        schedule="Mon, Wed, Fri 9:00-10:30 AM",
        room="Tech Building 101",
        capacity=30,
        status="active"
    )
    course1 = create_course(store, course1_data)
    
    course2_data = CourseCreate(
        name="Data Structures and Algorithms",
        course_code="CS201",
        description="Advanced data structures and algorithmic techniques",
        instructor_name="Dr. Bob Wilson",
        start_date=today - timedelta(days=30),
        end_date=today + timedelta(days=60),
        schedule="Tue, Thu 2:00-3:30 PM",
        room="Tech Building 203",
        capacity=25,
        status="active"
    )
    course2 = create_course(store, course2_data)
    
    course3_data = CourseCreate(
        name="Database Systems",
        course_code="CS301",
        description="Relational databases and SQL",
        instructor_name="Dr. Carol Martinez",
        start_date=today - timedelta(days=60),
        end_date=today - timedelta(days=1),
        schedule="Mon, Wed 1:00-2:30 PM",
        room="Tech Building 305",
        capacity=35,
        status="archived"
    )
    course3 = create_course(store, course3_data)
    
    # Create sample attendance records
    att1_data = AttendanceCreate(
        student_id=student1["id"],
        course_id=course1["id"],
        status="present",
        method="biometric",
        notes="On time",
        recorded_at=datetime.combine(today - timedelta(days=1), datetime.min.time().replace(hour=9))
    )
    create_attendance_record(store, att1_data)
    
    att2_data = AttendanceCreate(
        student_id=student2["id"],
        course_id=course1["id"],
        status="late",
        method="manual",
        notes="Arrived 15 minutes late",
        recorded_at=datetime.combine(today - timedelta(days=1), datetime.min.time().replace(hour=9, minute=15))
    )
    create_attendance_record(store, att2_data)
    
    att3_data = AttendanceCreate(
        student_id=student3["id"],
        course_id=course1["id"],
        status="absent",
        method="manual",
        notes=None,
        recorded_at=datetime.combine(today - timedelta(days=1), datetime.min.time().replace(hour=9))
    )
    create_attendance_record(store, att3_data)
    
    att4_data = AttendanceCreate(
        student_id=student1["id"],
        course_id=course2["id"],
        status="present",
        method="qr_code",
        notes=None,
        recorded_at=datetime.combine(today - timedelta(days=2), datetime.min.time().replace(hour=14))
    )
    create_attendance_record(store, att4_data)
    
    att5_data = AttendanceCreate(
        student_id=student2["id"],
        course_id=course2["id"],
        status="excused",
        method="manual",
        notes="Medical appointment",
        recorded_at=datetime.combine(today - timedelta(days=2), datetime.min.time().replace(hour=14))
    )
    create_attendance_record(store, att5_data)
    
    # Create sample leave requests
    lr1_data = LeaveRequestCreate(
        student_id=student1["id"],
        leave_type="sick",
        start_date=today + timedelta(days=5),
        end_date=today + timedelta(days=7),
        reason="Medical procedure scheduled",
        supporting_document_url="https://docs.example.com/medical-note-123"
    )
    create_leave_request(store, lr1_data)
    
    lr2_data = LeaveRequestCreate(
        student_id=student2["id"],
        leave_type="family_emergency",
        start_date=today + timedelta(days=1),
        end_date=today + timedelta(days=3),
        reason="Family emergency requiring travel",
        supporting_document_url=None
    )
    create_leave_request(store, lr2_data)
    
    lr3_data = LeaveRequestCreate(
        student_id=student3["id"],
        leave_type="personal",
        start_date=today - timedelta(days=10),
        end_date=today - timedelta(days=8),
        reason="Personal matters",
        supporting_document_url=None
    )
    lr3 = create_leave_request(store, lr3_data)
    approve_leave_request(store, lr3["id"], "Approved per student handbook policy")