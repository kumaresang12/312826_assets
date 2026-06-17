import uuid
import hashlib
import secrets
from datetime import datetime, timedelta
from typing import Any, Optional

from src.schemas import (
    StudentRegistrationRequest, StudentUpdateRequest,
    ExamCreateRequest, ExamUpdateRequest,
    RegistrationCreateRequest, RegistrationUpdateRequest,
    ResultCreateRequest, ResultUpdateRequest
)
from src.database import get_store

_STUDENTS = "students"
_EXAMS = "exams"
_REGISTRATIONS = "registrations"
_RESULTS = "results"


def _hash_password(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()


def _verify_password(password: str, hashed: str) -> bool:
    return _hash_password(password) == hashed


def _generate_token() -> str:
    return secrets.token_urlsafe(32)


# Student functions
def register_student(store: dict[str, Any], data: StudentRegistrationRequest) -> Optional[dict]:
    # Check email uniqueness
    for student in store[_STUDENTS].values():
        if student["email"].lower() == data.email.lower():
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "email": data.email,
        "password_hash": _hash_password(data.password),
        "first_name": data.first_name,
        "last_name": data.last_name,
        "phone": data.phone,
        "program": data.program,
        "department": data.department,
        "status": "pending",
        "role": "student",
        "created_at": now,
        "updated_at": now,
    }
    store[_STUDENTS][record_id] = record
    return _student_response(record)


def _student_response(record: dict) -> dict:
    return {k: v for k, v in record.items() if k != "password_hash"}


def login_user(store: dict[str, Any], email: str, password: str) -> Optional[dict]:
    for student in store[_STUDENTS].values():
        if student["email"].lower() == email.lower():
            if _verify_password(password, student["password_hash"]):
                return {
                    "access_token": _generate_token(),
                    "token_type": "Bearer",
                    "expires_in": 3600,
                    "user": _student_response(student)
                }
    return None


def get_students(store: dict[str, Any], search: str = None, status: str = None,
                 program: str = None, sort_by: str = "created_at", order: str = "desc",
                 page: int = 1, page_size: int = 20) -> dict:
    items = [_student_response(s) for s in store[_STUDENTS].values()]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("first_name", "").lower() or
                 search_lower in i.get("last_name", "").lower() or
                 search_lower in i.get("email", "").lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if program:
        items = [i for i in items if i.get("program") and program.lower() in i.get("program", "").lower()]
    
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


def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    record = store[_STUDENTS].get(student_id)
    if record:
        return _student_response(record)
    return None


def update_student(store: dict[str, Any], student_id: str, data: StudentUpdateRequest) -> Optional[dict]:
    record = store[_STUDENTS].get(student_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        if value is not None:
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _student_response(record)


def delete_student(store: dict[str, Any], student_id: str) -> bool:
    if student_id not in store[_STUDENTS]:
        return False
    
    # Cascade delete registrations
    to_delete_reg = [rid for rid, r in store[_REGISTRATIONS].items() if r["student_id"] == student_id]
    for rid in to_delete_reg:
        del store[_REGISTRATIONS][rid]
    
    # Cascade delete results
    to_delete_res = [rid for rid, r in store[_RESULTS].items() if r["student_id"] == student_id]
    for rid in to_delete_res:
        del store[_RESULTS][rid]
    
    del store[_STUDENTS][student_id]
    return True


# Exam functions
def create_exam(store: dict[str, Any], data: ExamCreateRequest) -> Optional[dict]:
    # Check code uniqueness
    for exam in store[_EXAMS].values():
        if exam["code"].lower() == data.code.lower():
            return None
    
    # Validate passing_score <= max_score
    if data.passing_score > data.max_score:
        return {"error": "Passing score cannot exceed max score"}
    
    # Validate registration_deadline <= exam_date
    if data.registration_deadline and data.registration_deadline > data.exam_date:
        return {"error": "Registration deadline must be before exam date"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "name": data.name,
        "code": data.code,
        "description": data.description,
        "exam_date": data.exam_date,
        "duration_minutes": data.duration_minutes,
        "location": data.location,
        "max_score": data.max_score,
        "passing_score": data.passing_score,
        "registration_deadline": data.registration_deadline,
        "status": data.status or "draft",
        "created_at": now,
        "updated_at": now,
    }
    store[_EXAMS][record_id] = record
    return _exam_response(store, record)


def _exam_response(store: dict[str, Any], record: dict) -> dict:
    registered_count = sum(1 for r in store[_REGISTRATIONS].values() 
                          if r["exam_id"] == record["id"] and r["status"] != "cancelled")
    return {**record, "registered_count": registered_count}


def get_exams(store: dict[str, Any], search: str = None, status: str = None,
              sort_by: str = "exam_date", order: str = "asc",
              page: int = 1, page_size: int = 20) -> dict:
    items = [_exam_response(store, e) for e in store[_EXAMS].values()]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("name", "").lower() or
                 search_lower in i.get("code", "").lower()]
    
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
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def get_exam(store: dict[str, Any], exam_id: str) -> Optional[dict]:
    record = store[_EXAMS].get(exam_id)
    if record:
        return _exam_response(store, record)
    return None


def update_exam(store: dict[str, Any], exam_id: str, data: ExamUpdateRequest) -> Optional[dict]:
    record = store[_EXAMS].get(exam_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate passing_score <= max_score
    new_passing = update_data.get("passing_score", record["passing_score"])
    new_max = update_data.get("max_score", record["max_score"])
    if new_passing > new_max:
        return {"error": "Passing score cannot exceed max score"}
    
    # Validate registration_deadline <= exam_date
    new_deadline = update_data.get("registration_deadline", record.get("registration_deadline"))
    new_exam_date = update_data.get("exam_date", record["exam_date"])
    if new_deadline and new_exam_date and new_deadline > new_exam_date:
        return {"error": "Registration deadline must be before exam date"}
    
    for field, value in update_data.items():
        if field != "code":  # code is immutable
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _exam_response(store, record)


def delete_exam(store: dict[str, Any], exam_id: str) -> Optional[Any]:
    record = store[_EXAMS].get(exam_id)
    if not record:
        return None
    
    # Check if exam has registrations and is not draft
    has_registrations = any(r["exam_id"] == exam_id for r in store[_REGISTRATIONS].values())
    if has_registrations and record["status"] != "draft":
        return {"error": "Cannot delete exam with existing registrations unless draft status"}
    
    # Cascade delete registrations
    to_delete_reg = [rid for rid, r in store[_REGISTRATIONS].items() if r["exam_id"] == exam_id]
    for rid in to_delete_reg:
        del store[_REGISTRATIONS][rid]
    
    # Cascade delete results
    to_delete_res = [rid for rid, r in store[_RESULTS].items() if r["exam_id"] == exam_id]
    for rid in to_delete_res:
        del store[_RESULTS][rid]
    
    del store[_EXAMS][exam_id]
    return True


# Registration functions
def create_registration(store: dict[str, Any], data: RegistrationCreateRequest) -> Optional[dict]:
    # Verify student exists
    student = store[_STUDENTS].get(data.student_id)
    if not student:
        return {"error": "Student not found", "code": 404}
    
    # Verify exam exists
    exam = store[_EXAMS].get(data.exam_id)
    if not exam:
        return {"error": "Exam not found", "code": 404}
    
    # Check exam is published
    if exam["status"] != "published":
        return {"error": "Cannot register for non-published exam"}
    
    # Check registration deadline
    if exam.get("registration_deadline"):
        if datetime.utcnow() > exam["registration_deadline"]:
            return {"error": "Registration deadline has passed"}
    
    # Check for duplicate registration
    for reg in store[_REGISTRATIONS].values():
        if reg["student_id"] == data.student_id and reg["exam_id"] == data.exam_id:
            return {"error": "Student already registered for this exam"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "student_id": data.student_id,
        "exam_id": data.exam_id,
        "status": "pending",
        "registered_at": now,
        "updated_at": now,
    }
    store[_REGISTRATIONS][record_id] = record
    return _registration_response(store, record)


def _registration_response(store: dict[str, Any], record: dict) -> dict:
    student = store[_STUDENTS].get(record["student_id"], {})
    exam = store[_EXAMS].get(record["exam_id"], {})
    return {
        **record,
        "student_name": f"{student.get('first_name', '')} {student.get('last_name', '')}".strip(),
        "student_email": student.get("email", ""),
        "exam_name": exam.get("name", ""),
        "exam_code": exam.get("code", ""),
        "exam_date": exam.get("exam_date"),
    }


def get_registrations(store: dict[str, Any], student_id: str = None, exam_id: str = None,
                      status: str = None, sort_by: str = "registered_at", order: str = "desc",
                      page: int = 1, page_size: int = 20) -> dict:
    items = [_registration_response(store, r) for r in store[_REGISTRATIONS].values()]
    
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    
    if exam_id:
        items = [i for i in items if i.get("exam_id") == exam_id]
    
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
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def get_registration(store: dict[str, Any], registration_id: str) -> Optional[dict]:
    record = store[_REGISTRATIONS].get(registration_id)
    if record:
        return _registration_response(store, record)
    return None


def update_registration(store: dict[str, Any], registration_id: str, data: RegistrationUpdateRequest) -> Optional[dict]:
    record = store[_REGISTRATIONS].get(registration_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        if value is not None:
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _registration_response(store, record)


def delete_registration(store: dict[str, Any], registration_id: str) -> bool:
    if registration_id not in store[_REGISTRATIONS]:
        return False
    
    # Delete associated result if exists
    reg = store[_REGISTRATIONS][registration_id]
    to_delete_res = [rid for rid, r in store[_RESULTS].items() 
                     if r["student_id"] == reg["student_id"] and r["exam_id"] == reg["exam_id"]]
    for rid in to_delete_res:
        del store[_RESULTS][rid]
    
    del store[_REGISTRATIONS][registration_id]
    return True


# Result functions
def create_result(store: dict[str, Any], data: ResultCreateRequest) -> Optional[dict]:
    # Verify student exists
    student = store[_STUDENTS].get(data.student_id)
    if not student:
        return {"error": "Student not found", "code": 404}
    
    # Verify exam exists
    exam = store[_EXAMS].get(data.exam_id)
    if not exam:
        return {"error": "Exam not found", "code": 404}
    
    # Verify registration exists with status='confirmed'
    has_confirmed_reg = any(
        r["student_id"] == data.student_id and r["exam_id"] == data.exam_id and r["status"] == "confirmed"
        for r in store[_REGISTRATIONS].values()
    )
    if not has_confirmed_reg:
        return {"error": "No confirmed registration found for this student and exam"}
    
    # Check for duplicate result
    for res in store[_RESULTS].values():
        if res["student_id"] == data.student_id and res["exam_id"] == data.exam_id:
            return {"error": "Result already exists for this student and exam"}
    
    # Validate score <= max_score
    if data.score > exam["max_score"]:
        return {"error": "Score cannot exceed exam max score"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "student_id": data.student_id,
        "exam_id": data.exam_id,
        "score": data.score,
        "remarks": data.remarks,
        "status": "pending",
        "published_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_RESULTS][record_id] = record
    return _result_response(store, record)


def _result_response(store: dict[str, Any], record: dict) -> dict:
    student = store[_STUDENTS].get(record["student_id"], {})
    exam = store[_EXAMS].get(record["exam_id"], {})
    max_score = exam.get("max_score", 100)
    passing_score = exam.get("passing_score", 0)
    score = record.get("score", 0)
    passed = score >= passing_score
    percentage = (score / max_score * 100) if max_score > 0 else 0
    
    return {
        **record,
        "student_name": f"{student.get('first_name', '')} {student.get('last_name', '')}".strip(),
        "student_email": student.get("email", ""),
        "exam_name": exam.get("name", ""),
        "exam_code": exam.get("code", ""),
        "max_score": max_score,
        "passing_score": passing_score,
        "passed": passed,
        "percentage": round(percentage, 2),
    }


def get_results(store: dict[str, Any], student_id: str = None, exam_id: str = None,
                status: str = None, passed: bool = None, sort_by: str = "created_at", order: str = "desc",
                page: int = 1, page_size: int = 20) -> dict:
    items = [_result_response(store, r) for r in store[_RESULTS].values()]
    
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    
    if exam_id:
        items = [i for i in items if i.get("exam_id") == exam_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if passed is not None:
        items = [i for i in items if i.get("passed") == passed]
    
    reverse = (order == "desc")
    if sort_by == "score":
        items.sort(key=lambda i: i.get("score") or 0, reverse=reverse)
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
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def get_result(store: dict[str, Any], result_id: str) -> Optional[dict]:
    record = store[_RESULTS].get(result_id)
    if record:
        return _result_response(store, record)
    return None


def update_result(store: dict[str, Any], result_id: str, data: ResultUpdateRequest) -> Optional[dict]:
    record = store[_RESULTS].get(result_id)
    if not record:
        return None
    
    # Cannot update if already published
    if record["status"] == "published":
        return {"error": "Cannot update published result"}
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate score <= max_score
    if "score" in update_data:
        exam = store[_EXAMS].get(record["exam_id"], {})
        if update_data["score"] > exam.get("max_score", 100):
            return {"error": "Score cannot exceed exam max score"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _result_response(store, record)


def delete_result(store: dict[str, Any], result_id: str) -> Optional[Any]:
    record = store[_RESULTS].get(result_id)
    if not record:
        return None
    
    # Only allow delete if pending
    if record["status"] != "pending":
        return {"error": "Cannot delete published result"}
    
    del store[_RESULTS][result_id]
    return True


def publish_result(store: dict[str, Any], result_id: str) -> Optional[dict]:
    record = store[_RESULTS].get(result_id)
    if not record:
        return None
    
    if record["status"] == "published":
        return {"error": "Result is already published"}
    
    record["status"] = "published"
    record["published_at"] = datetime.utcnow()
    record["updated_at"] = datetime.utcnow()
    return _result_response(store, record)


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    students = list(store[_STUDENTS].values())
    exams = list(store[_EXAMS].values())
    registrations = list(store[_REGISTRATIONS].values())
    results = list(store[_RESULTS].values())
    
    total_students = len(students)
    active_students = sum(1 for s in students if s.get("status") == "active")
    total_exams = len(exams)
    
    now = datetime.utcnow()
    upcoming_exams = sum(1 for e in exams 
                        if e.get("exam_date") and e["exam_date"] > now and e.get("status") == "published")
    
    total_registrations = len(registrations)
    pending_results = sum(1 for r in results if r.get("status") == "pending")
    
    # Calculate pass rate from published results
    published_results = [_result_response(store, r) for r in results if r.get("status") == "published"]
    if published_results:
        pass_count = sum(1 for r in published_results if r.get("passed"))
        pass_rate = (pass_count / len(published_results)) * 100
    else:
        pass_rate = 0.0
    
    return {
        "total_students": total_students,
        "active_students": active_students,
        "total_exams": total_exams,
        "upcoming_exams": upcoming_exams,
        "total_registrations": total_registrations,
        "pending_results": pending_results,
        "pass_rate": round(pass_rate, 2)
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[_STUDENTS]:
        return  # Already seeded
    
    now = datetime.utcnow()
    
    # Create sample students
    student1_id = str(uuid.uuid4())
    store[_STUDENTS][student1_id] = {
        "id": student1_id,
        "email": "john.smith@university.edu",
        "password_hash": _hash_password("password123"),
        "first_name": "John",
        "last_name": "Smith",
        "phone": "+1-555-0101",
        "program": "Computer Science",
        "department": "Engineering",
        "status": "active",
        "role": "student",
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=30),
    }
    
    student2_id = str(uuid.uuid4())
    store[_STUDENTS][student2_id] = {
        "id": student2_id,
        "email": "sarah.johnson@university.edu",
        "password_hash": _hash_password("password123"),
        "first_name": "Sarah",
        "last_name": "Johnson",
        "phone": "+1-555-0102",
        "program": "Data Science",
        "department": "Engineering",
        "status": "active",
        "role": "student",
        "created_at": now - timedelta(days=25),
        "updated_at": now - timedelta(days=25),
    }
    
    student3_id = str(uuid.uuid4())
    store[_STUDENTS][student3_id] = {
        "id": student3_id,
        "email": "michael.brown@university.edu",
        "password_hash": _hash_password("password123"),
        "first_name": "Michael",
        "last_name": "Brown",
        "phone": "+1-555-0103",
        "program": "Mathematics",
        "department": "Science",
        "status": "pending",
        "role": "student",
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=5),
    }
    
    student4_id = str(uuid.uuid4())
    store[_STUDENTS][student4_id] = {
        "id": student4_id,
        "email": "emily.davis@university.edu",
        "password_hash": _hash_password("password123"),
        "first_name": "Emily",
        "last_name": "Davis",
        "phone": "+1-555-0104",
        "program": "Computer Science",
        "department": "Engineering",
        "status": "active",
        "role": "student",
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(days=20),
    }
    
    # Create sample exams
    exam1_id = str(uuid.uuid4())
    store[_EXAMS][exam1_id] = {
        "id": exam1_id,
        "name": "Introduction to Programming Final",
        "code": "CS101-FINAL",
        "description": "Final examination for Introduction to Programming course",
        "exam_date": now + timedelta(days=14),
        "duration_minutes": 120,
        "location": "Hall A, Room 101",
        "max_score": 100.0,
        "passing_score": 60.0,
        "registration_deadline": now + timedelta(days=7),
        "status": "published",
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=30),
    }
    
    exam2_id = str(uuid.uuid4())
    store[_EXAMS][exam2_id] = {
        "id": exam2_id,
        "name": "Data Structures Midterm",
        "code": "CS201-MID",
        "description": "Midterm examination covering arrays, linked lists, and trees",
        "exam_date": now + timedelta(days=7),
        "duration_minutes": 90,
        "location": "Hall B, Room 205",
        "max_score": 50.0,
        "passing_score": 25.0,
        "registration_deadline": now + timedelta(days=3),
        "status": "published",
        "created_at": now - timedelta(days=20),
        "updated_at": now - timedelta(days=20),
    }
    
    exam3_id = str(uuid.uuid4())
    store[_EXAMS][exam3_id] = {
        "id": exam3_id,
        "name": "Calculus I Final",
        "code": "MATH101-FINAL",
        "description": "Final examination for Calculus I",
        "exam_date": now - timedelta(days=7),
        "duration_minutes": 180,
        "location": "Hall C, Room 301",
        "max_score": 100.0,
        "passing_score": 50.0,
        "registration_deadline": now - timedelta(days=14),
        "status": "completed",
        "created_at": now - timedelta(days=45),
        "updated_at": now - timedelta(days=7),
    }
    
    exam4_id = str(uuid.uuid4())
    store[_EXAMS][exam4_id] = {
        "id": exam4_id,
        "name": "Machine Learning Basics",
        "code": "CS301-ML",
        "description": "Introduction to machine learning concepts and algorithms",
        "exam_date": now + timedelta(days=30),
        "duration_minutes": 150,
        "location": "Online - Proctored",
        "max_score": 100.0,
        "passing_score": 70.0,
        "registration_deadline": now + timedelta(days=20),
        "status": "draft",
        "created_at": now - timedelta(days=10),
        "updated_at": now - timedelta(days=10),
    }
    
    # Create sample registrations
    reg1_id = str(uuid.uuid4())
    store[_REGISTRATIONS][reg1_id] = {
        "id": reg1_id,
        "student_id": student1_id,
        "exam_id": exam1_id,
        "status": "confirmed",
        "registered_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=3),
    }
    
    reg2_id = str(uuid.uuid4())
    store[_REGISTRATIONS][reg2_id] = {
        "id": reg2_id,
        "student_id": student2_id,
        "exam_id": exam1_id,
        "status": "confirmed",
        "registered_at": now - timedelta(days=4),
        "updated_at": now - timedelta(days=2),
    }
    
    reg3_id = str(uuid.uuid4())
    store[_REGISTRATIONS][reg3_id] = {
        "id": reg3_id,
        "student_id": student1_id,
        "exam_id": exam2_id,
        "status": "pending",
        "registered_at": now - timedelta(days=2),
        "updated_at": now - timedelta(days=2),
    }
    
    reg4_id = str(uuid.uuid4())
    store[_REGISTRATIONS][reg4_id] = {
        "id": reg4_id,
        "student_id": student4_id,
        "exam_id": exam3_id,
        "status": "confirmed",
        "registered_at": now - timedelta(days=20),
        "updated_at": now - timedelta(days=15),
    }
    
    reg5_id = str(uuid.uuid4())
    store[_REGISTRATIONS][reg5_id] = {
        "id": reg5_id,
        "student_id": student1_id,
        "exam_id": exam3_id,
        "status": "confirmed",
        "registered_at": now - timedelta(days=25),
        "updated_at": now - timedelta(days=20),
    }
    
    # Create sample results
    result1_id = str(uuid.uuid4())
    store[_RESULTS][result1_id] = {
        "id": result1_id,
        "student_id": student4_id,
        "exam_id": exam3_id,
        "score": 85.0,
        "remarks": "Excellent performance on integration problems",
        "status": "published",
        "published_at": now - timedelta(days=5),
        "created_at": now - timedelta(days=6),
        "updated_at": now - timedelta(days=5),
    }
    
    result2_id = str(uuid.uuid4())
    store[_RESULTS][result2_id] = {
        "id": result2_id,
        "student_id": student1_id,
        "exam_id": exam3_id,
        "score": 72.0,
        "remarks": "Good understanding, needs improvement on word problems",
        "status": "published",
        "published_at": now - timedelta(days=5),
        "created_at": now - timedelta(days=6),
        "updated_at": now - timedelta(days=5),
    }
    
    result3_id = str(uuid.uuid4())
    store[_RESULTS][result3_id] = {
        "id": result3_id,
        "student_id": student2_id,
        "exam_id": exam3_id,
        "score": 45.0,
        "remarks": "Needs to review derivative concepts",
        "status": "pending",
        "published_at": None,
        "created_at": now - timedelta(days=4),
        "updated_at": now - timedelta(days=4),
    }