import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    UserCreate, UserUpdate,
    StudentCreate, StudentUpdate,
    DepartmentCreate, DepartmentUpdate,
    CourseCreate, CourseUpdate,
    EnrollmentCreate, EnrollmentUpdate,
    AttendanceSessionCreate, AttendanceSessionUpdate,
    AttendanceRecordCreate, AttendanceRecordUpdate,
    BulkAttendanceCreate, BulkAttendanceUpdate,
    SISIntegrationCreate, SISIntegrationUpdate, SISSyncRequest,
    NotificationCreate,
    ReportCreate,
    AlertRuleCreate, AlertRuleUpdate,
    SystemSettingsUpdate,
)


# User functions
def create_user(store: dict[str, Any], data: UserCreate) -> dict:
    for user in store["users"].values():
        if user["email"] == data.email:
            return {"error": "Email already exists"}
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "last_login_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["users"][record_id] = record
    create_audit_log(store, None, "create", "user", record_id, f"Created user {data.email}")
    return record


def get_users(store: dict[str, Any], search: str = None, role: str = None, status: str = None,
              sort_by: str = "last_name", order: str = "asc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store["users"].values())
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("first_name", "").lower() or 
                 search_lower in i.get("last_name", "").lower() or search_lower in i.get("email", "").lower()]
    if role:
        items = [i for i in items if i.get("role") == role]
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


def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    return store["users"].get(user_id)


def update_user(store: dict[str, Any], user_id: str, data: UserUpdate) -> Optional[dict]:
    record = store["users"].get(user_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    create_audit_log(store, None, "update", "user", user_id, f"Updated user {record['email']}")
    return record


def delete_user(store: dict[str, Any], user_id: str) -> bool:
    if user_id not in store["users"]:
        return False
    record = store["users"][user_id]
    record["status"] = "inactive"
    record["updated_at"] = datetime.utcnow()
    create_audit_log(store, None, "delete", "user", user_id, f"Deactivated user {record['email']}")
    return True


# Student functions
def create_student(store: dict[str, Any], data: StudentCreate) -> dict:
    if data.user_id not in store["users"]:
        return {"error": "User not found"}
    for student in store["students"].values():
        if student["student_id_number"] == data.student_id_number:
            return {"error": "Student ID number already exists"}
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "last_sis_sync_at": None,
        "is_at_risk": False,
        "attendance_rate": None,
        "created_at": now,
        "updated_at": now,
    }
    store["students"][record_id] = record
    create_audit_log(store, None, "create", "student", record_id, f"Created student {data.first_name} {data.last_name}")
    return record


def get_students(store: dict[str, Any], search: str = None, enrollment_status: str = None, grade_level: str = None,
                 department_id: str = None, is_at_risk: bool = None, sort_by: str = "last_name", order: str = "asc",
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store["students"].values())
    for item in items:
        item["attendance_rate"], item["is_at_risk"] = compute_student_attendance(store, item["id"])
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("student_id_number", "").lower() or
                 search_lower in i.get("first_name", "").lower() or search_lower in i.get("last_name", "").lower() or
                 search_lower in i.get("email", "").lower()]
    if enrollment_status:
        items = [i for i in items if i.get("enrollment_status") == enrollment_status]
    if grade_level:
        items = [i for i in items if i.get("grade_level") == grade_level]
    if department_id:
        items = [i for i in items if i.get("department_id") == department_id]
    if is_at_risk is not None:
        items = [i for i in items if i.get("is_at_risk") == is_at_risk]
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


def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    record = store["students"].get(student_id)
    if record:
        record["attendance_rate"], record["is_at_risk"] = compute_student_attendance(store, student_id)
    return record


def update_student(store: dict[str, Any], student_id: str, data: StudentUpdate) -> Optional[dict]:
    record = store["students"].get(student_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    create_audit_log(store, None, "update", "student", student_id, f"Updated student {record['first_name']} {record['last_name']}")
    return record


def delete_student(store: dict[str, Any], student_id: str) -> bool:
    if student_id not in store["students"]:
        return False
    record = store["students"][student_id]
    del store["students"][student_id]
    to_delete_enrollments = [e_id for e_id, e in store["enrollments"].items() if e["student_id"] == student_id]
    for e_id in to_delete_enrollments:
        del store["enrollments"][e_id]
    to_delete_records = [r_id for r_id, r in store["attendance_records"].items() if r["student_id"] == student_id]
    for r_id in to_delete_records:
        del store["attendance_records"][r_id]
    create_audit_log(store, None, "delete", "student", student_id, f"Deleted student {record['first_name']} {record['last_name']}")
    return True


def compute_student_attendance(store: dict[str, Any], student_id: str) -> tuple:
    records = [r for r in store["attendance_records"].values() if r["student_id"] == student_id]
    if not records:
        return None, False
    total = len(records)
    present_tardy = sum(1 for r in records if r["status"] in ["present", "tardy"])
    rate = (present_tardy / total * 100) if total > 0 else 0
    settings = get_system_settings(store)
    threshold = settings.get("at_risk_threshold_percentage", 80)
    is_at_risk = rate < threshold
    return round(rate, 2), is_at_risk


def get_student_attendance_summary(store: dict[str, Any], student_id: str, start_date: date = None,
                                   end_date: date = None, course_id: str = None) -> Optional[dict]:
    if student_id not in store["students"]:
        return None
    records = [r for r in store["attendance_records"].values() if r["student_id"] == student_id]
    if start_date:
        records = [r for r in records if r["attendance_date"] >= start_date]
    if end_date:
        records = [r for r in records if r["attendance_date"] <= end_date]
    if course_id:
        records = [r for r in records if r["course_id"] == course_id]
    total = len(records)
    present = sum(1 for r in records if r["status"] == "present")
    absent = sum(1 for r in records if r["status"] == "absent")
    tardy = sum(1 for r in records if r["status"] == "tardy")
    excused = sum(1 for r in records if r["status"] == "excused")
    rate = ((present + tardy) / total * 100) if total > 0 else 0
    today = date.today()
    return {
        "student_id": student_id,
        "total_sessions": total,
        "present_count": present,
        "absent_count": absent,
        "tardy_count": tardy,
        "excused_count": excused,
        "attendance_rate": round(rate, 2),
        "start_date": start_date or (today - timedelta(days=30)),
        "end_date": end_date or today,
    }


# Department functions
def create_department(store: dict[str, Any], data: DepartmentCreate) -> dict:
    for dept in store["departments"].values():
        if dept["code"] == data.code:
            return {"error": "Department code already exists"}
    if data.head_user_id and data.head_user_id not in store["users"]:
        return {"error": "Head user not found"}
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "student_count": 0,
        "course_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["departments"][record_id] = record
    create_audit_log(store, None, "create", "course", record_id, f"Created department {data.name}")
    return record


def get_departments(store: dict[str, Any], search: str = None, is_active: bool = None,
                    sort_by: str = "name", order: str = "asc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store["departments"].values())
    for item in items:
        item["student_count"] = sum(1 for s in store["students"].values() if s.get("department_id") == item["id"])
        item["course_count"] = sum(1 for c in store["courses"].values() if c.get("department_id") == item["id"])
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower() or search_lower in i.get("code", "").lower()]
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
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


def get_department(store: dict[str, Any], department_id: str) -> Optional[dict]:
    record = store["departments"].get(department_id)
    if record:
        record["student_count"] = sum(1 for s in store["students"].values() if s.get("department_id") == department_id)
        record["course_count"] = sum(1 for c in store["courses"].values() if c.get("department_id") == department_id)
    return record


def update_department(store: dict[str, Any], department_id: str, data: DepartmentUpdate) -> Optional[dict]:
    record = store["departments"].get(department_id)
    if not record:
        return None
    update_data = data.model_dump(exclude_unset=True)
    if "code" in update_data:
        del update_data["code"]
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_department(store: dict[str, Any], department_id: str):
    if department_id not in store["departments"]:
        return False
    has_students = any(s.get("department_id") == department_id for s in store["students"].values())
    has_courses = any(c.get("department_id") == department_id for c in store["courses"].values())
    if has_students or has_courses:
        return {"error": "Cannot delete department with existing students or courses"}
    del store["departments"][department_id]
    return True


def get_department_analytics(store: dict[str, Any], department_id: str, start_date: date = None, end_date: date = None) -> Optional[dict]:
    dept = store["departments"].get(department_id)
    if not dept:
        return None
    today = date.today()
    start = start_date or (today - timedelta(days=30))
    end = end_date or today
    students = [s for s in store["students"].values() if s.get("department_id") == department_id]
    courses = [c for c in store["courses"].values() if c.get("department_id") == department_id]
    faculty = [u for u in store["users"].values() if u.get("department_id") == department_id and u.get("role") == "faculty"]
    attendance_rates = []
    at_risk_count = 0
    for student in students:
        rate, is_at_risk = compute_student_attendance(store, student["id"])
        if rate is not None:
            attendance_rates.append(rate)
        if is_at_risk:
            at_risk_count += 1
    avg_rate = sum(attendance_rates) / len(attendance_rates) if attendance_rates else 0
    settings = get_system_settings(store)
    chronic_threshold = settings.get("chronic_absence_threshold_percentage", 10)
    chronic_count = sum(1 for r in attendance_rates if (100 - r) >= chronic_threshold)
    chronic_rate = (chronic_count / len(students) * 100) if students else 0
    return {
        "department_id": department_id,
        "department_name": dept["name"],
        "total_students": len(students),
        "total_courses": len(courses),
        "total_faculty": len(faculty),
        "average_attendance_rate": round(avg_rate, 2),
        "at_risk_student_count": at_risk_count,
        "chronic_absenteeism_rate": round(chronic_rate, 2),
        "period_start": start,
        "period_end": end,
    }


# Course functions
def create_course(store: dict[str, Any], data: CourseCreate) -> dict:
    if data.department_id not in store["departments"]:
        return {"error": "Department not found"}
    if data.faculty_id not in store["users"]:
        return {"error": "Faculty not found"}
    for course in store["courses"].values():
        if course["course_code"] == data.course_code:
            return {"error": "Course code already exists"}
    if data.end_date <= data.start_date:
        return {"error": "End date must be after start date"}
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "current_enrollment": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["courses"][record_id] = record
    create_audit_log(store, None, "create", "course", record_id, f"Created course {data.name}")
    return record


def get_courses(store: dict[str, Any], search: str = None, department_id: str = None, faculty_id: str = None,
                term: str = None, status: str = None, sort_by: str = "name", order: str = "asc",
                page: int = 1, page_size: int = 20) -> dict:
    items = list(store["courses"].values())
    for item in items:
        item["current_enrollment"] = sum(1 for e in store["enrollments"].values() 
                                         if e["course_id"] == item["id"] and e["status"] == "active")
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower() or search_lower in i.get("course_code", "").lower()]
    if department_id:
        items = [i for i in items if i.get("department_id") == department_id]
    if faculty_id:
        items = [i for i in items if i.get("faculty_id") == faculty_id]
    if term:
        items = [i for i in items if i.get("term") == term]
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


def get_course(store: dict[str, Any], course_id: str) -> Optional[dict]:
    record = store["courses"].get(course_id)
    if record:
        record["current_enrollment"] = sum(1 for e in store["enrollments"].values() 
                                           if e["course_id"] == course_id and e["status"] == "active")
    return record


def update_course(store: dict[str, Any], course_id: str, data: CourseUpdate) -> Optional[dict]:
    record = store["courses"].get(course_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_course(store: dict[str, Any], course_id: str):
    if course_id not in store["courses"]:
        return False
    has_active = any(e["course_id"] == course_id and e["status"] == "active" for e in store["enrollments"].values())
    if has_active:
        return {"error": "Cannot delete course with active enrollments"}
    del store["courses"][course_id]
    return True


def get_course_roster(store: dict[str, Any], course_id: str, include_photos: bool = False) -> Optional[dict]:
    course = store["courses"].get(course_id)
    if not course:
        return None
    enrollments = [e for e in store["enrollments"].values() if e["course_id"] == course_id and e["status"] == "active"]
    students = []
    for enrollment in enrollments:
        student = store["students"].get(enrollment["student_id"])
        if student:
            rate, _ = compute_student_attendance(store, student["id"])
            photo_url = None
            if include_photos and not student.get("photo_privacy_enabled"):
                photo_url = student.get("photo_url")
            students.append({
                "student_id": student["id"],
                "student_id_number": student["student_id_number"],
                "first_name": student["first_name"],
                "last_name": student["last_name"],
                "email": student["email"],
                "photo_url": photo_url,
                "enrollment_status": enrollment["status"],
                "attendance_rate": rate,
            })
    return {
        "course_id": course_id,
        "course_name": course["name"],
        "total_students": len(students),
        "students": students,
    }


# Enrollment functions
def create_enrollment(store: dict[str, Any], data: EnrollmentCreate) -> dict:
    if data.student_id not in store["students"]:
        return {"error": "Student not found"}
    if data.course_id not in store["courses"]:
        return {"error": "Course not found"}
    for enrollment in store["enrollments"].values():
        if enrollment["student_id"] == data.student_id and enrollment["course_id"] == data.course_id:
            return {"error": "Enrollment already exists"}
    course = store["courses"][data.course_id]
    current = sum(1 for e in store["enrollments"].values() if e["course_id"] == data.course_id and e["status"] == "active")
    if course.get("max_enrollment") and current >= course["max_enrollment"]:
        return {"error": "Course has reached maximum enrollment"}
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "drop_date": None,
        "grade": None,
        "created_at": now,
        "updated_at": now,
    }
    store["enrollments"][record_id] = record
    create_audit_log(store, None, "create", "enrollment", record_id, f"Created enrollment for student {data.student_id}")
    return record


def get_enrollments(store: dict[str, Any], student_id: str = None, course_id: str = None, status: str = None,
                    term: str = None, sort_by: str = "enrollment_date", order: str = "desc",
                    page: int = 1, page_size: int = 20) -> dict:
    items = list(store["enrollments"].values())
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    if course_id:
        items = [i for i in items if i.get("course_id") == course_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    if term:
        course_ids = [c["id"] for c in store["courses"].values() if c.get("term") == term]
        items = [i for i in items if i.get("course_id") in course_ids]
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


def get_enrollment(store: dict[str, Any], enrollment_id: str) -> Optional[dict]:
    return store["enrollments"].get(enrollment_id)


def update_enrollment(store: dict[str, Any], enrollment_id: str, data: EnrollmentUpdate) -> Optional[dict]:
    record = store["enrollments"].get(enrollment_id)
    if not record:
        return None
    update_data = data.model_dump(exclude_unset=True)
    if "status" in update_data and update_data["status"] in ["dropped", "withdrawn"]:
        update_data["drop_date"] = date.today()
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_enrollment(store: dict[str, Any], enrollment_id: str) -> bool:
    if enrollment_id not in store["enrollments"]:
        return False
    enrollment = store["enrollments"][enrollment_id]
    to_delete = [r_id for r_id, r in store["attendance_records"].items() 
                 if r["student_id"] == enrollment["student_id"] and r["course_id"] == enrollment["course_id"]]
    for r_id in to_delete:
        del store["attendance_records"][r_id]
    del store["enrollments"][enrollment_id]
    return True


# Attendance Session functions
def create_attendance_session(store: dict[str, Any], data: AttendanceSessionCreate) -> dict:
    if data.course_id not in store["courses"]:
        return {"error": "Course not found"}
    if data.faculty_id not in store["users"]:
        return {"error": "Faculty not found"}
    for session in store["attendance_sessions"].values():
        if session["course_id"] == data.course_id and session["session_date"] == data.session_date:
            return {"error": "Session already exists for this course and date"}
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "open",
        "total_students": 0,
        "present_count": 0,
        "absent_count": 0,
        "tardy_count": 0,
        "excused_count": 0,
        "submitted_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["attendance_sessions"][record_id] = record
    create_audit_log(store, None, "create", "attendance_session", record_id, f"Created session for course {data.course_id}")
    return record


def get_attendance_sessions(store: dict[str, Any], course_id: str = None, faculty_id: str = None, status: str = None,
                            date_param: date = None, sort_by: str = "session_date", order: str = "desc",
                            page: int = 1, page_size: int = 20) -> dict:
    items = list(store["attendance_sessions"].values())
    for item in items:
        records = [r for r in store["attendance_records"].values() if r["session_id"] == item["id"]]
        item["total_students"] = len(records)
        item["present_count"] = sum(1 for r in records if r["status"] == "present")
        item["absent_count"] = sum(1 for r in records if r["status"] == "absent")
        item["tardy_count"] = sum(1 for r in records if r["status"] == "tardy")
        item["excused_count"] = sum(1 for r in records if r["status"] == "excused")
    if course_id:
        items = [i for i in items if i.get("course_id") == course_id]
    if faculty_id:
        items = [i for i in items if i.get("faculty_id") == faculty_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    if date_param:
        items = [i for i in items if i.get("session_date") == date_param]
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


def get_attendance_session(store: dict[str, Any], session_id: str) -> Optional[dict]:
    record = store["attendance_sessions"].get(session_id)
    if record:
        records = [r for r in store["attendance_records"].values() if r["session_id"] == session_id]
        record["total_students"] = len(records)
        record["present_count"] = sum(1 for r in records if r["status"] == "present")
        record["absent_count"] = sum(1 for r in records if r["status"] == "absent")
        record["tardy_count"] = sum(1 for r in records if r["status"] == "tardy")
        record["excused_count"] = sum(1 for r in records if r["status"] == "excused")
    return record


def update_attendance_session(store: dict[str, Any], session_id: str, data: AttendanceSessionUpdate) -> Optional[dict]:
    record = store["attendance_sessions"].get(session_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def submit_attendance_session(store: dict[str, Any], session_id: str):
    record = store["attendance_sessions"].get(session_id)
    if not record:
        return None
    if record["status"] != "open":
        return {"error": "Session is not open"}
    record["status"] = "submitted"
    record["submitted_at"] = datetime.utcnow()
    record["updated_at"] = datetime.utcnow()
    return record


# Attendance Record functions
def create_attendance_record(store: dict[str, Any], data: AttendanceRecordCreate) -> dict:
    if data.session_id not in store["attendance_sessions"]:
        return {"error": "Session not found"}
    if data.student_id not in store["students"]:
        return {"error": "Student not found"}
    if data.course_id not in store["courses"]:
        return {"error": "Course not found"}
    session = store["attendance_sessions"][data.session_id]
    if session["status"] != "open":
        return {"error": "Session is not open"}
    for r in store["attendance_records"].values():
        if r["session_id"] == data.session_id and r["student_id"] == data.student_id:
            return {"error": "Attendance record already exists for this student and session"}
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "marked_at": now,
        "is_synced_to_sis": False,
        "previous_status": None,
        "can_undo": True,
        "created_at": now,
        "updated_at": now,
    }
    store["attendance_records"][record_id] = record
    create_audit_log(store, None, "create", "attendance_record", record_id, f"Created attendance for student {data.student_id}")
    return record


def get_attendance_records(store: dict[str, Any], course_id: str = None, student_id: str = None, status: str = None,
                           date_param: date = None, start_date: date = None, end_date: date = None,
                           marked_by_id: str = None, sort_by: str = "attendance_date", order: str = "desc",
                           page: int = 1, page_size: int = 20) -> dict:
    items = list(store["attendance_records"].values())
    settings = get_system_settings(store)
    undo_window = settings.get("undo_window_minutes", 15)
    now = datetime.utcnow()
    for item in items:
        session = store["attendance_sessions"].get(item["session_id"])
        session_open = session and session["status"] == "open"
        within_window = (now - item["marked_at"]).total_seconds() < (undo_window * 60)
        item["can_undo"] = session_open and within_window
    if course_id:
        items = [i for i in items if i.get("course_id") == course_id]
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    if date_param:
        items = [i for i in items if i.get("attendance_date") == date_param]
    if start_date:
        items = [i for i in items if i.get("attendance_date") >= start_date]
    if end_date:
        items = [i for i in items if i.get("attendance_date") <= end_date]
    if marked_by_id:
        items = [i for i in items if i.get("marked_by_id") == marked_by_id]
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
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_attendance_record(store: dict[str, Any], record_id: str) -> Optional[dict]:
    record = store["attendance_records"].get(record_id)
    if record:
        settings = get_system_settings(store)
        undo_window = settings.get("undo_window_minutes", 15)
        now = datetime.utcnow()
        session = store["attendance_sessions"].get(record["session_id"])
        session_open = session and session["status"] == "open"
        within_window = (now - record["marked_at"]).total_seconds() < (undo_window * 60)
        record["can_undo"] = session_open and within_window
    return record


def update_attendance_record(store: dict[str, Any], record_id: str, data: AttendanceRecordUpdate):
    record = store["attendance_records"].get(record_id)
    if not record:
        return None
    session = store["attendance_sessions"].get(record["session_id"])
    if session and session["status"] != "open":
        return {"error": "Session is not open"}
    if "status" in data.model_dump(exclude_unset=True):
        record["previous_status"] = record["status"]
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_attendance_record(store: dict[str, Any], record_id: str):
    if record_id not in store["attendance_records"]:
        return False
    record = store["attendance_records"][record_id]
    session = store["attendance_sessions"].get(record["session_id"])
    if session and session["status"] != "open":
        return {"error": "Session is not open"}
    del store["attendance_records"][record_id]
    return True


def bulk_create_attendance_records(store: dict[str, Any], data: BulkAttendanceCreate) -> dict:
    success_records = []
    errors = []
    for item in data.records:
        record_data = AttendanceRecordCreate(
            session_id=data.session_id,
            student_id=item.student_id,
            course_id=data.course_id,
            attendance_date=data.attendance_date,
            status=item.status,
            marked_by_id=data.marked_by_id,
            notes=item.notes,
        )
        result = create_attendance_record(store, record_data)
        if "error" in result:
            errors.append({"student_id": item.student_id, "error": result["error"]})
        else:
            success_records.append(result)
    return {
        "success_count": len(success_records),
        "failure_count": len(errors),
        "records": success_records,
        "errors": errors,
    }


def bulk_update_attendance_records(store: dict[str, Any], data: BulkAttendanceUpdate) -> dict:
    records = [r for r in store["attendance_records"].values() if r["session_id"] == data.session_id]
    if data.student_ids:
        records = [r for r in records if r["student_id"] in data.student_ids]
    success_records = []
    errors = []
    for record in records:
        update_data = AttendanceRecordUpdate(status=data.status)
        result = update_attendance_record(store, record["id"], update_data)
        if result and "error" not in result:
            success_records.append(result)
        else:
            error_msg = result.get("error") if result else "Update failed"
            errors.append({"student_id": record["student_id"], "error": error_msg})
    return {
        "success_count": len(success_records),
        "failure_count": len(errors),
        "records": success_records,
        "errors": errors,
    }


def undo_attendance_record(store: dict[str, Any], record_id: str):
    record = store["attendance_records"].get(record_id)
    if not record:
        return None
    settings = get_system_settings(store)
    undo_window = settings.get("undo_window_minutes", 15)
    now = datetime.utcnow()
    within_window = (now - record["marked_at"]).total_seconds() < (undo_window * 60)
    if not within_window:
        return {"error": "Undo window has expired"}
    session = store["attendance_sessions"].get(record["session_id"])
    if session and session["status"] != "open":
        return {"error": "Session is not open"}
    if record["previous_status"]:
        record["status"] = record["previous_status"]
        record["previous_status"] = None
        record["updated_at"] = datetime.utcnow()
    return record


# SIS Integration functions
def create_sis_integration(store: dict[str, Any], data: SISIntegrationCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record_data = data.model_dump()
    record_data.pop("api_key", None)
    record_data.pop("api_secret", None)
    record = {
        "id": record_id,
        **record_data,
        "status": "pending",
        "last_sync_at": None,
        "last_sync_status": None,
        "error_message": None,
        "created_at": now,
        "updated_at": now,
    }
    store["sis_integrations"][record_id] = record
    return record


def get_sis_integrations(store: dict[str, Any], status: str = None, provider: str = None,
                         page: int = 1, page_size: int = 20) -> dict:
    items = list(store["sis_integrations"].values())
    if status:
        items = [i for i in items if i.get("status") == status]
    if provider:
        items = [i for i in items if i.get("provider") == provider]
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


def get_sis_integration(store: dict[str, Any], integration_id: str) -> Optional[dict]:
    return store["sis_integrations"].get(integration_id)


def update_sis_integration(store: dict[str, Any], integration_id: str, data: SISIntegrationUpdate) -> Optional[dict]:
    record = store["sis_integrations"].get(integration_id)
    if not record:
        return None
    update_data = data.model_dump(exclude_unset=True)
    update_data.pop("api_key", None)
    update_data.pop("api_secret", None)
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_sis_integration(store: dict[str, Any], integration_id: str) -> bool:
    if integration_id not in store["sis_integrations"]:
        return False
    to_delete = [j_id for j_id, j in store["sis_sync_jobs"].items() if j["integration_id"] == integration_id]
    for j_id in to_delete:
        del store["sis_sync_jobs"][j_id]
    del store["sis_integrations"][integration_id]
    return True


def trigger_sis_sync(store: dict[str, Any], integration_id: str, data: SISSyncRequest):
    integration = store["sis_integrations"].get(integration_id)
    if not integration:
        return None
    job_id = str(uuid.uuid4())
    now = datetime.utcnow()
    job = {
        "id": job_id,
        "integration_id": integration_id,
        "sync_type": data.sync_type,
        "status": "pending",
        "started_at": None,
        "completed_at": None,
        "records_processed": 0,
        "records_created": 0,
        "records_updated": 0,
        "records_failed": 0,
        "error_message": None,
        "error_details": None,
        "created_at": now,
    }
    store["sis_sync_jobs"][job_id] = job
    return job


def get_sis_sync_jobs(store: dict[str, Any], integration_id: str = None, status: str = None, sync_type: str = None,
                      sort_by: str = "started_at", order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store["sis_sync_jobs"].values())
    if integration_id:
        items = [i for i in items if i.get("integration_id") == integration_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    if sync_type:
        items = [i for i in items if i.get("sync_type") == sync_type]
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


def get_sis_sync_job(store: dict[str, Any], job_id: str) -> Optional[dict]:
    return store["sis_sync_jobs"].get(job_id)


# Audit Log functions
def create_audit_log(store: dict[str, Any], user_id: str, action: str, entity_type: str, 
                     entity_id: str, description: str, changes: dict = None):
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    user_email = None
    if user_id:
        user = store["users"].get(user_id)
        if user:
            user_email = user.get("email")
    record = {
        "id": record_id,
        "user_id": user_id,
        "user_email": user_email,
        "action": action,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "description": description,
        "ip_address": None,
        "user_agent": None,
        "changes": changes,
        "created_at": now,
    }
    store["audit_logs"][record_id] = record
    return record


def get_audit_logs(store: dict[str, Any], user_id: str = None, entity_type: str = None, entity_id: str = None,
                   action: str = None, start_date: datetime = None, end_date: datetime = None,
                   sort_by: str = "created_at", order: str = "desc", page: int = 1, page_size: int = 50) -> dict:
    items = list(store["audit_logs"].values())
    if user_id:
        items = [i for i in items if i.get("user_id") == user_id]
    if entity_type:
        items = [i for i in items if i.get("entity_type") == entity_type]
    if entity_id:
        items = [i for i in items if i.get("entity_id") == entity_id]
    if action:
        items = [i for i in items if i.get("action") == action]
    if start_date:
        items = [i for i in items if i.get("created_at") >= start_date]
    if end_date:
        items = [i for i in items if i.get("created_at") <= end_date]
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


def get_audit_log(store: dict[str, Any], audit_log_id: str) -> Optional[dict]:
    return store["audit_logs"].get(audit_log_id)


# Notification functions
def create_notification(store: dict[str, Any], data: NotificationCreate) -> dict:
    if data.user_id not in store["users"]:
        return {"error": "User not found"}
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "is_read": False,
        "read_at": None,
        "sent_at": now,
        "created_at": now,
    }
    store["notifications"][record_id] = record
    return record


def get_notifications(store: dict[str, Any], user_id: str = None, type_param: str = None, channel: str = None,
                      is_read: bool = None, sort_by: str = "created_at", order: str = "desc",
                      page: int = 1, page_size: int = 20) -> dict:
    items = list(store["notifications"].values())
    if user_id:
        items = [i for i in items if i.get("user_id") == user_id]
    if type_param:
        items = [i for i in items if i.get("type") == type_param]
    if channel:
        items = [i for i in items if i.get("channel") == channel]
    if is_read is not None:
        items = [i for i in items if i.get("is_read") == is_read]
    unread_count = sum(1 for i in items if not i.get("is_read"))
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
        "unread_count": unread_count,
    }


def get_notification(store: dict[str, Any], notification_id: str) -> Optional[dict]:
    return store["notifications"].get(notification_id)


def delete_notification(store: dict[str, Any], notification_id: str) -> bool:
    if notification_id not in store["notifications"]:
        return False
    del store["notifications"][notification_id]
    return True


def mark_notification_read(store: dict[str, Any], notification_id: str) -> Optional[dict]:
    record = store["notifications"].get(notification_id)
    if not record:
        return None
    record["is_read"] = True
    record["read_at"] = datetime.utcnow()
    return record


def mark_all_notifications_read(store: dict[str, Any], user_id: str) -> dict:
    count = 0
    for notification in store["notifications"].values():
        if notification.get("user_id") == user_id and not notification.get("is_read"):
            notification["is_read"] = True
            notification["read_at"] = datetime.utcnow()
            count += 1
    return {"updated_count": count}


# Report functions
def create_report(store: dict[str, Any], data: ReportCreate) -> dict:
    if data.generated_by_id not in store["users"]:
        return {"error": "User not found"}
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "pending",
        "file_url": None,
        "file_size_bytes": None,
        "error_message": None,
        "started_at": None,
        "completed_at": None,
        "created_at": now,
    }
    store["reports"][record_id] = record
    return record


def get_reports(store: dict[str, Any], type_param: str = None, status: str = None, generated_by_id: str = None,
                start_date: date = None, end_date: date = None, sort_by: str = "created_at", order: str = "desc",
                page: int = 1, page_size: int = 20) -> dict:
    items = list(store["reports"].values())
    if type_param:
        items = [i for i in items if i.get("type") == type_param]
    if status:
        items = [i for i in items if i.get("status") == status]
    if generated_by_id:
        items = [i for i in items if i.get("generated_by_id") == generated_by_id]
    if start_date:
        items = [i for i in items if i.get("created_at") and i["created_at"].date() >= start_date]
    if end_date:
        items = [i for i in items if i.get("created_at") and i["created_at"].date() <= end_date]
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
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_report(store: dict[str, Any], report_id: str) -> Optional[dict]:
    return store["reports"].get(report_id)


def delete_report(store: dict[str, Any], report_id: str) -> bool:
    if report_id not in store["reports"]:
        return False
    del store["reports"][report_id]
    return True


def download_report(store: dict[str, Any], report_id: str) -> Optional[dict]:
    report = store["reports"].get(report_id)
    if not report:
        return None
    now = datetime.utcnow()
    return {
        "download_url": f"https://storage.example.com/reports/{report_id}.{report.get('file_format', 'pdf')}",
        "expires_at": now + timedelta(hours=1),
    }


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any], department_id: str = None, date_param: date = None) -> dict:
    students = list(store["students"].values())
    courses = list(store["courses"].values())
    users = list(store["users"].values())
    sessions = list(store["attendance_sessions"].values())
    records = list(store["attendance_records"].values())
    if department_id:
        students = [s for s in students if s.get("department_id") == department_id]
        courses = [c for c in courses if c.get("department_id") == department_id]
        users = [u for u in users if u.get("department_id") == department_id]
    faculty = [u for u in users if u.get("role") == "faculty"]
    active_courses = [c for c in courses if c.get("status") == "active"]
    pending_sessions = [s for s in sessions if s.get("status") == "open"]
    today = date_param or date.today()
    week_start = today - timedelta(days=7)
    today_records = [r for r in records if r.get("attendance_date") == today]
    week_records = [r for r in records if r.get("attendance_date") and r["attendance_date"] >= week_start]
    today_present = sum(1 for r in today_records if r["status"] in ["present", "tardy"])
    today_rate = (today_present / len(today_records) * 100) if today_records else 0
    week_present = sum(1 for r in week_records if r["status"] in ["present", "tardy"])
    week_rate = (week_present / len(week_records) * 100) if week_records else 0
    at_risk_count = 0
    chronic_count = 0
    settings = get_system_settings(store)
    at_risk_threshold = settings.get("at_risk_threshold_percentage", 80)
    chronic_threshold = settings.get("chronic_absence_threshold_percentage", 10)
    for student in students:
        rate, is_at_risk = compute_student_attendance(store, student["id"])
        if is_at_risk:
            at_risk_count += 1
        if rate is not None and (100 - rate) >= chronic_threshold:
            chronic_count += 1
    return {
        "total_students": len(students),
        "total_courses": len(courses),
        "total_faculty": len(faculty),
        "today_attendance_rate": round(today_rate, 2),
        "week_attendance_rate": round(week_rate, 2),
        "at_risk_students": at_risk_count,
        "chronic_absenteeism_count": chronic_count,
        "pending_sessions": len(pending_sessions),
        "active_courses": len(active_courses),
        "last_updated_at": datetime.utcnow(),
    }


def get_attendance_trends(store: dict[str, Any], start_date: date, end_date: date, department_id: str = None,
                          course_id: str = None, granularity: str = "daily") -> dict:
    records = list(store["attendance_records"].values())
    records = [r for r in records if r.get("attendance_date") and start_date <= r["attendance_date"] <= end_date]
    if department_id:
        course_ids = [c["id"] for c in store["courses"].values() if c.get("department_id") == department_id]
        records = [r for r in records if r.get("course_id") in course_ids]
    if course_id:
        records = [r for r in records if r.get("course_id") == course_id]
    data_points = []
    current = start_date
    while current <= end_date:
        if granularity == "daily":
            next_date = current + timedelta(days=1)
            period_records = [r for r in records if r["attendance_date"] == current]
        elif granularity == "weekly":
            next_date = current + timedelta(days=7)
            period_records = [r for r in records if current <= r["attendance_date"] < next_date]
        else:
            next_date = current + timedelta(days=30)
            period_records = [r for r in records if current <= r["attendance_date"] < next_date]
        present = sum(1 for r in period_records if r["status"] == "present")
        absent = sum(1 for r in period_records if r["status"] == "absent")
        tardy = sum(1 for r in period_records if r["status"] == "tardy")
        excused = sum(1 for r in period_records if r["status"] == "excused")
        total = len(period_records)
        rate = ((present + tardy) / total * 100) if total > 0 else 0
        data_points.append({
            "date": current,
            "attendance_rate": round(rate, 2),
            "present_count": present,
            "absent_count": absent,
            "tardy_count": tardy,
            "excused_count": excused,
            "total_sessions": total,
        })
        current = next_date
    return {
        "period_start": start_date,
        "period_end": end_date,
        "granularity": granularity,
        "data_points": data_points,
    }


def get_at_risk_students(store: dict[str, Any], department_id: str = None, course_id: str = None,
                         threshold_percentage: float = 80, page: int = 1, page_size: int = 20) -> dict:
    students = list(store["students"].values())
    if department_id:
        students = [s for s in students if s.get("department_id") == department_id]
    if course_id:
        enrolled_ids = [e["student_id"] for e in store["enrollments"].values() if e["course_id"] == course_id]
        students = [s for s in students if s["id"] in enrolled_ids]
    at_risk_list = []
    for student in students:
        rate, _ = compute_student_attendance(store, student["id"])
        if rate is None:
            rate = 100
        if rate < threshold_percentage:
            records = [r for r in store["attendance_records"].values() if r["student_id"] == student["id"]]
            absences = [r for r in records if r["status"] == "absent"]
            total_absences = len(absences)
            consecutive = 0
            if records:
                sorted_records = sorted(records, key=lambda r: r["attendance_date"], reverse=True)
                for r in sorted_records:
                    if r["status"] == "absent":
                        consecutive += 1
                    else:
                        break
            last_attendance = None
            present_records = [r for r in records if r["status"] in ["present", "tardy"]]
            if present_records:
                last_attendance = max(r["attendance_date"] for r in present_records)
            if rate < 60:
                risk_level = "critical"
            elif rate < 70:
                risk_level = "high"
            elif rate < 80:
                risk_level = "medium"
            else:
                risk_level = "low"
            dept = store["departments"].get(student.get("department_id"))
            at_risk_list.append({
                "student_id": student["id"],
                "student_id_number": student["student_id_number"],
                "first_name": student["first_name"],
                "last_name": student["last_name"],
                "email": student["email"],
                "department_name": dept["name"] if dept else None,
                "attendance_rate": round(rate, 2),
                "total_absences": total_absences,
                "consecutive_absences": consecutive,
                "risk_level": risk_level,
                "last_attendance_date": last_attendance,
            })
    at_risk_list.sort(key=lambda x: x["attendance_rate"])
    total = len(at_risk_list)
    start = (page - 1) * page_size
    paginated = at_risk_list[start:start + page_size]
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


# Alert Rule functions
def create_alert_rule(store: dict[str, Any], data: AlertRuleCreate) -> dict:
    if data.created_by_id not in store["users"]:
        return {"error": "User not found"}
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store["alert_rules"][record_id] = record
    return record


def get_alert_rules(store: dict[str, Any], is_active: bool = None, type_param: str = None,
                    page: int = 1, page_size: int = 20) -> dict:
    items = list(store["alert_rules"].values())
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
    if type_param:
        items = [i for i in items if i.get("type") == type_param]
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


def get_alert_rule(store: dict[str, Any], rule_id: str) -> Optional[dict]:
    return store["alert_rules"].get(rule_id)


def update_alert_rule(store: dict[str, Any], rule_id: str, data: AlertRuleUpdate) -> Optional[dict]:
    record = store["alert_rules"].get(rule_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_alert_rule(store: dict[str, Any], rule_id: str) -> bool:
    if rule_id not in store["alert_rules"]:
        return False
    del store["alert_rules"][rule_id]
    return True


# System Settings functions
def get_system_settings(store: dict[str, Any]) -> dict:
    if not store["system_settings"]:
        settings_id = str(uuid.uuid4())
        now = datetime.utcnow()
        store["system_settings"][settings_id] = {
            "id": settings_id,
            "institution_name": "Sample University",
            "timezone": "America/New_York",
            "academic_year": "2024-2025",
            "current_term": "Fall 2024",
            "undo_window_minutes": 15,
            "session_timeout_minutes": 15,
            "chronic_absence_threshold_percentage": 10.0,
            "at_risk_threshold_percentage": 80.0,
            "photo_privacy_default": False,
            "enable_offline_mode": True,
            "dashboard_refresh_seconds": 5,
            "data_retention_years": 7,
            "audit_log_retention_years": 3,
            "updated_at": now,
            "updated_by_id": None,
        }
    return list(store["system_settings"].values())[0]


def update_system_settings(store: dict[str, Any], data: SystemSettingsUpdate) -> dict:
    settings = get_system_settings(store)
    for field, value in data.model_dump(exclude_unset=True).items():
        settings[field] = value
    settings["updated_at"] = datetime.utcnow()
    create_audit_log(store, None, "update", "user", settings["id"], "Updated system settings")
    return settings


# Seed data
def seed_data() -> None:
    from src.database import get_store
    store = get_store()
    if store["users"]:
        return
    get_system_settings(store)
    dept1_id = str(uuid.uuid4())
    dept2_id = str(uuid.uuid4())
    now = datetime.utcnow()
    store["departments"][dept1_id] = {
        "id": dept1_id,
        "name": "Computer Science",
        "code": "CS",
        "description": "Department of Computer Science and Engineering",
        "head_user_id": None,
        "is_active": True,
        "student_count": 0,
        "course_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["departments"][dept2_id] = {
        "id": dept2_id,
        "name": "Mathematics",
        "code": "MATH",
        "description": "Department of Mathematics and Statistics",
        "head_user_id": None,
        "is_active": True,
        "student_count": 0,
        "course_count": 0,
        "created_at": now,
        "updated_at": now,
    }
    admin_id = str(uuid.uuid4())
    faculty1_id = str(uuid.uuid4())
    faculty2_id = str(uuid.uuid4())
    student_user1_id = str(uuid.uuid4())
    student_user2_id = str(uuid.uuid4())
    student_user3_id = str(uuid.uuid4())
    store["users"][admin_id] = {
        "id": admin_id,
        "email": "admin@university.edu",
        "first_name": "System",
        "last_name": "Administrator",
        "role": "system_admin",
        "status": "active",
        "department_id": None,
        "phone": "555-0100",
        "mfa_enabled": True,
        "last_login_at": now,
        "created_at": now,
        "updated_at": now,
    }
    store["users"][faculty1_id] = {
        "id": faculty1_id,
        "email": "jsmith@university.edu",
        "first_name": "John",
        "last_name": "Smith",
        "role": "faculty",
        "status": "active",
        "department_id": dept1_id,
        "phone": "555-0101",
        "mfa_enabled": False,
        "last_login_at": now,
        "created_at": now,
        "updated_at": now,
    }
    store["users"][faculty2_id] = {
        "id": faculty2_id,
        "email": "mjohnson@university.edu",
        "first_name": "Mary",
        "last_name": "Johnson",
        "role": "faculty",
        "status": "active",
        "department_id": dept2_id,
        "phone": "555-0102",
        "mfa_enabled": False,
        "last_login_at": now,
        "created_at": now,
        "updated_at": now,
    }
    store["users"][student_user1_id] = {
        "id": student_user1_id,
        "email": "awilson@student.university.edu",
        "first_name": "Alice",
        "last_name": "Wilson",
        "role": "student",
        "status": "active",
        "department_id": dept1_id,
        "phone": "555-0201",
        "mfa_enabled": False,
        "last_login_at": now,
        "created_at": now,
        "updated_at": now,
    }
    store["users"][student_user2_id] = {
        "id": student_user2_id,
        "email": "bbrown@student.university.edu",
        "first_name": "Bob",
        "last_name": "Brown",
        "role": "student",
        "status": "active",
        "department_id": dept1_id,
        "phone": "555-0202",
        "mfa_enabled": False,
        "last_login_at": now,
        "created_at": now,
        "updated_at": now,
    }
    store["users"][student_user3_id] = {
        "id": student_user3_id,
        "email": "cdavis@student.university.edu",
        "first_name": "Carol",
        "last_name": "Davis",
        "role": "student",
        "status": "active",
        "department_id": dept2_id,
        "phone": "555-0203",
        "mfa_enabled": False,
        "last_login_at": now,
        "created_at": now,
        "updated_at": now,
    }
    store["departments"][dept1_id]["head_user_id"] = faculty1_id
    store["departments"][dept2_id]["head_user_id"] = faculty2_id
    student1_id = str(uuid.uuid4())
    student2_id = str(uuid.uuid4())
    student3_id = str(uuid.uuid4())
    today = date.today()
    store["students"][student1_id] = {
        "id": student1_id,
        "user_id": student_user1_id,
        "student_id_number": "STU-001",
        "first_name": "Alice",
        "last_name": "Wilson",
        "email": "awilson@student.university.edu",
        "date_of_birth": date(2002, 5, 15),
        "grade_level": "Junior",
        "department_id": dept1_id,
        "enrollment_status": "enrolled",
        "enrollment_date": today - timedelta(days=365),
        "photo_url": None,
        "photo_privacy_enabled": False,
        "sis_id": "SIS-001",
        "last_sis_sync_at": now,
        "is_at_risk": False,
        "attendance_rate": None,
        "created_at": now,
        "updated_at": now,
    }
    store["students"][student2_id] = {
        "id": student2_id,
        "user_id": student_user2_id,
        "student_id_number": "STU-002",
        "first_name": "Bob",
        "last_name": "Brown",
        "email": "bbrown@student.university.edu",
        "date_of_birth": date(2001, 8, 20),
        "grade_level": "Senior",
        "department_id": dept1_id,
        "enrollment_status": "enrolled",
        "enrollment_date": today - timedelta(days=730),
        "photo_url": None,
        "photo_privacy_enabled": True,
        "sis_id": "SIS-002",
        "last_sis_sync_at": now,
        "is_at_risk": False,
        "attendance_rate": None,
        "created_at": now,
        "updated_at": now,
    }
    store["students"][student3_id] = {
        "id": student3_id,
        "user_id": student_user3_id,
        "student_id_number": "STU-003",
        "first_name": "Carol",
        "last_name": "Davis",
        "email": "cdavis@student.university.edu",
        "date_of_birth": date(2003, 1, 10),
        "grade_level": "Sophomore",
        "department_id": dept2_id,
        "enrollment_status": "enrolled",
        "enrollment_date": today - timedelta(days=180),
        "photo_url": None,
        "photo_privacy_enabled": False,
        "sis_id": "SIS-003",
        "last_sis_sync_at": now,
        "is_at_risk": False,
        "attendance_rate": None,
        "created_at": now,
        "updated_at": now,
    }
    course1_id = str(uuid.uuid4())
    course2_id = str(uuid.uuid4())
    course3_id = str(uuid.uuid4())
    store["courses"][course1_id] = {
        "id": course1_id,
        "course_code": "CS101",
        "name": "Introduction to Programming",
        "description": "Fundamentals of programming using Python",
        "department_id": dept1_id,
        "faculty_id": faculty1_id,
        "term": "Fall 2024",
        "start_date": today - timedelta(days=30),
        "end_date": today + timedelta(days=90),
        "schedule": "MWF 9:00-10:00",
        "location": "Room 101",
        "max_enrollment": 30,
        "current_enrollment": 0,
        "status": "active",
        "attendance_policy": "Attendance is mandatory for all classes",
        "sis_id": "SIS-CS101",
        "created_at": now,
        "updated_at": now,
    }
    store["courses"][course2_id] = {
        "id": course2_id,
        "course_code": "CS201",
        "name": "Data Structures",
        "description": "Advanced data structures and algorithms",
        "department_id": dept1_id,
        "faculty_id": faculty1_id,
        "term": "Fall 2024",
        "start_date": today - timedelta(days=30),
        "end_date": today + timedelta(days=90),
        "schedule": "TTh 10:00-11:30",
        "location": "Room 102",
        "max_enrollment": 25,
        "current_enrollment": 0,
        "status": "active",
        "attendance_policy": "80% attendance required",
        "sis_id": "SIS-CS201",
        "created_at": now,
        "updated_at": now,
    }
    store["courses"][course3_id] = {
        "id": course3_id,
        "course_code": "MATH101",
        "name": "Calculus I",
        "description": "Introduction to differential calculus",
        "department_id": dept2_id,
        "faculty_id": faculty2_id,
        "term": "Fall 2024",
        "start_date": today - timedelta(days=30),
        "end_date": today + timedelta(days=90),
        "schedule": "MWF 11:00-12:00",
        "location": "Room 201",
        "max_enrollment": 35,
        "current_enrollment": 0,
        "status": "active",
        "attendance_policy": "Regular attendance expected",
        "sis_id": "SIS-MATH101",
        "created_at": now,
        "updated_at": now,
    }
    enr1_id = str(uuid.uuid4())
    enr2_id = str(uuid.uuid4())
    enr3_id = str(uuid.uuid4())
    enr4_id = str(uuid.uuid4())
    store["enrollments"][enr1_id] = {
        "id": enr1_id,
        "student_id": student1_id,
        "course_id": course1_id,
        "status": "active",
        "enrollment_date": today - timedelta(days=30),
        "drop_date": None,
        "grade": None,
        "notes": None,
        "sis_id": None,
        "created_at": now,
        "updated_at": now,
    }
    store["enrollments"][enr2_id] = {
        "id": enr2_id,
        "student_id": student1_id,
        "course_id": course3_id,
        "status": "active",
        "enrollment_date": today - timedelta(days=30),
        "drop_date": None,
        "grade": None,
        "notes": None,
        "sis_id": None,
        "created_at": now,
        "updated_at": now,
    }
    store["enrollments"][enr3_id] = {
        "id": enr3_id,
        "student_id": student2_id,
        "course_id": course1_id,
        "status": "active",
        "enrollment_date": today - timedelta(days=30),
        "drop_date": None,
        "grade": None,
        "notes": None,
        "sis_id": None,
        "created_at": now,
        "updated_at": now,
    }
    store["enrollments"][enr4_id] = {
        "id": enr4_id,
        "student_id": student3_id,
        "course_id": course3_id,
        "status": "active",
        "enrollment_date": today - timedelta(days=30),
        "drop_date": None,
        "grade": None,
        "notes": None,
        "sis_id": None,
        "created_at": now,
        "updated_at": now,
    }
    session1_id = str(uuid.uuid4())
    session2_id = str(uuid.uuid4())
    store["attendance_sessions"][session1_id] = {
        "id": session1_id,
        "course_id": course1_id,
        "faculty_id": faculty1_id,
        "session_date": today - timedelta(days=1),
        "start_time": "09:00",
        "end_time": "10:00",
        "status": "submitted",
        "total_students": 0,
        "present_count": 0,
        "absent_count": 0,
        "tardy_count": 0,
        "excused_count": 0,
        "notes": "Regular class session",
        "submitted_at": now - timedelta(hours=12),
        "created_at": now - timedelta(days=1),
        "updated_at": now - timedelta(hours=12),
    }
    store["attendance_sessions"][session2_id] = {
        "id": session2_id,
        "course_id": course1_id,
        "faculty_id": faculty1_id,
        "session_date": today,
        "start_time": "09:00",
        "end_time": "10:00",
        "status": "open",
        "total_students": 0,
        "present_count": 0,
        "absent_count": 0,
        "tardy_count": 0,
        "excused_count": 0,
        "notes": None,
        "submitted_at": None,
        "created_at": now,
        "updated_at": now,
    }
    ar1_id = str(uuid.uuid4())
    ar2_id = str(uuid.uuid4())
    store["attendance_records"][ar1_id] = {
        "id": ar1_id,
        "session_id": session1_id,
        "student_id": student1_id,
        "course_id": course1_id,
        "attendance_date": today - timedelta(days=1),
        "status": "present",
        "marked_at": now - timedelta(days=1),
        "marked_by_id": faculty1_id,
        "notes": None,
        "is_synced_to_sis": False,
        "previous_status": None,
        "can_undo": False,
        "created_at": now - timedelta(days=1),
        "updated_at": now - timedelta(days=1),
    }
    store["attendance_records"][ar2_id] = {
        "id": ar2_id,
        "session_id": session1_id,
        "student_id": student2_id,
        "course_id": course1_id,
        "attendance_date": today - timedelta(days=1),
        "status": "tardy",
        "marked_at": now - timedelta(days=1),
        "marked_by_id": faculty1_id,
        "notes": "Arrived 10 minutes late",
        "is_synced_to_sis": False,
        "previous_status": None,
        "can_undo": False,
        "created_at": now - timedelta(days=1),
        "updated_at": now - timedelta(days=1),
    }
    alert_id = str(uuid.uuid4())
    store["alert_rules"][alert_id] = {
        "id": alert_id,
        "name": "Low Attendance Alert",
        "description": "Alert when student attendance drops below 75%",
        "type": "low_attendance_rate",
        "is_active": True,
        "threshold_value": 75.0,
        "threshold_unit": "percentage",
        "notification_channels": ["in_app", "email"],
        "notify_roles": ["faculty", "administrator"],
        "created_by_id": admin_id,
        "created_at": now,
        "updated_at": now,
    }