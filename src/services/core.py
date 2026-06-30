import uuid
import secrets
import csv
import io
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.database import get_store
from src.schemas import (
    PersonalInfoRequest,
    EducationRequest,
    ProgramInterestRequest,
    ProgramCreateRequest,
    ProgramUpdateRequest,
)


def _now() -> datetime:
    return datetime.utcnow()


def _now_iso() -> str:
    return _now().isoformat() + "Z"


def _generate_verification_code() -> str:
    return "".join([str(secrets.randbelow(10)) for _ in range(6)])


def _generate_verification_token() -> str:
    return secrets.token_urlsafe(32)


def _generate_registration_number(store: dict[str, Any]) -> str:
    today = date.today()
    date_str = today.strftime("%Y%m%d")
    count = len(store["students"]) + 1
    return f"REG-{date_str}-{count:03d}"


def _get_full_name(student: dict) -> str:
    parts = [student.get("first_name", "")]
    if student.get("middle_name"):
        parts.append(student["middle_name"])
    parts.append(student.get("last_name", ""))
    return " ".join(parts)


def _is_email_registered(store: dict[str, Any], email: str) -> bool:
    email_lower = email.lower()
    for session in store["registration_sessions"].values():
        if session.get("email", "").lower() == email_lower:
            return True
    for student in store["students"].values():
        if student.get("email", "").lower() == email_lower:
            return True
    return False


def _calculate_age(dob: date) -> int:
    today = date.today()
    age = today.year - dob.year
    if (today.month, today.day) < (dob.month, dob.day):
        age -= 1
    return age


def initiate_registration(store: dict[str, Any], email: str, captcha_token: str) -> dict:
    if not captcha_token or len(captcha_token) < 1:
        return {"error": True, "status_code": 400, "message": "Invalid CAPTCHA token"}
    
    if _is_email_registered(store, email):
        return {"error": True, "status_code": 400, "message": "Email already registered"}
    
    session_id = str(uuid.uuid4())
    now = _now()
    expires_at = now + timedelta(hours=24)
    
    session = {
        "id": session_id,
        "email": email,
        "email_verified": False,
        "verification_token": _generate_verification_token(),
        "verification_code": _generate_verification_code(),
        "verification_attempts": 0,
        "current_step": 1,
        "session_data": {},
        "expires_at": expires_at,
        "created_at": now,
    }
    
    store["registration_sessions"][session_id] = session
    
    return _format_session_response(session)


def verify_email(store: dict[str, Any], session_id: str, token: Optional[str], code: Optional[str]) -> dict:
    session = store["registration_sessions"].get(session_id)
    
    if session is None:
        return {"error": True, "status_code": 404, "message": "Session not found"}
    
    if session["expires_at"] < _now():
        return {"error": True, "status_code": 400, "message": "Session expired"}
    
    if session["email_verified"]:
        return _format_session_response(session)
    
    if session["verification_attempts"] >= 10:
        return {"error": True, "status_code": 400, "message": "Too many verification attempts"}
    
    valid = False
    if token and session.get("verification_token") == token:
        valid = True
    elif code and session.get("verification_code") == code:
        valid = True
    
    if not valid:
        session["verification_attempts"] += 1
        return {"error": True, "status_code": 400, "message": "Invalid verification token or code"}
    
    session["email_verified"] = True
    session["current_step"] = 2
    session["verification_token"] = None
    session["verification_code"] = None
    
    return _format_session_response(session)


def get_registration_session(store: dict[str, Any], session_id: str) -> Optional[dict]:
    session = store["registration_sessions"].get(session_id)
    
    if session is None:
        return None
    
    if session["expires_at"] < _now():
        return None
    
    return _format_session_response(session)


def update_personal_info(store: dict[str, Any], session_id: str, data: PersonalInfoRequest) -> dict:
    session = store["registration_sessions"].get(session_id)
    
    if session is None:
        return {"error": True, "status_code": 404, "message": "Session not found"}
    
    if not session["email_verified"]:
        return {"error": True, "status_code": 422, "message": "Email not verified"}
    
    age = _calculate_age(data.date_of_birth)
    if age < 16:
        return {"error": True, "status_code": 422, "message": "Applicant must be at least 16 years old"}
    
    personal_info = data.model_dump()
    personal_info["date_of_birth"] = data.date_of_birth.isoformat()
    
    session["session_data"]["personal_info"] = personal_info
    session["current_step"] = max(session["current_step"], 3)
    
    return _format_session_response(session)


def update_education(store: dict[str, Any], session_id: str, data: EducationRequest) -> dict:
    session = store["registration_sessions"].get(session_id)
    
    if session is None:
        return {"error": True, "status_code": 404, "message": "Session not found"}
    
    if not session["email_verified"]:
        return {"error": True, "status_code": 422, "message": "Email not verified"}
    
    current_year = date.today().year
    if data.expected_graduation_year < current_year:
        return {"error": True, "status_code": 422, "message": "Expected graduation year cannot be in the past"}
    
    session["session_data"]["education"] = data.model_dump()
    session["current_step"] = max(session["current_step"], 4)
    
    return _format_session_response(session)


def update_program_interest(store: dict[str, Any], session_id: str, data: ProgramInterestRequest) -> dict:
    session = store["registration_sessions"].get(session_id)
    
    if session is None:
        return {"error": True, "status_code": 404, "message": "Session not found"}
    
    if not session["email_verified"]:
        return {"error": True, "status_code": 422, "message": "Email not verified"}
    
    for program_id in data.program_ids:
        if program_id not in store["programs"]:
            return {"error": True, "status_code": 404, "message": f"Program {program_id} not found"}
    
    if len(data.program_ids) > 3:
        return {"error": True, "status_code": 422, "message": "Maximum 3 program interests allowed"}
    
    session["session_data"]["program_interest"] = data.model_dump()
    session["current_step"] = max(session["current_step"], 5)
    
    return _format_session_response(session)


def submit_registration(store: dict[str, Any], session_id: str) -> dict:
    session = store["registration_sessions"].get(session_id)
    
    if session is None:
        return {"error": True, "status_code": 404, "message": "Session not found"}
    
    if not session["email_verified"]:
        return {"error": True, "status_code": 400, "message": "Email not verified"}
    
    session_data = session.get("session_data", {})
    
    if "personal_info" not in session_data:
        return {"error": True, "status_code": 400, "message": "Personal info not complete"}
    
    if "education" not in session_data:
        return {"error": True, "status_code": 400, "message": "Education info not complete"}
    
    if "program_interest" not in session_data:
        return {"error": True, "status_code": 400, "message": "Program interest not complete"}
    
    personal_info = session_data["personal_info"]
    education = session_data["education"]
    program_interest = session_data["program_interest"]
    
    student_id = str(uuid.uuid4())
    now = _now()
    
    dob = personal_info.get("date_of_birth")
    if isinstance(dob, str):
        dob = date.fromisoformat(dob)
    
    student = {
        "id": student_id,
        "registration_number": _generate_registration_number(store),
        "email": session["email"],
        "first_name": personal_info["first_name"],
        "middle_name": personal_info.get("middle_name"),
        "last_name": personal_info["last_name"],
        "preferred_name": personal_info.get("preferred_name"),
        "date_of_birth": dob,
        "gender": personal_info["gender"],
        "phone": personal_info["phone"],
        "alternative_phone": personal_info.get("alternative_phone"),
        "street_address": personal_info["street_address"],
        "city": personal_info["city"],
        "state_province": personal_info["state_province"],
        "postal_code": personal_info["postal_code"],
        "country": personal_info["country"],
        "school_name": education["school_name"],
        "grade_level": education["grade_level"],
        "expected_graduation_year": education["expected_graduation_year"],
        "country_of_education": education["country_of_education"],
        "board_curriculum": education.get("board_curriculum"),
        "gpa": education.get("gpa"),
        "intended_start_semester": program_interest.get("intended_start_semester"),
        "intended_start_year": program_interest.get("intended_start_year"),
        "registration_status": "submitted",
        "created_at": now,
        "updated_at": now,
    }
    
    store["students"][student_id] = student
    
    for program_id in program_interest["program_ids"]:
        interest_id = str(uuid.uuid4())
        store["student_program_interests"][interest_id] = {
            "id": interest_id,
            "student_id": student_id,
            "program_id": program_id,
            "created_at": now,
        }
    
    push_log_id = str(uuid.uuid4())
    store["admissions_push_logs"][push_log_id] = {
        "id": push_log_id,
        "student_id": student_id,
        "push_status": "pending",
        "attempt_count": 0,
        "last_error": None,
        "pushed_at": None,
        "created_at": now,
    }
    
    del store["registration_sessions"][session_id]
    
    return {
        "id": student_id,
        "registration_number": student["registration_number"],
        "email": student["email"],
        "full_name": _get_full_name(student),
        "registration_status": student["registration_status"],
        "created_at": student["created_at"],
    }


def _format_session_response(session: dict) -> dict:
    session_data = session.get("session_data", {})
    
    personal_info = None
    if "personal_info" in session_data:
        pi = session_data["personal_info"]
        dob = pi.get("date_of_birth")
        if isinstance(dob, str):
            dob = date.fromisoformat(dob)
        personal_info = {
            "first_name": pi["first_name"],
            "middle_name": pi.get("middle_name"),
            "last_name": pi["last_name"],
            "preferred_name": pi.get("preferred_name"),
            "date_of_birth": dob,
            "gender": pi["gender"],
            "phone": pi["phone"],
            "alternative_phone": pi.get("alternative_phone"),
            "street_address": pi["street_address"],
            "city": pi["city"],
            "state_province": pi["state_province"],
            "postal_code": pi["postal_code"],
            "country": pi["country"],
        }
    
    education = session_data.get("education")
    program_interest = session_data.get("program_interest")
    
    return {
        "id": session["id"],
        "email": session["email"],
        "email_verified": session["email_verified"],
        "current_step": session["current_step"],
        "personal_info": personal_info,
        "education": education,
        "program_interest": program_interest,
        "expires_at": session["expires_at"],
        "created_at": session["created_at"],
    }


def list_programs(store: dict[str, Any], search: Optional[str] = None, is_active: Optional[bool] = None) -> list:
    programs = list(store["programs"].values())
    
    if search:
        search_lower = search.lower()
        programs = [p for p in programs if search_lower in p.get("name", "").lower()]
    
    if is_active is not None:
        programs = [p for p in programs if p.get("is_active") == is_active]
    
    return programs


def create_program(store: dict[str, Any], data: ProgramCreateRequest) -> dict:
    for program in store["programs"].values():
        if program.get("code", "").lower() == data.code.lower():
            return {"error": True, "message": "Program code already exists"}
    
    program_id = str(uuid.uuid4())
    now = _now()
    
    program = {
        "id": program_id,
        "name": data.name,
        "code": data.code,
        "description": data.description,
        "department": data.department,
        "is_active": data.is_active,
        "created_at": now,
        "updated_at": now,
    }
    
    store["programs"][program_id] = program
    return program


def get_program(store: dict[str, Any], program_id: str) -> Optional[dict]:
    return store["programs"].get(program_id)


def update_program(store: dict[str, Any], program_id: str, data: ProgramUpdateRequest) -> Optional[dict]:
    program = store["programs"].get(program_id)
    
    if program is None:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "code" in update_data and update_data["code"] != program["code"]:
        has_references = any(
            i["program_id"] == program_id for i in store["student_program_interests"].values()
        )
        if has_references:
            return {"error": True, "message": "Cannot change code for program with student references"}
        
        for p in store["programs"].values():
            if p["id"] != program_id and p.get("code", "").lower() == update_data["code"].lower():
                return {"error": True, "message": "Program code already exists"}
    
    for field, value in update_data.items():
        program[field] = value
    
    program["updated_at"] = _now()
    return program


def delete_program(store: dict[str, Any], program_id: str) -> bool:
    if program_id not in store["programs"]:
        return False
    
    has_references = any(
        i["program_id"] == program_id for i in store["student_program_interests"].values()
    )
    
    if has_references:
        store["programs"][program_id]["is_active"] = False
        store["programs"][program_id]["updated_at"] = _now()
    else:
        del store["programs"][program_id]
    
    return True


def list_students(
    store: dict[str, Any],
    search: Optional[str] = None,
    registration_status: Optional[str] = None,
    program_id: Optional[str] = None,
    country: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    page: int = 1,
    page_size: int = 20,
    sort_by: str = "created_at",
    order: str = "desc"
) -> dict:
    students = list(store["students"].values())
    
    if search:
        search_lower = search.lower()
        students = [
            s for s in students
            if search_lower in _get_full_name(s).lower() or search_lower in s.get("email", "").lower()
        ]
    
    if registration_status:
        students = [s for s in students if s.get("registration_status") == registration_status]
    
    if program_id:
        student_ids_with_program = {
            i["student_id"] for i in store["student_program_interests"].values()
            if i["program_id"] == program_id
        }
        students = [s for s in students if s["id"] in student_ids_with_program]
    
    if country:
        students = [s for s in students if s.get("country") == country]
    
    if date_from:
        students = [s for s in students if s["created_at"].date() >= date_from]
    
    if date_to:
        students = [s for s in students if s["created_at"].date() <= date_to]
    
    reverse = order == "desc"
    
    def get_sort_key(s):
        if sort_by == "full_name":
            return _get_full_name(s).lower()
        elif sort_by == "email":
            return s.get("email", "").lower()
        else:
            val = s.get(sort_by)
            if val is None:
                return ""
            return val
    
    students.sort(key=get_sort_key, reverse=reverse)
    
    total = len(students)
    start = (page - 1) * page_size
    paginated = students[start:start + page_size]
    
    items = [
        {
            "id": s["id"],
            "registration_number": s["registration_number"],
            "email": s["email"],
            "full_name": _get_full_name(s),
            "registration_status": s["registration_status"],
            "created_at": s["created_at"],
        }
        for s in paginated
    ]
    
    return {
        "items": items,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    student = store["students"].get(student_id)
    
    if student is None:
        return None
    
    program_ids = [
        i["program_id"] for i in store["student_program_interests"].values()
        if i["student_id"] == student_id
    ]
    
    program_interests = [store["programs"][pid] for pid in program_ids if pid in store["programs"]]
    
    push_log = None
    for log in store["admissions_push_logs"].values():
        if log["student_id"] == student_id:
            push_log = log
            break
    
    result = {
        "id": student["id"],
        "registration_number": student["registration_number"],
        "email": student["email"],
        "first_name": student["first_name"],
        "middle_name": student.get("middle_name"),
        "last_name": student["last_name"],
        "preferred_name": student.get("preferred_name"),
        "date_of_birth": student["date_of_birth"],
        "gender": student["gender"],
        "phone": student["phone"],
        "alternative_phone": student.get("alternative_phone"),
        "street_address": student["street_address"],
        "city": student["city"],
        "state_province": student["state_province"],
        "postal_code": student["postal_code"],
        "country": student["country"],
        "school_name": student["school_name"],
        "grade_level": student["grade_level"],
        "expected_graduation_year": student["expected_graduation_year"],
        "country_of_education": student["country_of_education"],
        "board_curriculum": student.get("board_curriculum"),
        "gpa": student.get("gpa"),
        "program_interests": program_interests,
        "intended_start_semester": student.get("intended_start_semester"),
        "intended_start_year": student.get("intended_start_year"),
        "registration_status": student["registration_status"],
        "admissions_push_status": push_log["push_status"] if push_log else None,
        "admissions_push_attempts": push_log["attempt_count"] if push_log else None,
        "last_push_error": push_log.get("last_error") if push_log else None,
        "created_at": student["created_at"],
        "updated_at": student["updated_at"],
    }
    
    return result


def delete_student(store: dict[str, Any], student_id: str) -> bool:
    if student_id not in store["students"]:
        return False
    
    interests_to_delete = [
        iid for iid, i in store["student_program_interests"].items()
        if i["student_id"] == student_id
    ]
    for iid in interests_to_delete:
        del store["student_program_interests"][iid]
    
    logs_to_delete = [
        lid for lid, l in store["admissions_push_logs"].items()
        if l["student_id"] == student_id
    ]
    for lid in logs_to_delete:
        del store["admissions_push_logs"][lid]
    
    del store["students"][student_id]
    return True


def retry_admissions_push(store: dict[str, Any], student_id: str) -> dict:
    student = store["students"].get(student_id)
    
    if student is None:
        return {"error": True, "status_code": 404, "message": "Student not found"}
    
    push_log = None
    for log in store["admissions_push_logs"].values():
        if log["student_id"] == student_id:
            push_log = log
            break
    
    if push_log is None:
        return {"error": True, "status_code": 422, "message": "No push log found for student"}
    
    if push_log["push_status"] != "failed":
        return {"error": True, "status_code": 422, "message": "Can only retry failed pushes"}
    
    push_log["push_status"] = "pending"
    push_log["attempt_count"] += 1
    
    student["registration_status"] = "submitted"
    student["updated_at"] = _now()
    
    return {
        "student_id": student_id,
        "push_status": push_log["push_status"],
        "attempt_count": push_log["attempt_count"],
        "message": "Push retry initiated",
    }


def get_dashboard_stats(store: dict[str, Any], date_from: Optional[date] = None, date_to: Optional[date] = None) -> dict:
    students = list(store["students"].values())
    sessions = list(store["registration_sessions"].values())
    
    if date_from:
        students = [s for s in students if s["created_at"].date() >= date_from]
        sessions = [s for s in sessions if s["created_at"].date() >= date_from]
    
    if date_to:
        students = [s for s in students if s["created_at"].date() <= date_to]
        sessions = [s for s in sessions if s["created_at"].date() <= date_to]
    
    today = date.today()
    week_start = today - timedelta(days=today.weekday())
    month_start = today.replace(day=1)
    
    total_registrations = len(students)
    registrations_today = sum(1 for s in students if s["created_at"].date() == today)
    registrations_this_week = sum(1 for s in students if s["created_at"].date() >= week_start)
    registrations_this_month = sum(1 for s in students if s["created_at"].date() >= month_start)
    
    pending_verification_count = sum(
        1 for s in students if s["registration_status"] == "pending_verification"
    )
    
    all_sessions = list(store["registration_sessions"].values())
    if date_from:
        all_sessions = [s for s in all_sessions if s["created_at"].date() >= date_from]
    if date_to:
        all_sessions = [s for s in all_sessions if s["created_at"].date() <= date_to]
    
    total_sessions = len(all_sessions) + len(students)
    verified_sessions = sum(1 for s in all_sessions if s["email_verified"]) + len(students)
    email_verification_rate = (verified_sessions / total_sessions * 100) if total_sessions > 0 else 0.0
    
    submitted_count = sum(
        1 for s in students if s["registration_status"] in ["submitted", "pushed_to_admissions", "failed"]
    )
    submission_success_rate = (submitted_count / verified_sessions * 100) if verified_sessions > 0 else 0.0
    
    pushed_count = sum(1 for s in students if s["registration_status"] == "pushed_to_admissions")
    admissions_push_success_rate = (pushed_count / submitted_count * 100) if submitted_count > 0 else 0.0
    
    failed_submissions_count = sum(1 for s in students if s["registration_status"] == "failed")
    
    program_counts: dict[str, int] = {}
    for interest in store["student_program_interests"].values():
        student = store["students"].get(interest["student_id"])
        if student is None:
            continue
        if date_from and student["created_at"].date() < date_from:
            continue
        if date_to and student["created_at"].date() > date_to:
            continue
        pid = interest["program_id"]
        program_counts[pid] = program_counts.get(pid, 0) + 1
    
    registrations_by_program = []
    for pid, count in program_counts.items():
        program = store["programs"].get(pid)
        if program:
            registrations_by_program.append({
                "program_id": pid,
                "program_name": program["name"],
                "count": count,
            })
    
    country_counts: dict[str, int] = {}
    for student in students:
        country = student.get("country", "Unknown")
        country_counts[country] = country_counts.get(country, 0) + 1
    
    registrations_by_country = [
        {"country": country, "count": count}
        for country, count in country_counts.items()
    ]
    
    return {
        "total_registrations": total_registrations,
        "registrations_today": registrations_today,
        "registrations_this_week": registrations_this_week,
        "registrations_this_month": registrations_this_month,
        "pending_verification_count": pending_verification_count,
        "email_verification_rate": round(email_verification_rate, 2),
        "submission_success_rate": round(submission_success_rate, 2),
        "admissions_push_success_rate": round(admissions_push_success_rate, 2),
        "failed_submissions_count": failed_submissions_count,
        "registrations_by_program": registrations_by_program,
        "registrations_by_country": registrations_by_country,
    }


def list_failed_submissions(store: dict[str, Any], page: int = 1, page_size: int = 20) -> dict:
    failed_students = [
        s for s in store["students"].values() if s["registration_status"] == "failed"
    ]
    
    items = []
    for student in failed_students:
        push_log = None
        for log in store["admissions_push_logs"].values():
            if log["student_id"] == student["id"]:
                push_log = log
                break
        
        items.append({
            "student_id": student["id"],
            "registration_number": student["registration_number"],
            "email": student["email"],
            "full_name": _get_full_name(student),
            "attempt_count": push_log["attempt_count"] if push_log else 0,
            "last_error": push_log.get("last_error") if push_log else None,
            "last_attempt_at": push_log.get("pushed_at") if push_log else None,
        })
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def export_students(
    store: dict[str, Any],
    registration_status: Optional[str] = None,
    program_id: Optional[str] = None,
    date_from: Optional[date] = None,
    date_to: Optional[date] = None
) -> str:
    students = list(store["students"].values())
    
    if registration_status:
        students = [s for s in students if s.get("registration_status") == registration_status]
    
    if program_id:
        student_ids_with_program = {
            i["student_id"] for i in store["student_program_interests"].values()
            if i["program_id"] == program_id
        }
        students = [s for s in students if s["id"] in student_ids_with_program]
    
    if date_from:
        students = [s for s in students if s["created_at"].date() >= date_from]
    
    if date_to:
        students = [s for s in students if s["created_at"].date() <= date_to]
    
    output = io.StringIO()
    fieldnames = [
        "id", "registration_number", "email", "first_name", "middle_name", "last_name",
        "preferred_name", "date_of_birth", "gender", "phone", "alternative_phone",
        "street_address", "city", "state_province", "postal_code", "country",
        "school_name", "grade_level", "expected_graduation_year", "country_of_education",
        "board_curriculum", "gpa", "intended_start_semester", "intended_start_year",
        "registration_status", "created_at", "updated_at"
    ]
    
    writer = csv.DictWriter(output, fieldnames=fieldnames, extrasaction="ignore")
    writer.writeheader()
    
    for student in students:
        row = {**student}
        if isinstance(row.get("date_of_birth"), date):
            row["date_of_birth"] = row["date_of_birth"].isoformat()
        if isinstance(row.get("created_at"), datetime):
            row["created_at"] = row["created_at"].isoformat()
        if isinstance(row.get("updated_at"), datetime):
            row["updated_at"] = row["updated_at"].isoformat()
        writer.writerow(row)
    
    return output.getvalue()


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store["programs"]:
        return
    
    now = _now()
    
    programs = [
        {
            "id": str(uuid.uuid4()),
            "name": "Computer Science",
            "code": "CS101",
            "description": "Bachelor's degree in Computer Science covering programming, algorithms, and software engineering.",
            "department": "Engineering",
            "is_active": True,
            "created_at": now,
            "updated_at": now,
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Business Administration",
            "code": "BA201",
            "description": "MBA program focusing on management, finance, and entrepreneurship.",
            "department": "Business School",
            "is_active": True,
            "created_at": now,
            "updated_at": now,
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Mechanical Engineering",
            "code": "ME301",
            "description": "Engineering program covering mechanics, thermodynamics, and design.",
            "department": "Engineering",
            "is_active": True,
            "created_at": now,
            "updated_at": now,
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Psychology",
            "code": "PSY101",
            "description": "Study of human behavior and mental processes.",
            "department": "Social Sciences",
            "is_active": True,
            "created_at": now,
            "updated_at": now,
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Data Science",
            "code": "DS401",
            "description": "Interdisciplinary program combining statistics, programming, and machine learning.",
            "department": "Engineering",
            "is_active": False,
            "created_at": now,
            "updated_at": now,
        },
    ]
    
    for program in programs:
        store["programs"][program["id"]] = program
    
    student1_id = str(uuid.uuid4())
    student1 = {
        "id": student1_id,
        "registration_number": "REG-20240115-001",
        "email": "john.smith@example.com",
        "first_name": "John",
        "middle_name": "Michael",
        "last_name": "Smith",
        "preferred_name": "Johnny",
        "date_of_birth": date(2006, 5, 15),
        "gender": "male",
        "phone": "+1-555-0101",
        "alternative_phone": None,
        "street_address": "123 Main Street",
        "city": "Boston",
        "state_province": "Massachusetts",
        "postal_code": "02101",
        "country": "US",
        "school_name": "Boston High School",
        "grade_level": "grade_12",
        "expected_graduation_year": 2024,
        "country_of_education": "US",
        "board_curriculum": "Common Core",
        "gpa": "3.8",
        "intended_start_semester": "fall",
        "intended_start_year": 2024,
        "registration_status": "submitted",
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=5),
    }
    store["students"][student1_id] = student1
    
    interest1_id = str(uuid.uuid4())
    store["student_program_interests"][interest1_id] = {
        "id": interest1_id,
        "student_id": student1_id,
        "program_id": programs[0]["id"],
        "created_at": now - timedelta(days=5),
    }
    
    push_log1_id = str(uuid.uuid4())
    store["admissions_push_logs"][push_log1_id] = {
        "id": push_log1_id,
        "student_id": student1_id,
        "push_status": "pending",
        "attempt_count": 1,
        "last_error": None,
        "pushed_at": None,
        "created_at": now - timedelta(days=5),
    }
    
    student2_id = str(uuid.uuid4())
    student2 = {
        "id": student2_id,
        "registration_number": "REG-20240116-002",
        "email": "maria.garcia@example.com",
        "first_name": "Maria",
        "middle_name": None,
        "last_name": "Garcia",
        "preferred_name": None,
        "date_of_birth": date(2005, 8, 22),
        "gender": "female",
        "phone": "+1-555-0102",
        "alternative_phone": "+1-555-0103",
        "street_address": "456 Oak Avenue",
        "city": "Miami",
        "state_province": "Florida",
        "postal_code": "33101",
        "country": "US",
        "school_name": "Miami Preparatory Academy",
        "grade_level": "undergraduate",
        "expected_graduation_year": 2026,
        "country_of_education": "US",
        "board_curriculum": "IB",
        "gpa": "4.0",
        "intended_start_semester": "spring",
        "intended_start_year": 2025,
        "registration_status": "pushed_to_admissions",
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(days=2),
    }
    store["students"][student2_id] = student2
    
    interest2a_id = str(uuid.uuid4())
    store["student_program_interests"][interest2a_id] = {
        "id": interest2a_id,
        "student_id": student2_id,
        "program_id": programs[1]["id"],
        "created_at": now - timedelta(days=3),
    }
    
    interest2b_id = str(uuid.uuid4())
    store["student_program_interests"][interest2b_id] = {
        "id": interest2b_id,
        "student_id": student2_id,
        "program_id": programs[3]["id"],
        "created_at": now - timedelta(days=3),
    }
    
    push_log2_id = str(uuid.uuid4())
    store["admissions_push_logs"][push_log2_id] = {
        "id": push_log2_id,
        "student_id": student2_id,
        "push_status": "success",
        "attempt_count": 1,
        "last_error": None,
        "pushed_at": now - timedelta(days=2),
        "created_at": now - timedelta(days=3),
    }
    
    student3_id = str(uuid.uuid4())
    student3 = {
        "id": student3_id,
        "registration_number": "REG-20240117-003",
        "email": "wei.zhang@example.com",
        "first_name": "Wei",
        "middle_name": None,
        "last_name": "Zhang",
        "preferred_name": "William",
        "date_of_birth": date(2004, 12, 3),
        "gender": "male",
        "phone": "+86-139-1234-5678",
        "alternative_phone": None,
        "street_address": "789 Nanjing Road",
        "city": "Shanghai",
        "state_province": "Shanghai",
        "postal_code": "200001",
        "country": "CN",
        "school_name": "Shanghai International School",
        "grade_level": "graduate",
        "expected_graduation_year": 2025,
        "country_of_education": "CN",
        "board_curriculum": "A-Levels",
        "gpa": "3.9",
        "intended_start_semester": "fall",
        "intended_start_year": 2025,
        "registration_status": "failed",
        "created_at": now - timedelta(days=1),
        "updated_at": now - timedelta(hours=6),
    }
    store["students"][student3_id] = student3
    
    interest3_id = str(uuid.uuid4())
    store["student_program_interests"][interest3_id] = {
        "id": interest3_id,
        "student_id": student3_id,
        "program_id": programs[2]["id"],
        "created_at": now - timedelta(days=1),
    }
    
    push_log3_id = str(uuid.uuid4())
    store["admissions_push_logs"][push_log3_id] = {
        "id": push_log3_id,
        "student_id": student3_id,
        "push_status": "failed",
        "attempt_count": 3,
        "last_error": "Connection timeout to admissions system",
        "pushed_at": now - timedelta(hours=6),
        "created_at": now - timedelta(days=1),
    }
    
    session_id = str(uuid.uuid4())
    session = {
        "id": session_id,
        "email": "pending.student@example.com",
        "email_verified": False,
        "verification_token": _generate_verification_token(),
        "verification_code": "123456",
        "verification_attempts": 0,
        "current_step": 1,
        "session_data": {},
        "expires_at": now + timedelta(hours=24),
        "created_at": now,
    }
    store["registration_sessions"][session_id] = session