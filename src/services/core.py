import uuid
import secrets
import hashlib
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    UserCreateRequest, UserUpdateRequest,
    DepartmentCreateRequest, DepartmentUpdateRequest,
    StudentCreateRequest, StudentUpdateRequest,
    TermCreateRequest, TermUpdateRequest,
    CourseCreateRequest, CourseUpdateRequest,
    ClassSessionCreateRequest, ClassSessionUpdateRequest,
    EnrollmentCreateRequest, EnrollmentUpdateRequest, BulkEnrollmentRequest,
    AttendanceMarkRequest, AttendanceUpdateRequest, BulkAttendanceRequest, AttendanceSubmitRequest,
    OfflineSyncRequest,
    SisIntegrationCreateRequest, SisIntegrationUpdateRequest, SisSyncTriggerRequest,
    ReportGenerateRequest, ReportScheduleCreateRequest, ReportScheduleUpdateRequest,
    AlertRuleCreateRequest, AlertRuleUpdateRequest,
    SystemSettingsUpdateRequest, UserPreferencesUpdateRequest,
)

UNDO_WINDOW_MINUTES = 5
CHRONIC_ABSENCE_THRESHOLD = 80.0
DEFAULT_USER_ID = "00000000-0000-0000-0000-000000000001"


def _paginate(items: list, page: int, page_size: int) -> dict:
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    return {
        "page": page,
        "page_size": page_size,
        "total": total,
        "total_pages": (total + page_size - 1) // page_size if page_size > 0 else 0
    }


def _hash_password(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()


# ==================== AUTH ====================
def login(store: dict[str, Any], email: str, password: str) -> Optional[dict]:
    users = store.get("users", {})
    for user in users.values():
        if user.get("email") == email and user.get("status") == "active":
            if user.get("password_hash") == _hash_password(password):
                access_token = secrets.token_urlsafe(32)
                refresh_token = secrets.token_urlsafe(32)
                user["last_login_at"] = datetime.utcnow()
                store["sessions"][access_token] = {"user_id": user["id"], "created_at": datetime.utcnow()}
                return {
                    "access_token": access_token,
                    "refresh_token": refresh_token,
                    "token_type": "Bearer",
                    "expires_in": 3600,
                    "user": _enrich_user(store, user),
                    "requires_mfa": user.get("mfa_enabled", False)
                }
    return None


def logout(store: dict[str, Any]) -> None:
    pass


def refresh_token(store: dict[str, Any], token: str) -> Optional[dict]:
    access_token = secrets.token_urlsafe(32)
    refresh_token = secrets.token_urlsafe(32)
    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "Bearer",
        "expires_in": 3600,
        "requires_mfa": False
    }


def setup_mfa(store: dict[str, Any]) -> dict:
    secret = secrets.token_hex(16)
    backup_codes = [secrets.token_hex(4) for _ in range(8)]
    store["mfa_setups"]["current"] = {"secret": secret, "backup_codes": backup_codes}
    return {
        "secret": secret,
        "qr_code_url": f"otpauth://totp/SRMS?secret={secret}",
        "backup_codes": backup_codes
    }


def verify_mfa(store: dict[str, Any], code: str) -> Optional[dict]:
    if len(code) == 6:
        return {
            "access_token": secrets.token_urlsafe(32),
            "refresh_token": secrets.token_urlsafe(32),
            "token_type": "Bearer",
            "expires_in": 3600,
            "requires_mfa": False
        }
    return None


# ==================== USERS ====================
def _enrich_user(store: dict[str, Any], user: dict) -> dict:
    enriched = {**user}
    enriched["full_name"] = f"{user.get('first_name', '')} {user.get('last_name', '')}".strip()
    if user.get("department_id"):
        dept = store["departments"].get(user["department_id"])
        enriched["department_name"] = dept.get("name") if dept else None
    else:
        enriched["department_name"] = None
    return enriched


def create_user(store: dict[str, Any], data: UserCreateRequest) -> dict:
    for u in store["users"].values():
        if u.get("email") == data.email:
            return {"error": "Email already exists"}
    if data.department_id and data.department_id not in store["departments"]:
        return {"error": "Department not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "password_hash": _hash_password("default123"),
        "status": "active",
        "mfa_enabled": False,
        "last_login_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["users"][record_id] = record
    return _enrich_user(store, record)


def get_users(store: dict[str, Any], search: str = None, role: str = None, status: str = None,
              department_id: str = None, sort_by: str = "last_name", order: str = "asc",
              page: int = 1, page_size: int = 20) -> dict:
    items = [_enrich_user(store, u) for u in store["users"].values()]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("first_name", "").lower() or
                 search_lower in i.get("last_name", "").lower() or
                 search_lower in i.get("email", "").lower()]
    if role:
        items = [i for i in items if i.get("role") == role]
    if status:
        items = [i for i in items if i.get("status") == status]
    if department_id:
        items = [i for i in items if i.get("department_id") == department_id]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    meta = _paginate(items, page, page_size)
    start = (page - 1) * page_size
    return {"items": items[start:start + page_size], "meta": meta}


def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    user = store["users"].get(user_id)
    return _enrich_user(store, user) if user else None


def update_user(store: dict[str, Any], user_id: str, data: UserUpdateRequest) -> Optional[dict]:
    record = store["users"].get(user_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_user(store, record)


def delete_user(store: dict[str, Any], user_id: str) -> bool:
    if user_id not in store["users"]:
        return False
    store["users"][user_id]["status"] = "inactive"
    store["users"][user_id]["updated_at"] = datetime.utcnow()
    return True


# ==================== DEPARTMENTS ====================
def _enrich_department(store: dict[str, Any], dept: dict) -> dict:
    enriched = {**dept}
    enriched["student_count"] = sum(1 for s in store["students"].values() if s.get("department_id") == dept["id"])
    enriched["course_count"] = sum(1 for c in store["courses"].values() if c.get("department_id") == dept["id"])
    enriched["faculty_count"] = sum(1 for u in store["users"].values() if u.get("department_id") == dept["id"] and u.get("role") == "faculty")
    if dept.get("head_user_id"):
        head = store["users"].get(dept["head_user_id"])
        enriched["head_user_name"] = f"{head.get('first_name', '')} {head.get('last_name', '')}".strip() if head else None
    else:
        enriched["head_user_name"] = None
    return enriched


def create_department(store: dict[str, Any], data: DepartmentCreateRequest) -> dict:
    for d in store["departments"].values():
        if d.get("name") == data.name or d.get("code") == data.code:
            return {"error": "Department name or code already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    store["departments"][record_id] = record
    return _enrich_department(store, record)


def get_departments(store: dict[str, Any], search: str = None, status: str = None,
                    sort_by: str = "name", order: str = "asc",
                    page: int = 1, page_size: int = 20) -> dict:
    items = [_enrich_department(store, d) for d in store["departments"].values()]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower() or
                 search_lower in i.get("code", "").lower()]
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    meta = _paginate(items, page, page_size)
    start = (page - 1) * page_size
    return {"items": items[start:start + page_size], "meta": meta}


def get_department(store: dict[str, Any], dept_id: str) -> Optional[dict]:
    dept = store["departments"].get(dept_id)
    return _enrich_department(store, dept) if dept else None


def update_department(store: dict[str, Any], dept_id: str, data: DepartmentUpdateRequest) -> Optional[dict]:
    record = store["departments"].get(dept_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        if field != "code":
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_department(store, record)


def delete_department(store: dict[str, Any], dept_id: str) -> bool:
    if dept_id not in store["departments"]:
        return False
    del store["departments"][dept_id]
    return True


# ==================== STUDENTS ====================
def _compute_student_attendance_rate(store: dict[str, Any], student_id: str) -> Optional[float]:
    records = [r for r in store["attendance_records"].values() if r.get("student_id") == student_id]
    if not records:
        return None
    present_count = sum(1 for r in records if r.get("status") in ["present", "late", "partial"])
    total = len(records)
    return round((present_count / total) * 100, 2) if total > 0 else 0.0


def _enrich_student(store: dict[str, Any], student: dict) -> dict:
    enriched = {**student}
    enriched["full_name"] = f"{student.get('first_name', '')} {student.get('last_name', '')}".strip()
    if student.get("department_id"):
        dept = store["departments"].get(student["department_id"])
        enriched["department_name"] = dept.get("name") if dept else None
    else:
        enriched["department_name"] = None
    enriched["attendance_rate"] = _compute_student_attendance_rate(store, student["id"])
    enriched["at_risk"] = (enriched["attendance_rate"] is not None and enriched["attendance_rate"] < CHRONIC_ABSENCE_THRESHOLD)
    return enriched


def create_student(store: dict[str, Any], data: StudentCreateRequest) -> dict:
    for s in store["students"].values():
        if s.get("student_id_number") == data.student_id_number:
            return {"error": "Student ID number already exists"}
        if s.get("email") == data.email:
            return {"error": "Email already exists"}
    if data.department_id and data.department_id not in store["departments"]:
        return {"error": "Department not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "active",
        "sis_external_id": None,
        "created_at": now,
        "updated_at": now,
    }
    store["students"][record_id] = record
    return _enrich_student(store, record)


def get_students(store: dict[str, Any], search: str = None, student_id_number: str = None,
                 status: str = None, grade_level: str = None, department_id: str = None,
                 enrollment_year: int = None, at_risk: bool = None,
                 sort_by: str = "last_name", order: str = "asc",
                 page: int = 1, page_size: int = 20) -> dict:
    items = [_enrich_student(store, s) for s in store["students"].values()]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("first_name", "").lower() or
                 search_lower in i.get("last_name", "").lower()]
    if student_id_number:
        items = [i for i in items if i.get("student_id_number") == student_id_number]
    if status:
        items = [i for i in items if i.get("status") == status]
    if grade_level:
        items = [i for i in items if i.get("grade_level") == grade_level]
    if department_id:
        items = [i for i in items if i.get("department_id") == department_id]
    if enrollment_year:
        items = [i for i in items if i.get("enrollment_date") and i["enrollment_date"].year == enrollment_year]
    if at_risk is not None:
        items = [i for i in items if i.get("at_risk") == at_risk]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    meta = _paginate(items, page, page_size)
    start = (page - 1) * page_size
    return {"items": items[start:start + page_size], "meta": meta}


def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    student = store["students"].get(student_id)
    return _enrich_student(store, student) if student else None


def update_student(store: dict[str, Any], student_id: str, data: StudentUpdateRequest) -> Optional[dict]:
    record = store["students"].get(student_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_student(store, record)


def delete_student(store: dict[str, Any], student_id: str) -> bool:
    if student_id not in store["students"]:
        return False
    store["students"][student_id]["status"] = "inactive"
    store["students"][student_id]["updated_at"] = datetime.utcnow()
    return True


def get_student_attendance_history(store: dict[str, Any], student_id: str, course_id: str = None,
                                   start_date: date = None, end_date: date = None, status: str = None,
                                   page: int = 1, page_size: int = 20) -> dict:
    items = [_enrich_attendance_record(store, r) for r in store["attendance_records"].values()
             if r.get("student_id") == student_id]
    
    if course_id:
        items = [i for i in items if i.get("course_id") == course_id]
    if start_date:
        items = [i for i in items if i.get("session_date") and i["session_date"] >= start_date]
    if end_date:
        items = [i for i in items if i.get("session_date") and i["session_date"] <= end_date]
    if status:
        items = [i for i in items if i.get("status") == status]
    
    items.sort(key=lambda i: i.get("marked_at") or datetime.min, reverse=True)
    
    meta = _paginate(items, page, page_size)
    start_idx = (page - 1) * page_size
    return {"items": items[start_idx:start_idx + page_size], "meta": meta}


# ==================== TERMS ====================
def _compute_term_status(term: dict) -> str:
    today = date.today()
    start = term.get("start_date")
    end = term.get("end_date")
    if isinstance(start, datetime):
        start = start.date()
    if isinstance(end, datetime):
        end = end.date()
    if start and end:
        if today < start:
            return "upcoming"
        elif today > end:
            return "completed"
        else:
            return "active"
    return "upcoming"


def _enrich_term(store: dict[str, Any], term: dict) -> dict:
    enriched = {**term}
    enriched["status"] = _compute_term_status(term)
    enriched["course_count"] = sum(1 for c in store["courses"].values() if c.get("term_id") == term["id"])
    return enriched


def create_term(store: dict[str, Any], data: TermCreateRequest) -> dict:
    if data.end_date <= data.start_date:
        return {"error": "End date must be after start date"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "upcoming",
        "created_at": now,
        "updated_at": now,
    }
    store["terms"][record_id] = record
    return _enrich_term(store, record)


def get_terms(store: dict[str, Any], search: str = None, status: str = None, academic_year: str = None,
              sort_by: str = "start_date", order: str = "desc",
              page: int = 1, page_size: int = 20) -> dict:
    items = [_enrich_term(store, t) for t in store["terms"].values()]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower()]
    if status:
        items = [i for i in items if i.get("status") == status]
    if academic_year:
        items = [i for i in items if i.get("academic_year") == academic_year]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    meta = _paginate(items, page, page_size)
    start_idx = (page - 1) * page_size
    return {"items": items[start_idx:start_idx + page_size], "meta": meta}


def get_term(store: dict[str, Any], term_id: str) -> Optional[dict]:
    term = store["terms"].get(term_id)
    return _enrich_term(store, term) if term else None


def update_term(store: dict[str, Any], term_id: str, data: TermUpdateRequest) -> Optional[dict]:
    record = store["terms"].get(term_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_term(store, record)


def delete_term(store: dict[str, Any], term_id: str) -> bool:
    if term_id not in store["terms"]:
        return False
    del store["terms"][term_id]
    return True


# ==================== COURSES ====================
def _enrich_course(store: dict[str, Any], course: dict) -> dict:
    enriched = {**course}
    if course.get("department_id"):
        dept = store["departments"].get(course["department_id"])
        enriched["department_name"] = dept.get("name") if dept else None
    else:
        enriched["department_name"] = None
    
    if course.get("term_id"):
        term = store["terms"].get(course["term_id"])
        enriched["term_name"] = term.get("name") if term else None
    else:
        enriched["term_name"] = None
    
    if course.get("instructor_id"):
        instructor = store["users"].get(course["instructor_id"])
        enriched["instructor_name"] = f"{instructor.get('first_name', '')} {instructor.get('last_name', '')}".strip() if instructor else None
    else:
        enriched["instructor_name"] = None
    
    enrollments = [e for e in store["enrollments"].values() if e.get("course_id") == course["id"] and e.get("status") == "enrolled"]
    enriched["current_enrollment"] = len(enrollments)
    
    sessions = [s for s in store["class_sessions"].values() if s.get("course_id") == course["id"]]
    attendance = [r for r in store["attendance_records"].values() 
                  if any(s["id"] == r.get("session_id") for s in sessions)]
    if attendance:
        present = sum(1 for r in attendance if r.get("status") in ["present", "late", "partial"])
        enriched["attendance_rate"] = round((present / len(attendance)) * 100, 2)
    else:
        enriched["attendance_rate"] = None
    
    return enriched


def create_course(store: dict[str, Any], data: CourseCreateRequest) -> dict:
    if data.term_id not in store["terms"]:
        return {"error": "Term not found"}
    if data.instructor_id:
        instructor = store["users"].get(data.instructor_id)
        if not instructor:
            return {"error": "Instructor not found"}
        if instructor.get("role") != "faculty":
            return {"error": "Instructor must have faculty role"}
    if data.department_id and data.department_id not in store["departments"]:
        return {"error": "Department not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "active",
        "sis_external_id": None,
        "created_at": now,
        "updated_at": now,
    }
    store["courses"][record_id] = record
    return _enrich_course(store, record)


def get_courses(store: dict[str, Any], search: str = None, course_code: str = None,
                department_id: str = None, instructor_id: str = None, term_id: str = None,
                status: str = None, sort_by: str = "course_name", order: str = "asc",
                page: int = 1, page_size: int = 20) -> dict:
    items = [_enrich_course(store, c) for c in store["courses"].values()]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("course_name", "").lower() or
                 search_lower in i.get("course_code", "").lower()]
    if course_code:
        items = [i for i in items if i.get("course_code") == course_code]
    if department_id:
        items = [i for i in items if i.get("department_id") == department_id]
    if instructor_id:
        items = [i for i in items if i.get("instructor_id") == instructor_id]
    if term_id:
        items = [i for i in items if i.get("term_id") == term_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    meta = _paginate(items, page, page_size)
    start_idx = (page - 1) * page_size
    return {"items": items[start_idx:start_idx + page_size], "meta": meta}


def get_course(store: dict[str, Any], course_id: str) -> Optional[dict]:
    course = store["courses"].get(course_id)
    return _enrich_course(store, course) if course else None


def update_course(store: dict[str, Any], course_id: str, data: CourseUpdateRequest) -> Optional[dict]:
    record = store["courses"].get(course_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_course(store, record)


def delete_course(store: dict[str, Any], course_id: str) -> bool:
    if course_id not in store["courses"]:
        return False
    to_delete_enrollments = [e_id for e_id, e in store["enrollments"].items() if e.get("course_id") == course_id]
    for e_id in to_delete_enrollments:
        del store["enrollments"][e_id]
    to_delete_sessions = [s_id for s_id, s in store["class_sessions"].items() if s.get("course_id") == course_id]
    for s_id in to_delete_sessions:
        del store["class_sessions"][s_id]
    del store["courses"][course_id]
    return True


def get_course_roster(store: dict[str, Any], course_id: str, search: str = None, enrollment_status: str = None) -> Optional[dict]:
    course = store["courses"].get(course_id)
    if not course:
        return None
    
    enrollments = [e for e in store["enrollments"].values() if e.get("course_id") == course_id]
    if enrollment_status:
        enrollments = [e for e in enrollments if e.get("status") == enrollment_status]
    
    students = []
    for e in enrollments:
        student = store["students"].get(e.get("student_id"))
        if student:
            if search:
                search_lower = search.lower()
                if search_lower not in student.get("first_name", "").lower() and search_lower not in student.get("last_name", "").lower():
                    continue
            students.append({
                "student": _enrich_student(store, student),
                "enrollment_id": e["id"],
                "enrollment_status": e.get("status"),
                "enrolled_at": e.get("enrolled_at")
            })
    
    return {
        "course": _enrich_course(store, course),
        "students": students,
        "total_students": len(students)
    }


def get_course_sessions(store: dict[str, Any], course_id: str, start_date: date = None, end_date: date = None,
                        page: int = 1, page_size: int = 20) -> dict:
    items = [_enrich_class_session(store, s) for s in store["class_sessions"].values() if s.get("course_id") == course_id]
    
    if start_date:
        items = [i for i in items if i.get("session_date") and i["session_date"] >= start_date]
    if end_date:
        items = [i for i in items if i.get("session_date") and i["session_date"] <= end_date]
    
    items.sort(key=lambda i: i.get("session_date") or date.min, reverse=True)
    
    meta = _paginate(items, page, page_size)
    start_idx = (page - 1) * page_size
    return {"items": items[start_idx:start_idx + page_size], "meta": meta}


# ==================== CLASS SESSIONS ====================
def _enrich_class_session(store: dict[str, Any], session: dict) -> dict:
    enriched = {**session}
    course = store["courses"].get(session.get("course_id"))
    if course:
        enriched["course_code"] = course.get("course_code")
        enriched["course_name"] = course.get("course_name")
    else:
        enriched["course_code"] = None
        enriched["course_name"] = None
    
    attendance = [r for r in store["attendance_records"].values() if r.get("session_id") == session["id"]]
    enriched["present_count"] = sum(1 for r in attendance if r.get("status") in ["present", "late", "partial"])
    enriched["absent_count"] = sum(1 for r in attendance if r.get("status") == "absent")
    
    enrollments = [e for e in store["enrollments"].values() if e.get("course_id") == session.get("course_id") and e.get("status") == "enrolled"]
    enriched["total_students"] = len(enrollments)
    
    return enriched


def create_class_session(store: dict[str, Any], course_id: str, data: ClassSessionCreateRequest) -> dict:
    if data.end_time <= data.start_time:
        return {"error": "End time must be after start time"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "course_id": course_id,
        **data.model_dump(),
        "status": "scheduled",
        "attendance_submitted": False,
        "attendance_submitted_at": None,
        "attendance_submitted_by_id": None,
        "created_at": now,
        "updated_at": now,
    }
    store["class_sessions"][record_id] = record
    return _enrich_class_session(store, record)


def get_class_session(store: dict[str, Any], session_id: str) -> Optional[dict]:
    session = store["class_sessions"].get(session_id)
    return _enrich_class_session(store, session) if session else None


def update_class_session(store: dict[str, Any], session_id: str, data: ClassSessionUpdateRequest) -> Optional[dict]:
    record = store["class_sessions"].get(session_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_class_session(store, record)


def delete_class_session(store: dict[str, Any], session_id: str) -> bool:
    if session_id not in store["class_sessions"]:
        return False
    to_delete = [r_id for r_id, r in store["attendance_records"].items() if r.get("session_id") == session_id]
    for r_id in to_delete:
        del store["attendance_records"][r_id]
    del store["class_sessions"][session_id]
    return True


def get_session_attendance(store: dict[str, Any], session_id: str, status: str = None) -> Optional[dict]:
    session = store["class_sessions"].get(session_id)
    if not session:
        return None
    
    records = [_enrich_attendance_record(store, r) for r in store["attendance_records"].values() if r.get("session_id") == session_id]
    if status:
        records = [r for r in records if r.get("status") == status]
    
    summary = {
        "present": sum(1 for r in records if r.get("status") == "present"),
        "absent": sum(1 for r in records if r.get("status") == "absent"),
        "late": sum(1 for r in records if r.get("status") == "late"),
        "excused": sum(1 for r in records if r.get("status") == "excused"),
        "partial": sum(1 for r in records if r.get("status") == "partial"),
        "not_marked": sum(1 for r in records if r.get("status") == "not_marked"),
        "total": len(records),
        "attendance_rate": 0.0
    }
    if summary["total"] > 0:
        present_count = summary["present"] + summary["late"] + summary["partial"]
        summary["attendance_rate"] = round((present_count / summary["total"]) * 100, 2)
    
    return {
        "session": _enrich_class_session(store, session),
        "attendance_records": records,
        "summary": summary
    }


# ==================== ENROLLMENTS ====================
def _enrich_enrollment(store: dict[str, Any], enrollment: dict) -> dict:
    enriched = {**enrollment}
    student = store["students"].get(enrollment.get("student_id"))
    if student:
        enriched["student_name"] = f"{student.get('first_name', '')} {student.get('last_name', '')}".strip()
        enriched["student_id_number"] = student.get("student_id_number")
    else:
        enriched["student_name"] = None
        enriched["student_id_number"] = None
    
    course = store["courses"].get(enrollment.get("course_id"))
    if course:
        enriched["course_code"] = course.get("course_code")
        enriched["course_name"] = course.get("course_name")
    else:
        enriched["course_code"] = None
        enriched["course_name"] = None
    
    sessions = [s for s in store["class_sessions"].values() if s.get("course_id") == enrollment.get("course_id")]
    session_ids = [s["id"] for s in sessions]
    attendance = [r for r in store["attendance_records"].values() 
                  if r.get("student_id") == enrollment.get("student_id") and r.get("session_id") in session_ids]
    if attendance:
        present = sum(1 for r in attendance if r.get("status") in ["present", "late", "partial"])
        enriched["attendance_rate"] = round((present / len(attendance)) * 100, 2)
    else:
        enriched["attendance_rate"] = None
    
    return enriched


def create_enrollment(store: dict[str, Any], data: EnrollmentCreateRequest) -> dict:
    if data.student_id not in store["students"]:
        return {"error": "Student not found"}
    if data.course_id not in store["courses"]:
        return {"error": "Course not found"}
    
    for e in store["enrollments"].values():
        if e.get("student_id") == data.student_id and e.get("course_id") == data.course_id:
            return {"error": "Student already enrolled in this course"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "enrolled",
        "enrolled_at": now,
        "dropped_at": None,
        "sis_external_id": None,
        "created_at": now,
        "updated_at": now,
    }
    store["enrollments"][record_id] = record
    return _enrich_enrollment(store, record)


def get_enrollments(store: dict[str, Any], student_id: str = None, course_id: str = None,
                    term_id: str = None, status: str = None, sort_by: str = "enrolled_at",
                    order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    items = [_enrich_enrollment(store, e) for e in store["enrollments"].values()]
    
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    if course_id:
        items = [i for i in items if i.get("course_id") == course_id]
    if term_id:
        course_ids = [c["id"] for c in store["courses"].values() if c.get("term_id") == term_id]
        items = [i for i in items if i.get("course_id") in course_ids]
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    meta = _paginate(items, page, page_size)
    start_idx = (page - 1) * page_size
    return {"items": items[start_idx:start_idx + page_size], "meta": meta}


def get_enrollment(store: dict[str, Any], enrollment_id: str) -> Optional[dict]:
    enrollment = store["enrollments"].get(enrollment_id)
    return _enrich_enrollment(store, enrollment) if enrollment else None


def update_enrollment(store: dict[str, Any], enrollment_id: str, data: EnrollmentUpdateRequest) -> Optional[dict]:
    record = store["enrollments"].get(enrollment_id)
    if not record:
        return None
    if data.status and data.status == "dropped" and record.get("status") != "dropped":
        record["dropped_at"] = datetime.utcnow()
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_enrollment(store, record)


def delete_enrollment(store: dict[str, Any], enrollment_id: str) -> bool:
    if enrollment_id not in store["enrollments"]:
        return False
    del store["enrollments"][enrollment_id]
    return True


def bulk_enroll_students(store: dict[str, Any], data: BulkEnrollmentRequest) -> dict:
    operation_id = str(uuid.uuid4())
    now = datetime.utcnow()
    success_count = 0
    failure_count = 0
    errors = []
    
    for idx, student_id in enumerate(data.student_ids):
        from src.schemas import EnrollmentCreateRequest
        result = create_enrollment(store, EnrollmentCreateRequest(student_id=student_id, course_id=data.course_id))
        if result.get("error"):
            failure_count += 1
            errors.append({"index": idx, "entity_id": student_id, "error_message": result["error"]})
        else:
            success_count += 1
    
    return {
        "operation_id": operation_id,
        "total_count": len(data.student_ids),
        "success_count": success_count,
        "failure_count": failure_count,
        "errors": errors,
        "created_at": now
    }


# ==================== ATTENDANCE ====================
def _enrich_attendance_record(store: dict[str, Any], record: dict) -> dict:
    enriched = {**record}
    session = store["class_sessions"].get(record.get("session_id"))
    if session:
        enriched["session_date"] = session.get("session_date")
        course = store["courses"].get(session.get("course_id"))
        if course:
            enriched["course_id"] = course["id"]
            enriched["course_code"] = course.get("course_code")
            enriched["course_name"] = course.get("course_name")
        else:
            enriched["course_id"] = None
            enriched["course_code"] = None
            enriched["course_name"] = None
    else:
        enriched["session_date"] = None
        enriched["course_id"] = None
        enriched["course_code"] = None
        enriched["course_name"] = None
    
    student = store["students"].get(record.get("student_id"))
    if student:
        enriched["student_name"] = f"{student.get('first_name', '')} {student.get('last_name', '')}".strip()
        enriched["student_id_number"] = student.get("student_id_number")
        enriched["student_photo_url"] = student.get("photo_url")
    else:
        enriched["student_name"] = None
        enriched["student_id_number"] = None
        enriched["student_photo_url"] = None
    
    marker = store["users"].get(record.get("marked_by_id"))
    if marker:
        enriched["marked_by_name"] = f"{marker.get('first_name', '')} {marker.get('last_name', '')}".strip()
    else:
        enriched["marked_by_name"] = None
    
    marked_at = record.get("marked_at")
    if marked_at:
        undo_deadline = marked_at + timedelta(minutes=UNDO_WINDOW_MINUTES)
        enriched["undo_deadline"] = undo_deadline
        enriched["can_undo"] = datetime.utcnow() < undo_deadline
    else:
        enriched["undo_deadline"] = None
        enriched["can_undo"] = False
    
    return enriched


def mark_attendance(store: dict[str, Any], data: AttendanceMarkRequest) -> dict:
    if data.session_id not in store["class_sessions"]:
        return {"error": "Session not found"}
    if data.student_id not in store["students"]:
        return {"error": "Student not found"}
    
    session = store["class_sessions"][data.session_id]
    course_id = session.get("course_id")
    enrolled = any(e for e in store["enrollments"].values() 
                   if e.get("student_id") == data.student_id and e.get("course_id") == course_id and e.get("status") == "enrolled")
    if not enrolled:
        return {"error": "Student not enrolled in this course"}
    
    existing = None
    for r in store["attendance_records"].values():
        if r.get("session_id") == data.session_id and r.get("student_id") == data.student_id:
            existing = r
            break
    
    now = datetime.utcnow()
    if existing:
        existing["status"] = data.status
        existing["notes"] = data.notes
        existing["arrival_time"] = data.arrival_time
        existing["departure_time"] = data.departure_time
        existing["marked_at"] = now
        existing["updated_at"] = now
        existing["modification_count"] = existing.get("modification_count", 0) + 1
        return _enrich_attendance_record(store, existing)
    else:
        record_id = str(uuid.uuid4())
        record = {
            "id": record_id,
            **data.model_dump(),
            "marked_by_id": DEFAULT_USER_ID,
            "marked_at": now,
            "is_offline_sync": False,
            "offline_device_id": None,
            "modification_count": 0,
            "created_at": now,
            "updated_at": now,
        }
        store["attendance_records"][record_id] = record
        return _enrich_attendance_record(store, record)


def get_attendance_records(store: dict[str, Any], student_id: str = None, course_id: str = None,
                           session_id: str = None, status: str = None, start_date: date = None,
                           end_date: date = None, marked_by: str = None, sort_by: str = "marked_at",
                           order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    items = [_enrich_attendance_record(store, r) for r in store["attendance_records"].values()]
    
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    if course_id:
        items = [i for i in items if i.get("course_id") == course_id]
    if session_id:
        items = [i for i in items if i.get("session_id") == session_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    if start_date:
        items = [i for i in items if i.get("session_date") and i["session_date"] >= start_date]
    if end_date:
        items = [i for i in items if i.get("session_date") and i["session_date"] <= end_date]
    if marked_by:
        items = [i for i in items if i.get("marked_by_id") == marked_by]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    meta = _paginate(items, page, page_size)
    start_idx = (page - 1) * page_size
    return {"items": items[start_idx:start_idx + page_size], "meta": meta}


def get_attendance_record(store: dict[str, Any], attendance_id: str) -> Optional[dict]:
    record = store["attendance_records"].get(attendance_id)
    return _enrich_attendance_record(store, record) if record else None


def update_attendance(store: dict[str, Any], attendance_id: str, data: AttendanceUpdateRequest) -> Optional[dict]:
    record = store["attendance_records"].get(attendance_id)
    if not record:
        return None
    
    log_id = str(uuid.uuid4())
    log_entry = {
        "id": log_id,
        "attendance_record_id": attendance_id,
        "previous_status": record.get("status"),
        "new_status": data.status if data.status else record.get("status"),
        "modification_reason": data.modification_reason,
        "modified_by_id": DEFAULT_USER_ID,
        "modified_at": datetime.utcnow()
    }
    store["attendance_modification_logs"][log_id] = log_entry
    
    for field, value in data.model_dump(exclude_unset=True).items():
        if field != "modification_reason":
            record[field] = value
    record["modification_count"] = record.get("modification_count", 0) + 1
    record["updated_at"] = datetime.utcnow()
    return _enrich_attendance_record(store, record)


def undo_attendance(store: dict[str, Any], attendance_id: str, reason: str) -> Optional[dict]:
    record = store["attendance_records"].get(attendance_id)
    if not record:
        return None
    
    marked_at = record.get("marked_at")
    if marked_at:
        undo_deadline = marked_at + timedelta(minutes=UNDO_WINDOW_MINUTES)
        if datetime.utcnow() > undo_deadline:
            return {"error": "Undo window has expired"}
    
    log_id = str(uuid.uuid4())
    log_entry = {
        "id": log_id,
        "attendance_record_id": attendance_id,
        "previous_status": record.get("status"),
        "new_status": "not_marked",
        "modification_reason": reason,
        "modified_by_id": DEFAULT_USER_ID,
        "modified_at": datetime.utcnow()
    }
    store["attendance_modification_logs"][log_id] = log_entry
    
    record["status"] = "not_marked"
    record["modification_count"] = record.get("modification_count", 0) + 1
    record["updated_at"] = datetime.utcnow()
    return _enrich_attendance_record(store, record)


def bulk_mark_attendance(store: dict[str, Any], data: BulkAttendanceRequest) -> dict:
    operation_id = str(uuid.uuid4())
    now = datetime.utcnow()
    success_count = 0
    failure_count = 0
    errors = []
    
    for idx, rec in enumerate(data.records):
        from src.schemas import AttendanceMarkRequest
        result = mark_attendance(store, AttendanceMarkRequest(
            session_id=data.session_id,
            student_id=rec.student_id,
            status=rec.status,
            notes=rec.notes
        ))
        if result.get("error"):
            failure_count += 1
            errors.append({"index": idx, "entity_id": rec.student_id, "error_message": result["error"]})
        else:
            success_count += 1
    
    return {
        "operation_id": operation_id,
        "total_count": len(data.records),
        "success_count": success_count,
        "failure_count": failure_count,
        "errors": errors,
        "created_at": now
    }


def submit_attendance(store: dict[str, Any], data: AttendanceSubmitRequest) -> dict:
    session = store["class_sessions"].get(data.session_id)
    if not session:
        return {"error": "Session not found"}
    
    now = datetime.utcnow()
    
    if data.confirm_unmarked_as_absent:
        course_id = session.get("course_id")
        enrollments = [e for e in store["enrollments"].values() 
                       if e.get("course_id") == course_id and e.get("status") == "enrolled"]
        marked_students = {r.get("student_id") for r in store["attendance_records"].values() 
                          if r.get("session_id") == data.session_id}
        
        for e in enrollments:
            if e.get("student_id") not in marked_students:
                record_id = str(uuid.uuid4())
                record = {
                    "id": record_id,
                    "session_id": data.session_id,
                    "student_id": e.get("student_id"),
                    "status": "absent",
                    "notes": "Marked absent on submission",
                    "marked_by_id": DEFAULT_USER_ID,
                    "marked_at": now,
                    "is_offline_sync": False,
                    "modification_count": 0,
                    "created_at": now,
                    "updated_at": now,
                }
                store["attendance_records"][record_id] = record
    
    session["attendance_submitted"] = True
    session["attendance_submitted_at"] = now
    session["attendance_submitted_by_id"] = DEFAULT_USER_ID
    session["updated_at"] = now
    
    records = [r for r in store["attendance_records"].values() if r.get("session_id") == data.session_id]
    summary = {
        "present": sum(1 for r in records if r.get("status") == "present"),
        "absent": sum(1 for r in records if r.get("status") == "absent"),
        "late": sum(1 for r in records if r.get("status") == "late"),
        "excused": sum(1 for r in records if r.get("status") == "excused"),
        "partial": sum(1 for r in records if r.get("status") == "partial"),
        "total": len(records)
    }
    
    return {
        "session_id": data.session_id,
        "submitted_at": now,
        "summary": summary
    }


# ==================== OFFLINE SYNC ====================
def get_pending_sync_items(store: dict[str, Any], device_id: str, status: str = None,
                           page: int = 1, page_size: int = 20) -> dict:
    items = [i for i in store["offline_sync_queue"].values() if i.get("device_id") == device_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    meta = _paginate(items, page, page_size)
    start_idx = (page - 1) * page_size
    return {"items": items[start_idx:start_idx + page_size], "meta": meta}


def sync_offline_data(store: dict[str, Any], data: OfflineSyncRequest) -> dict:
    sync_id = str(uuid.uuid4())
    now = datetime.utcnow()
    synced_count = 0
    conflict_count = 0
    failed_count = 0
    results = []
    
    for rec in data.records:
        existing = None
        for r in store["attendance_records"].values():
            if r.get("session_id") == rec.session_id and r.get("student_id") == rec.student_id:
                existing = r
                break
        
        if existing and existing.get("marked_at"):
            if (now - existing["marked_at"]).total_seconds() < 3600:
                conflict_count += 1
                results.append({
                    "local_id": rec.local_id,
                    "server_id": existing["id"],
                    "status": "conflict",
                    "conflict_resolution": "server_wins",
                    "error_message": None
                })
                continue
        
        record_id = str(uuid.uuid4()) if not existing else existing["id"]
        record = {
            "id": record_id,
            "session_id": rec.session_id,
            "student_id": rec.student_id,
            "status": rec.status,
            "notes": rec.notes,
            "marked_by_id": DEFAULT_USER_ID,
            "marked_at": rec.marked_at,
            "is_offline_sync": True,
            "offline_device_id": data.device_id,
            "modification_count": 0,
            "created_at": now,
            "updated_at": now,
        }
        store["attendance_records"][record_id] = record
        synced_count += 1
        results.append({
            "local_id": rec.local_id,
            "server_id": record_id,
            "status": "synced",
            "conflict_resolution": None,
            "error_message": None
        })
    
    return {
        "sync_id": sync_id,
        "synced_count": synced_count,
        "conflict_count": conflict_count,
        "failed_count": failed_count,
        "results": results,
        "synced_at": now
    }


# ==================== SIS INTEGRATIONS ====================
def create_sis_integration(store: dict[str, Any], data: SisIntegrationCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "provider": data.provider,
        "api_base_url": data.api_base_url,
        "api_key_encrypted": data.api_key,
        "client_id": data.client_id,
        "client_secret_encrypted": data.client_secret,
        "sync_frequency_minutes": data.sync_frequency_minutes,
        "enabled_sync_types": data.enabled_sync_types,
        "field_mappings": data.field_mappings,
        "status": "inactive",
        "last_sync_at": None,
        "last_sync_status": None,
        "last_error_message": None,
        "next_scheduled_sync": None,
        "total_synced_students": 0,
        "total_synced_courses": 0,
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
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    meta = _paginate(items, page, page_size)
    start_idx = (page - 1) * page_size
    return {"items": items[start_idx:start_idx + page_size], "meta": meta}


def get_sis_integration(store: dict[str, Any], integration_id: str) -> Optional[dict]:
    return store["sis_integrations"].get(integration_id)


def update_sis_integration(store: dict[str, Any], integration_id: str, data: SisIntegrationUpdateRequest) -> Optional[dict]:
    record = store["sis_integrations"].get(integration_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        if field == "api_key":
            record["api_key_encrypted"] = value
        elif field == "client_secret":
            record["client_secret_encrypted"] = value
        else:
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_sis_integration(store: dict[str, Any], integration_id: str) -> bool:
    if integration_id not in store["sis_integrations"]:
        return False
    del store["sis_integrations"][integration_id]
    return True


def trigger_sis_sync(store: dict[str, Any], integration_id: str, data: SisSyncTriggerRequest) -> Optional[dict]:
    integration = store["sis_integrations"].get(integration_id)
    if not integration:
        return None
    
    job_id = str(uuid.uuid4())
    now = datetime.utcnow()
    job = {
        "id": job_id,
        "integration_id": integration_id,
        "integration_name": integration.get("name"),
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
        "triggered_by_id": DEFAULT_USER_ID,
        "created_at": now,
    }
    store["sis_sync_jobs"][job_id] = job
    return job


def test_sis_connection(store: dict[str, Any], integration_id: str) -> Optional[dict]:
    integration = store["sis_integrations"].get(integration_id)
    if not integration:
        return None
    
    return {
        "success": True,
        "message": "Connection successful",
        "response_time_ms": 150,
        "api_version": "v2.1",
        "tested_at": datetime.utcnow()
    }


def get_sis_sync_jobs(store: dict[str, Any], integration_id: str = None, status: str = None,
                      sync_type: str = None, start_date: date = None, end_date: date = None,
                      sort_by: str = "started_at", order: str = "desc",
                      page: int = 1, page_size: int = 20) -> dict:
    items = list(store["sis_sync_jobs"].values())
    
    if integration_id:
        items = [i for i in items if i.get("integration_id") == integration_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    if sync_type:
        items = [i for i in items if i.get("sync_type") == sync_type]
    if start_date:
        items = [i for i in items if i.get("created_at") and i["created_at"].date() >= start_date]
    if end_date:
        items = [i for i in items if i.get("created_at") and i["created_at"].date() <= end_date]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    meta = _paginate(items, page, page_size)
    start_idx = (page - 1) * page_size
    return {"items": items[start_idx:start_idx + page_size], "meta": meta}


def get_sis_sync_job(store: dict[str, Any], job_id: str) -> Optional[dict]:
    return store["sis_sync_jobs"].get(job_id)


def cancel_sis_sync_job(store: dict[str, Any], job_id: str) -> Optional[dict]:
    job = store["sis_sync_jobs"].get(job_id)
    if not job:
        return None
    if job.get("status") not in ["pending", "running"]:
        return {"error": "Job cannot be cancelled"}
    job["status"] = "cancelled"
    return job


# ==================== REPORTS ====================
def generate_report(store: dict[str, Any], data: ReportGenerateRequest) -> dict:
    report_id = str(uuid.uuid4())
    now = datetime.utcnow()
    report = {
        "id": report_id,
        "report_type": data.report_type,
        "format": data.format,
        "status": "completed",
        "parameters": data.model_dump(),
        "file_name": f"{data.report_type}_{now.strftime('%Y%m%d')}.{data.format}",
        "file_path": f"/reports/{report_id}",
        "file_size_bytes": 12345,
        "generated_by_id": DEFAULT_USER_ID,
        "generated_by_name": "System Admin",
        "error_message": None,
        "completed_at": now,
        "expires_at": now + timedelta(days=7),
        "created_at": now,
    }
    store["reports"][report_id] = report
    return report


def get_reports(store: dict[str, Any], report_type: str = None, status: str = None,
                start_date: date = None, end_date: date = None, sort_by: str = "created_at",
                order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store["reports"].values())
    
    if report_type:
        items = [i for i in items if i.get("report_type") == report_type]
    if status:
        items = [i for i in items if i.get("status") == status]
    if start_date:
        items = [i for i in items if i.get("created_at") and i["created_at"].date() >= start_date]
    if end_date:
        items = [i for i in items if i.get("created_at") and i["created_at"].date() <= end_date]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    meta = _paginate(items, page, page_size)
    start_idx = (page - 1) * page_size
    return {"items": items[start_idx:start_idx + page_size], "meta": meta}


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
        "download_url": f"/api/v1/reports/{report_id}/file",
        "expires_at": now + timedelta(hours=1),
        "file_name": report.get("file_name", "report"),
        "file_size_bytes": report.get("file_size_bytes", 0)
    }


def create_report_schedule(store: dict[str, Any], data: ReportScheduleCreateRequest) -> dict:
    schedule_id = str(uuid.uuid4())
    now = datetime.utcnow()
    schedule = {
        "id": schedule_id,
        **data.model_dump(),
        "is_active": True,
        "last_run_at": None,
        "next_run_at": now + timedelta(days=1),
        "created_by_id": DEFAULT_USER_ID,
        "created_at": now,
        "updated_at": now,
    }
    store["report_schedules"][schedule_id] = schedule
    return schedule


def get_report_schedules(store: dict[str, Any], report_type: str = None, frequency: str = None,
                         is_active: bool = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["report_schedules"].values())
    
    if report_type:
        items = [i for i in items if i.get("report_type") == report_type]
    if frequency:
        items = [i for i in items if i.get("frequency") == frequency]
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    meta = _paginate(items, page, page_size)
    start_idx = (page - 1) * page_size
    return {"items": items[start_idx:start_idx + page_size], "meta": meta}


def get_report_schedule(store: dict[str, Any], schedule_id: str) -> Optional[dict]:
    return store["report_schedules"].get(schedule_id)


def update_report_schedule(store: dict[str, Any], schedule_id: str, data: ReportScheduleUpdateRequest) -> Optional[dict]:
    record = store["report_schedules"].get(schedule_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_report_schedule(store: dict[str, Any], schedule_id: str) -> bool:
    if schedule_id not in store["report_schedules"]:
        return False
    del store["report_schedules"][schedule_id]
    return True


# ==================== DASHBOARD ====================
def get_dashboard_overview(store: dict[str, Any], term_id: str = None, department_id: str = None,
                           date_range: str = "this_week", start_date: date = None, end_date: date = None) -> dict:
    today = date.today()
    if date_range == "today":
        period_start = today
        period_end = today
    elif date_range == "this_week":
        period_start = today - timedelta(days=today.weekday())
        period_end = today
    elif date_range == "this_month":
        period_start = today.replace(day=1)
        period_end = today
    elif date_range == "custom" and start_date and end_date:
        period_start = start_date
        period_end = end_date
    else:
        period_start = today - timedelta(days=7)
        period_end = today
    
    students = list(store["students"].values())
    if department_id:
        students = [s for s in students if s.get("department_id") == department_id]
    
    courses = list(store["courses"].values())
    if term_id:
        courses = [c for c in courses if c.get("term_id") == term_id]
    if department_id:
        courses = [c for c in courses if c.get("department_id") == department_id]
    
    sessions = [s for s in store["class_sessions"].values() if s.get("session_date") == today]
    if term_id:
        course_ids = [c["id"] for c in courses]
        sessions = [s for s in sessions if s.get("course_id") in course_ids]
    
    all_attendance = list(store["attendance_records"].values())
    if all_attendance:
        present = sum(1 for r in all_attendance if r.get("status") in ["present", "late", "partial"])
        overall_rate = round((present / len(all_attendance)) * 100, 2)
    else:
        overall_rate = 0.0
    
    at_risk_count = sum(1 for s in students if _compute_student_attendance_rate(store, s["id"]) is not None and _compute_student_attendance_rate(store, s["id"]) < CHRONIC_ABSENCE_THRESHOLD)
    
    pending = sum(1 for s in store["class_sessions"].values() if not s.get("attendance_submitted") and s.get("session_date") and s["session_date"] <= today)
    
    return {
        "total_students": len(students),
        "total_courses": len(courses),
        "active_sessions_today": len(sessions),
        "overall_attendance_rate": overall_rate,
        "attendance_rate_trend": 0.0,
        "at_risk_students_count": at_risk_count,
        "chronic_absenteeism_rate": round((at_risk_count / len(students)) * 100, 2) if students else 0.0,
        "pending_attendance_submissions": pending,
        "recent_sync_status": "none",
        "period_start": period_start,
        "period_end": period_end
    }


def get_attendance_trends(store: dict[str, Any], term_id: str = None, department_id: str = None,
                          course_id: str = None, granularity: str = "daily",
                          start_date: date = None, end_date: date = None) -> dict:
    data_points = []
    current = start_date
    
    while current <= end_date:
        sessions = [s for s in store["class_sessions"].values() if s.get("session_date") == current]
        if course_id:
            sessions = [s for s in sessions if s.get("course_id") == course_id]
        
        session_ids = [s["id"] for s in sessions]
        records = [r for r in store["attendance_records"].values() if r.get("session_id") in session_ids]
        
        present = sum(1 for r in records if r.get("status") in ["present", "late", "partial"])
        absent = sum(1 for r in records if r.get("status") == "absent")
        total = len(records)
        rate = round((present / total) * 100, 2) if total > 0 else 0.0
        
        data_points.append({
            "date": current,
            "attendance_rate": rate,
            "present_count": present,
            "absent_count": absent,
            "total_count": total
        })
        current += timedelta(days=1)
    
    rates = [d["attendance_rate"] for d in data_points if d["total_count"] > 0]
    
    return {
        "data_points": data_points,
        "average_rate": round(sum(rates) / len(rates), 2) if rates else 0.0,
        "min_rate": min(rates) if rates else 0.0,
        "max_rate": max(rates) if rates else 0.0,
        "granularity": granularity
    }


def get_at_risk_students(store: dict[str, Any], term_id: str = None, department_id: str = None,
                         threshold: float = 80.0, sort_by: str = "attendance_rate",
                         order: str = "asc", page: int = 1, page_size: int = 20) -> dict:
    students = [_enrich_student(store, s) for s in store["students"].values()]
    
    if department_id:
        students = [s for s in students if s.get("department_id") == department_id]
    
    at_risk = []
    for student in students:
        rate = student.get("attendance_rate")
        if rate is not None and rate < threshold:
            at_risk.append({
                "student": student,
                "attendance_rate": rate,
                "absences_count": sum(1 for r in store["attendance_records"].values() 
                                     if r.get("student_id") == student["id"] and r.get("status") == "absent"),
                "consecutive_absences": 0,
                "at_risk_since": date.today() - timedelta(days=30),
                "courses_affected": []
            })
    
    reverse = (order == "desc")
    at_risk.sort(key=lambda i: i.get(sort_by) or 0, reverse=reverse)
    
    meta = _paginate(at_risk, page, page_size)
    start_idx = (page - 1) * page_size
    return {
        "items": at_risk[start_idx:start_idx + page_size],
        "meta": meta,
        "threshold_used": threshold
    }


def get_course_attendance_summary(store: dict[str, Any], term_id: str = None, department_id: str = None,
                                  instructor_id: str = None, sort_by: str = "attendance_rate",
                                  order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    courses = [_enrich_course(store, c) for c in store["courses"].values()]
    
    if term_id:
        courses = [c for c in courses if c.get("term_id") == term_id]
    if department_id:
        courses = [c for c in courses if c.get("department_id") == department_id]
    if instructor_id:
        courses = [c for c in courses if c.get("instructor_id") == instructor_id]
    
    items = []
    for course in courses:
        sessions = [s for s in store["class_sessions"].values() if s.get("course_id") == course["id"]]
        enrollments = [e for e in store["enrollments"].values() if e.get("course_id") == course["id"] and e.get("status") == "enrolled"]
        
        items.append({
            "course_id": course["id"],
            "course_code": course.get("course_code"),
            "course_name": course.get("course_name"),
            "instructor_name": course.get("instructor_name"),
            "department_name": course.get("department_name"),
            "total_students": len(enrollments),
            "total_sessions": len(sessions),
            "attendance_rate": course.get("attendance_rate") or 0.0,
            "at_risk_students": 0
        })
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or 0, reverse=reverse)
    
    meta = _paginate(items, page, page_size)
    start_idx = (page - 1) * page_size
    return {"items": items[start_idx:start_idx + page_size], "meta": meta}


# ==================== NOTIFICATIONS ====================
def get_notifications(store: dict[str, Any], notification_type: str = None, category: str = None,
                      is_read: bool = None, sort_by: str = "created_at", order: str = "desc",
                      page: int = 1, page_size: int = 20) -> dict:
    items = list(store["notifications"].values())
    
    if notification_type:
        items = [i for i in items if i.get("type") == notification_type]
    if category:
        items = [i for i in items if i.get("category") == category]
    if is_read is not None:
        items = [i for i in items if i.get("is_read") == is_read]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    unread_count = sum(1 for i in items if not i.get("is_read"))
    
    meta = _paginate(items, page, page_size)
    start_idx = (page - 1) * page_size
    return {"items": items[start_idx:start_idx + page_size], "meta": meta, "unread_count": unread_count}


def get_notification(store: dict[str, Any], notification_id: str) -> Optional[dict]:
    return store["notifications"].get(notification_id)


def delete_notification(store: dict[str, Any], notification_id: str) -> bool:
    if notification_id not in store["notifications"]:
        return False
    del store["notifications"][notification_id]
    return True


def mark_notification_read(store: dict[str, Any], notification_id: str) -> Optional[dict]:
    notification = store["notifications"].get(notification_id)
    if not notification:
        return None
    notification["is_read"] = True
    notification["read_at"] = datetime.utcnow()
    return notification


def mark_all_notifications_read(store: dict[str, Any]) -> dict:
    count = 0
    now = datetime.utcnow()
    for n in store["notifications"].values():
        if not n.get("is_read"):
            n["is_read"] = True
            n["read_at"] = now
            count += 1
    return {"updated_count": count}


# ==================== ALERT RULES ====================
def create_alert_rule(store: dict[str, Any], data: AlertRuleCreateRequest) -> dict:
    rule_id = str(uuid.uuid4())
    now = datetime.utcnow()
    rule = {
        "id": rule_id,
        **data.model_dump(),
        "is_active": True,
        "last_triggered_at": None,
        "trigger_count": 0,
        "created_by_id": DEFAULT_USER_ID,
        "created_at": now,
        "updated_at": now,
    }
    store["alert_rules"][rule_id] = rule
    return rule


def get_alert_rules(store: dict[str, Any], rule_type: str = None, is_active: bool = None,
                    page: int = 1, page_size: int = 20) -> dict:
    items = list(store["alert_rules"].values())
    
    if rule_type:
        items = [i for i in items if i.get("type") == rule_type]
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    meta = _paginate(items, page, page_size)
    start_idx = (page - 1) * page_size
    return {"items": items[start_idx:start_idx + page_size], "meta": meta}


def get_alert_rule(store: dict[str, Any], rule_id: str) -> Optional[dict]:
    return store["alert_rules"].get(rule_id)


def update_alert_rule(store: dict[str, Any], rule_id: str, data: AlertRuleUpdateRequest) -> Optional[dict]:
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


# ==================== AUDIT LOGS ====================
def get_audit_logs(store: dict[str, Any], user_id: str = None, action: str = None,
                   entity_type: str = None, entity_id: str = None, result: str = None,
                   start_date: datetime = None, end_date: datetime = None,
                   sort_by: str = "created_at", order: str = "desc",
                   page: int = 1, page_size: int = 20) -> dict:
    items = list(store["audit_logs"].values())
    
    if user_id:
        items = [i for i in items if i.get("user_id") == user_id]
    if action:
        items = [i for i in items if i.get("action") == action]
    if entity_type:
        items = [i for i in items if i.get("entity_type") == entity_type]
    if entity_id:
        items = [i for i in items if i.get("entity_id") == entity_id]
    if result:
        items = [i for i in items if i.get("result") == result]
    if start_date:
        items = [i for i in items if i.get("created_at") and i["created_at"] >= start_date]
    if end_date:
        items = [i for i in items if i.get("created_at") and i["created_at"] <= end_date]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    meta = _paginate(items, page, page_size)
    start_idx = (page - 1) * page_size
    return {"items": items[start_idx:start_idx + page_size], "meta": meta}


def get_audit_log(store: dict[str, Any], log_id: str) -> Optional[dict]:
    return store["audit_logs"].get(log_id)


# ==================== SETTINGS ====================
def get_system_settings(store: dict[str, Any]) -> dict:
    settings = store.get("system_settings", {})
    return {
        "attendance_undo_window_minutes": settings.get("attendance_undo_window_minutes", {}).get("setting_value", 5),
        "chronic_absence_threshold_percent": settings.get("chronic_absence_threshold_percent", {}).get("setting_value", 80.0),
        "session_timeout_minutes": settings.get("session_timeout_minutes", {}).get("setting_value", 60),
        "default_timezone": settings.get("default_timezone", {}).get("setting_value", "UTC"),
        "photo_privacy_default": settings.get("photo_privacy_default", {}).get("setting_value", False),
        "mfa_required_roles": settings.get("mfa_required_roles", {}).get("setting_value", []),
        "api_rate_limit_per_minute": settings.get("api_rate_limit_per_minute", {}).get("setting_value", 1000),
        "data_retention_years": settings.get("data_retention_years", {}).get("setting_value", 7),
        "audit_log_retention_years": settings.get("audit_log_retention_years", {}).get("setting_value", 5),
        "updated_at": datetime.utcnow(),
        "updated_by_name": "System"
    }


def update_system_settings(store: dict[str, Any], data: SystemSettingsUpdateRequest) -> dict:
    now = datetime.utcnow()
    for field, value in data.model_dump(exclude_unset=True).items():
        store["system_settings"][field] = {
            "id": str(uuid.uuid4()),
            "setting_key": field,
            "setting_value": value,
            "updated_by_id": DEFAULT_USER_ID,
            "updated_at": now
        }
    return get_system_settings(store)


def get_user_preferences(store: dict[str, Any]) -> dict:
    prefs = store["user_preferences"].get(DEFAULT_USER_ID)
    if not prefs:
        prefs = {
            "user_id": DEFAULT_USER_ID,
            "theme": "system",
            "language": "en",
            "timezone": "UTC",
            "date_format": "YYYY-MM-DD",
            "time_format": "24h",
            "notifications_enabled": True,
            "email_notifications": True,
            "sms_notifications": False,
            "default_course_view": "list",
            "rows_per_page": 20,
            "updated_at": datetime.utcnow()
        }
        store["user_preferences"][DEFAULT_USER_ID] = prefs
    return prefs


def update_user_preferences(store: dict[str, Any], data: UserPreferencesUpdateRequest) -> dict:
    prefs = get_user_preferences(store)
    for field, value in data.model_dump(exclude_unset=True).items():
        prefs[field] = value
    prefs["updated_at"] = datetime.utcnow()
    store["user_preferences"][DEFAULT_USER_ID] = prefs
    return prefs


# ==================== SEED DATA ====================
def seed_data() -> None:
    from src.database import get_store
    store = get_store()
    
    if store.get("departments"):
        return
    
    # Create departments
    dept1_id = str(uuid.uuid4())
    dept2_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    store["departments"][dept1_id] = {
        "id": dept1_id, "name": "Computer Science", "code": "CS",
        "description": "Department of Computer Science and Engineering",
        "head_user_id": None, "status": "active",
        "created_at": now, "updated_at": now
    }
    store["departments"][dept2_id] = {
        "id": dept2_id, "name": "Mathematics", "code": "MATH",
        "description": "Department of Mathematics and Statistics",
        "head_user_id": None, "status": "active",
        "created_at": now, "updated_at": now
    }
    
    # Create users
    admin_id = DEFAULT_USER_ID
    faculty1_id = str(uuid.uuid4())
    faculty2_id = str(uuid.uuid4())
    
    store["users"][admin_id] = {
        "id": admin_id, "email": "admin@school.edu",
        "password_hash": _hash_password("admin123"),
        "first_name": "System", "last_name": "Admin",
        "role": "system_admin", "department_id": None,
        "phone": "555-0100", "employee_id": "EMP001",
        "status": "active", "mfa_enabled": False,
        "last_login_at": None, "created_at": now, "updated_at": now
    }
    store["users"][faculty1_id] = {
        "id": faculty1_id, "email": "jsmith@school.edu",
        "password_hash": _hash_password("faculty123"),
        "first_name": "John", "last_name": "Smith",
        "role": "faculty", "department_id": dept1_id,
        "phone": "555-0101", "employee_id": "FAC001",
        "status": "active", "mfa_enabled": False,
        "last_login_at": None, "created_at": now, "updated_at": now
    }
    store["users"][faculty2_id] = {
        "id": faculty2_id, "email": "mjohnson@school.edu",
        "password_hash": _hash_password("faculty123"),
        "first_name": "Mary", "last_name": "Johnson",
        "role": "faculty", "department_id": dept2_id,
        "phone": "555-0102", "employee_id": "FAC002",
        "status": "active", "mfa_enabled": False,
        "last_login_at": None, "created_at": now, "updated_at": now
    }
    
    # Create terms
    term1_id = str(uuid.uuid4())
    today = date.today()
    term_start = today - timedelta(days=30)
    term_end = today + timedelta(days=60)
    
    store["terms"][term1_id] = {
        "id": term1_id, "name": "Fall 2024",
        "start_date": term_start, "end_date": term_end,
        "academic_year": "2024-2025",
        "description": "Fall semester 2024",
        "status": "active", "created_at": now, "updated_at": now
    }
    
    # Create students
    student_ids = []
    student_names = [
        ("Alice", "Brown", "STU001"),
        ("Bob", "Davis", "STU002"),
        ("Carol", "Wilson", "STU003"),
        ("David", "Taylor", "STU004"),
        ("Emma", "Anderson", "STU005"),
    ]
    
    for first, last, sid_num in student_names:
        student_id = str(uuid.uuid4())
        student_ids.append(student_id)
        store["students"][student_id] = {
            "id": student_id,
            "student_id_number": sid_num,
            "first_name": first, "last_name": last,
            "email": f"{first.lower()}.{last.lower()}@student.school.edu",
            "phone": f"555-{100 + len(student_ids):04d}",
            "date_of_birth": date(2002, 1, 15),
            "grade_level": "Junior",
            "department_id": dept1_id,
            "status": "active",
            "enrollment_date": term_start,
            "photo_url": None,
            "photo_privacy_enabled": False,
            "guardian_name": f"Parent {last}",
            "guardian_email": f"parent.{last.lower()}@email.com",
            "guardian_phone": f"555-{200 + len(student_ids):04d}",
            "address": f"{100 + len(student_ids)} Main Street",
            "sis_external_id": None,
            "created_at": now, "updated_at": now
        }
    
    # Create courses
    course1_id = str(uuid.uuid4())
    course2_id = str(uuid.uuid4())
    
    store["courses"][course1_id] = {
        "id": course1_id, "course_code": "CS101",
        "course_name": "Introduction to Programming",
        "description": "Fundamentals of programming using Python",
        "department_id": dept1_id, "term_id": term1_id,
        "instructor_id": faculty1_id,
        "credits": 3, "max_enrollment": 30,
        "location": "Room 101", "schedule": "MWF 9:00-10:00",
        "status": "active", "sis_external_id": None,
        "created_at": now, "updated_at": now
    }
    store["courses"][course2_id] = {
        "id": course2_id, "course_code": "MATH201",
        "course_name": "Calculus I",
        "description": "Introduction to differential calculus",
        "department_id": dept2_id, "term_id": term1_id,
        "instructor_id": faculty2_id,
        "credits": 4, "max_enrollment": 25,
        "location": "Room 201", "schedule": "TTh 10:00-11:30",
        "status": "active", "sis_external_id": None,
        "created_at": now, "updated_at": now
    }
    
    # Create enrollments
    for student_id in student_ids:
        enrollment_id = str(uuid.uuid4())
        store["enrollments"][enrollment_id] = {
            "id": enrollment_id, "student_id": student_id,
            "course_id": course1_id, "status": "enrolled",
            "enrolled_at": now, "dropped_at": None,
            "sis_external_id": None,
            "created_at": now, "updated_at": now
        }
    
    for student_id in student_ids[:3]:
        enrollment_id = str(uuid.uuid4())
        store["enrollments"][enrollment_id] = {
            "id": enrollment_id, "student_id": student_id,
            "course_id": course2_id, "status": "enrolled",
            "enrolled_at": now, "dropped_at": None,
            "sis_external_id": None,
            "created_at": now, "updated_at": now
        }
    
    # Create class sessions
    session_dates = [today - timedelta(days=i) for i in range(5)]
    for i, session_date in enumerate(session_dates):
        session_id = str(uuid.uuid4())
        store["class_sessions"][session_id] = {
            "id": session_id, "course_id": course1_id,
            "session_date": session_date,
            "start_time": "09:00", "end_time": "10:00",
            "location": "Room 101", "notes": None,
            "session_type": "regular", "status": "completed",
            "attendance_submitted": True,
            "attendance_submitted_at": now,
            "attendance_submitted_by_id": faculty1_id,
            "created_at": now, "updated_at": now
        }
        
        # Create attendance records
        for j, student_id in enumerate(student_ids):
            attendance_id = str(uuid.uuid4())
            statuses = ["present", "present", "late", "present", "absent"]
            store["attendance_records"][attendance_id] = {
                "id": attendance_id, "session_id": session_id,
                "student_id": student_id,
                "status": statuses[(i + j) % 5],
                "notes": None, "arrival_time": None,
                "departure_time": None,
                "marked_by_id": faculty1_id,
                "marked_at": now, "is_offline_sync": False,
                "offline_device_id": None, "modification_count": 0,
                "created_at": now, "updated_at": now
            }
    
    # Create notifications
    notification_id = str(uuid.uuid4())
    store["notifications"][notification_id] = {
        "id": notification_id,
        "user_id": admin_id,
        "type": "info",
        "category": "system",
        "title": "Welcome to SRMS",
        "message": "Student Record Management System is ready for use.",
        "is_read": False,
        "read_at": None,
        "action_url": None,
        "metadata": None,
        "created_at": now
    }
    
    # Create alert rule
    alert_id = str(uuid.uuid4())
    store["alert_rules"][alert_id] = {
        "id": alert_id,
        "name": "Chronic Absence Alert",
        "description": "Alert when student attendance drops below 80%",
        "type": "chronic_absence",
        "threshold": 80.0,
        "threshold_period_days": 30,
        "notification_channels": ["email", "in_app"],
        "recipient_roles": ["administrator", "faculty"],
        "recipient_user_ids": None,
        "department_id": None,
        "course_id": None,
        "is_active": True,
        "last_triggered_at": None,
        "trigger_count": 0,
        "created_by_id": admin_id,
        "created_at": now,
        "updated_at": now
    }
    
    # Create audit log entry
    audit_id = str(uuid.uuid4())
    store["audit_logs"][audit_id] = {
        "id": audit_id,
        "user_id": admin_id,
        "user_email": "admin@school.edu",
        "user_name": "System Admin",
        "action": "system_init",
        "entity_type": "system",
        "entity_id": None,
        "entity_name": "SRMS",
        "result": "success",
        "ip_address": "127.0.0.1",
        "user_agent": None,
        "request_path": None,
        "request_method": None,
        "changes": None,
        "error_message": None,
        "created_at": now
    }