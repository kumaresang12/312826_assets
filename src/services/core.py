import uuid
from datetime import datetime, timedelta
from typing import Any, Optional

from src.database import get_store
from src.schemas import (
    StudentCreateRequest, StudentUpdateRequest,
    ExamCreateRequest, ExamUpdateRequest,
    RegistrationCreateRequest, RegistrationUpdateRequest,
    ResultCreateRequest, ResultUpdateRequest,
)

_STUDENTS = "students"
_EXAMS = "exams"
_REGISTRATIONS = "registrations"
_RESULTS = "results"


def _next_student_number(store: dict[str, Any]) -> str:
    count = len(store[_STUDENTS])
    return f"STU-{count + 1:06d}"


def _compute_grade(percentage: float) -> str:
    if percentage >= 90:
        return "A"
    elif percentage >= 80:
        return "B"
    elif percentage >= 70:
        return "C"
    elif percentage >= 60:
        return "D"
    else:
        return "F"


def _get_registered_count(store: dict[str, Any], exam_id: str) -> int:
    count = 0
    for reg in store[_REGISTRATIONS].values():
        if reg["exam_id"] == exam_id and reg["status"] != "cancelled":
            count += 1
    return count


# Student Functions
def create_student(store: dict[str, Any], data: StudentCreateRequest) -> dict:
    email_lower = data.email.lower()
    for student in store[_STUDENTS].values():
        if student["email"].lower() == email_lower:
            return {"error": "Email already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "student_number": _next_student_number(store),
        "email": data.email,
        "full_name": data.full_name,
        "phone": data.phone,
        "program": data.program,
        "department": data.department,
        "status": "pending",
        "created_at": now,
        "updated_at": now,
    }
    store[_STUDENTS][record_id] = record
    return record


def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    return store[_STUDENTS].get(student_id)


def get_students(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    program: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_STUDENTS].values())

    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("full_name", "").lower()
            or search_lower in i.get("email", "").lower()
        ]

    if status:
        items = [i for i in items if i.get("status") == status]

    if program:
        items = [i for i in items if i.get("program") == program]

    reverse = order == "desc"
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
    }


def update_student(store: dict[str, Any], student_id: str, data: StudentUpdateRequest) -> Optional[dict]:
    record = store[_STUDENTS].get(student_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        if value is not None:
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_student(store: dict[str, Any], student_id: str) -> bool:
    if student_id not in store[_STUDENTS]:
        return False
    
    # Cascade delete registrations
    regs_to_delete = [
        reg_id for reg_id, reg in store[_REGISTRATIONS].items()
        if reg["student_id"] == student_id
    ]
    for reg_id in regs_to_delete:
        del store[_REGISTRATIONS][reg_id]
    
    # Cascade delete results
    results_to_delete = [
        res_id for res_id, res in store[_RESULTS].items()
        if res["student_id"] == student_id
    ]
    for res_id in results_to_delete:
        del store[_RESULTS][res_id]
    
    del store[_STUDENTS][student_id]
    return True


# Exam Functions
def create_exam(store: dict[str, Any], data: ExamCreateRequest) -> dict:
    code_lower = data.exam_code.lower()
    for exam in store[_EXAMS].values():
        if exam["exam_code"].lower() == code_lower:
            return {"error": "Exam code already exists"}
    
    if data.passing_score is not None and data.passing_score > data.max_score:
        return {"error": "Passing score cannot exceed max score"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "title": data.title,
        "exam_code": data.exam_code,
        "description": data.description,
        "exam_date": data.exam_date,
        "duration_minutes": data.duration_minutes,
        "max_score": data.max_score,
        "passing_score": data.passing_score,
        "location": data.location,
        "eligible_programs": data.eligible_programs or [],
        "status": "draft",
        "created_at": now,
        "updated_at": now,
    }
    store[_EXAMS][record_id] = record
    return {**record, "registered_count": 0}


def get_exam(store: dict[str, Any], exam_id: str) -> Optional[dict]:
    exam = store[_EXAMS].get(exam_id)
    if not exam:
        return None
    return {**exam, "registered_count": _get_registered_count(store, exam_id)}


def get_exams(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    sort_by: str = "exam_date",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_EXAMS].values())

    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("title", "").lower()
            or search_lower in i.get("exam_code", "").lower()
        ]

    if status:
        items = [i for i in items if i.get("status") == status]

    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    items_with_count = [
        {**item, "registered_count": _get_registered_count(store, item["id"])}
        for item in paginated
    ]

    return {
        "items": items_with_count,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_exam(store: dict[str, Any], exam_id: str, data: ExamUpdateRequest) -> Optional[dict]:
    record = store[_EXAMS].get(exam_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "status" in update_data and update_data["status"] == "draft":
        has_registrations = any(
            reg["exam_id"] == exam_id
            for reg in store[_REGISTRATIONS].values()
        )
        if has_registrations:
            return {"error": "Cannot change status to draft when registrations exist"}
    
    if "passing_score" in update_data and update_data["passing_score"] is not None:
        max_score = update_data.get("max_score", record["max_score"])
        if update_data["passing_score"] > max_score:
            return {"error": "Passing score cannot exceed max score"}
    
    for field, value in update_data.items():
        if value is not None:
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    return {**record, "registered_count": _get_registered_count(store, exam_id)}


def delete_exam(store: dict[str, Any], exam_id: str) -> Optional[Any]:
    record = store[_EXAMS].get(exam_id)
    if not record:
        return None
    
    if record["status"] != "draft":
        return {"error": "Can only delete exams in draft status"}
    
    has_registrations = any(
        reg["exam_id"] == exam_id
        for reg in store[_REGISTRATIONS].values()
    )
    if has_registrations:
        return {"error": "Cannot delete exam with existing registrations"}
    
    del store[_EXAMS][exam_id]
    return True


# Registration Functions
def _enrich_registration(store: dict[str, Any], registration: dict) -> dict:
    student = store[_STUDENTS].get(registration["student_id"], {})
    exam = store[_EXAMS].get(registration["exam_id"], {})
    return {
        **registration,
        "student_name": student.get("full_name", ""),
        "student_number": student.get("student_number", ""),
        "exam_title": exam.get("title", ""),
        "exam_code": exam.get("exam_code", ""),
        "exam_date": exam.get("exam_date", datetime.utcnow()),
    }


def create_registration(store: dict[str, Any], data: RegistrationCreateRequest) -> dict:
    student = store[_STUDENTS].get(data.student_id)
    if not student:
        return {"error": "Student not found"}
    
    exam = store[_EXAMS].get(data.exam_id)
    if not exam:
        return {"error": "Exam not found"}
    
    if exam["status"] != "published":
        return {"error": "Can only register for published exams"}
    
    if exam["eligible_programs"] and len(exam["eligible_programs"]) > 0:
        if student["program"] not in exam["eligible_programs"]:
            return {"error": "Student's program is not eligible for this exam"}
    
    for reg in store[_REGISTRATIONS].values():
        if reg["student_id"] == data.student_id and reg["exam_id"] == data.exam_id:
            return {"error": "Student is already registered for this exam"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "student_id": data.student_id,
        "exam_id": data.exam_id,
        "status": "pending",
        "notes": data.notes,
        "registration_date": now,
        "created_at": now,
        "updated_at": now,
    }
    store[_REGISTRATIONS][record_id] = record
    return _enrich_registration(store, record)


def get_registration(store: dict[str, Any], registration_id: str) -> Optional[dict]:
    registration = store[_REGISTRATIONS].get(registration_id)
    if not registration:
        return None
    return _enrich_registration(store, registration)


def get_registrations(
    store: dict[str, Any],
    student_id: str = None,
    exam_id: str = None,
    status: str = None,
    sort_by: str = "registration_date",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_REGISTRATIONS].values())

    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]

    if exam_id:
        items = [i for i in items if i.get("exam_id") == exam_id]

    if status:
        items = [i for i in items if i.get("status") == status]

    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    enriched = [_enrich_registration(store, item) for item in paginated]

    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_registration(store: dict[str, Any], registration_id: str, data: RegistrationUpdateRequest) -> Optional[dict]:
    record = store[_REGISTRATIONS].get(registration_id)
    if not record:
        return None
    
    exam = store[_EXAMS].get(record["exam_id"])
    if exam and exam["status"] in ["completed", "cancelled"]:
        return {"error": "Cannot update registration for completed or cancelled exam"}
    
    for field, value in data.model_dump(exclude_unset=True).items():
        if value is not None:
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_registration(store, record)


def delete_registration(store: dict[str, Any], registration_id: str) -> Optional[Any]:
    record = store[_REGISTRATIONS].get(registration_id)
    if not record:
        return None
    
    if record["status"] not in ["pending", "confirmed"]:
        return {"error": "Can only delete pending or confirmed registrations"}
    
    exam = store[_EXAMS].get(record["exam_id"])
    if exam and exam["status"] == "completed":
        return {"error": "Cannot delete registration for completed exam"}
    
    del store[_REGISTRATIONS][registration_id]
    return True


# Result Functions
def _enrich_result(store: dict[str, Any], result: dict) -> dict:
    student = store[_STUDENTS].get(result["student_id"], {})
    exam = store[_EXAMS].get(result["exam_id"], {})
    max_score = exam.get("max_score", 100)
    percentage = (result["score"] / max_score * 100) if max_score > 0 else 0
    passing_score = exam.get("passing_score")
    if passing_score is not None:
        passed = result["score"] >= passing_score
    else:
        passed = percentage >= 60
    
    return {
        **result,
        "student_name": student.get("full_name", ""),
        "student_number": student.get("student_number", ""),
        "exam_title": exam.get("title", ""),
        "exam_code": exam.get("exam_code", ""),
        "max_score": max_score,
        "percentage": round(percentage, 2),
        "passed": passed,
    }


def create_result(store: dict[str, Any], data: ResultCreateRequest) -> dict:
    student = store[_STUDENTS].get(data.student_id)
    if not student:
        return {"error": "Student not found"}
    
    exam = store[_EXAMS].get(data.exam_id)
    if not exam:
        return {"error": "Exam not found"}
    
    if exam["status"] != "completed":
        return {"error": "Can only create results for completed exams"}
    
    registration_exists = False
    for reg in store[_REGISTRATIONS].values():
        if (reg["student_id"] == data.student_id and 
            reg["exam_id"] == data.exam_id and 
            reg["status"] == "completed"):
            registration_exists = True
            break
    
    if not registration_exists:
        return {"error": "No completed registration found for this student and exam"}
    
    for res in store[_RESULTS].values():
        if res["student_id"] == data.student_id and res["exam_id"] == data.exam_id:
            return {"error": "Result already exists for this student and exam"}
    
    max_score = exam["max_score"]
    percentage = (data.score / max_score * 100) if max_score > 0 else 0
    grade = _compute_grade(percentage)
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "student_id": data.student_id,
        "exam_id": data.exam_id,
        "score": data.score,
        "grade": grade,
        "remarks": data.remarks,
        "status": "pending",
        "created_at": now,
        "updated_at": now,
    }
    store[_RESULTS][record_id] = record
    return _enrich_result(store, record)


def get_result(store: dict[str, Any], result_id: str) -> Optional[dict]:
    result = store[_RESULTS].get(result_id)
    if not result:
        return None
    return _enrich_result(store, result)


def get_results(
    store: dict[str, Any],
    student_id: str = None,
    exam_id: str = None,
    status: str = None,
    grade: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_RESULTS].values())

    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]

    if exam_id:
        items = [i for i in items if i.get("exam_id") == exam_id]

    if status:
        items = [i for i in items if i.get("status") == status]

    if grade:
        items = [i for i in items if i.get("grade") == grade]

    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    enriched = [_enrich_result(store, item) for item in paginated]

    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_result(store: dict[str, Any], result_id: str, data: ResultUpdateRequest) -> Optional[dict]:
    record = store[_RESULTS].get(result_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    if "score" in update_data:
        exam = store[_EXAMS].get(record["exam_id"])
        if exam:
            max_score = exam["max_score"]
            percentage = (update_data["score"] / max_score * 100) if max_score > 0 else 0
            record["grade"] = _compute_grade(percentage)
    
    for field, value in update_data.items():
        if value is not None:
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_result(store, record)


def delete_result(store: dict[str, Any], result_id: str) -> Optional[Any]:
    record = store[_RESULTS].get(result_id)
    if not record:
        return None
    
    if record["status"] != "pending":
        return {"error": "Can only delete pending results"}
    
    del store[_RESULTS][result_id]
    return True


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    students = list(store[_STUDENTS].values())
    exams = list(store[_EXAMS].values())
    registrations = list(store[_REGISTRATIONS].values())
    results = list(store[_RESULTS].values())
    
    total_students = len(students)
    active_students = sum(1 for s in students if s["status"] == "active")
    total_exams = len(exams)
    
    now = datetime.utcnow()
    upcoming_exams = sum(
        1 for e in exams
        if e["status"] == "published" and e["exam_date"] > now
    )
    
    total_registrations = len(registrations)
    pending_results = sum(1 for r in results if r["status"] == "pending")
    
    recent_exams_raw = sorted(exams, key=lambda x: x["created_at"], reverse=True)[:5]
    recent_exams = [
        {**e, "registered_count": _get_registered_count(store, e["id"])}
        for e in recent_exams_raw
    ]
    
    recent_registrations_raw = sorted(registrations, key=lambda x: x["created_at"], reverse=True)[:5]
    recent_registrations = [_enrich_registration(store, r) for r in recent_registrations_raw]
    
    return {
        "total_students": total_students,
        "active_students": active_students,
        "total_exams": total_exams,
        "upcoming_exams": upcoming_exams,
        "total_registrations": total_registrations,
        "pending_results": pending_results,
        "recent_exams": recent_exams,
        "recent_registrations": recent_registrations,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store[_STUDENTS]:
        return
    
    now = datetime.utcnow()
    
    # Create students
    students_data = [
        StudentCreateRequest(
            email="john.smith@university.edu",
            full_name="John Smith",
            phone="+1-555-0101",
            program="Computer Science",
            department="Engineering",
        ),
        StudentCreateRequest(
            email="jane.doe@university.edu",
            full_name="Jane Doe",
            phone="+1-555-0102",
            program="Mathematics",
            department="Science",
        ),
        StudentCreateRequest(
            email="bob.wilson@university.edu",
            full_name="Bob Wilson",
            phone="+1-555-0103",
            program="Computer Science",
            department="Engineering",
        ),
        StudentCreateRequest(
            email="alice.johnson@university.edu",
            full_name="Alice Johnson",
            phone="+1-555-0104",
            program="Physics",
            department="Science",
        ),
        StudentCreateRequest(
            email="charlie.brown@university.edu",
            full_name="Charlie Brown",
            phone="+1-555-0105",
            program="Computer Science",
            department="Engineering",
        ),
    ]
    
    created_students = []
    for student_data in students_data:
        student = create_student(store, student_data)
        created_students.append(student)
    
    # Activate some students
    for i, student in enumerate(created_students[:3]):
        update_student(store, student["id"], StudentUpdateRequest(status="active"))
    
    # Create exams
    exams_data = [
        ExamCreateRequest(
            title="Introduction to Programming",
            exam_code="CS101",
            description="Basic programming concepts and fundamentals",
            exam_date=now + timedelta(days=30),
            duration_minutes=120,
            max_score=100,
            passing_score=60,
            location="Hall A, Building 1",
            eligible_programs=["Computer Science", "Mathematics"],
        ),
        ExamCreateRequest(
            title="Data Structures and Algorithms",
            exam_code="CS201",
            description="Advanced data structures and algorithmic analysis",
            exam_date=now + timedelta(days=45),
            duration_minutes=180,
            max_score=100,
            passing_score=65,
            location="Hall B, Building 2",
            eligible_programs=["Computer Science"],
        ),
        ExamCreateRequest(
            title="Linear Algebra",
            exam_code="MATH201",
            description="Vectors, matrices, and linear transformations",
            exam_date=now + timedelta(days=15),
            duration_minutes=150,
            max_score=100,
            passing_score=50,
            location="Hall C, Building 1",
            eligible_programs=["Mathematics", "Physics", "Computer Science"],
        ),
        ExamCreateRequest(
            title="Classical Mechanics",
            exam_code="PHYS101",
            description="Newton's laws and classical mechanics",
            exam_date=now - timedelta(days=10),
            duration_minutes=120,
            max_score=100,
            passing_score=55,
            location="Physics Lab, Building 3",
            eligible_programs=["Physics"],
        ),
    ]
    
    created_exams = []
    for exam_data in exams_data:
        exam = create_exam(store, exam_data)
        created_exams.append(exam)
    
    # Publish some exams
    update_exam(store, created_exams[0]["id"], ExamUpdateRequest(status="published"))
    update_exam(store, created_exams[1]["id"], ExamUpdateRequest(status="published"))
    update_exam(store, created_exams[2]["id"], ExamUpdateRequest(status="published"))
    update_exam(store, created_exams[3]["id"], ExamUpdateRequest(status="completed"))
    
    # Create registrations for published exams
    reg1 = create_registration(store, RegistrationCreateRequest(
        student_id=created_students[0]["id"],
        exam_id=created_exams[0]["id"],
        notes="First attempt"
    ))
    
    reg2 = create_registration(store, RegistrationCreateRequest(
        student_id=created_students[2]["id"],
        exam_id=created_exams[0]["id"],
        notes="Retake"
    ))
    
    reg3 = create_registration(store, RegistrationCreateRequest(
        student_id=created_students[0]["id"],
        exam_id=created_exams[1]["id"],
    ))
    
    reg4 = create_registration(store, RegistrationCreateRequest(
        student_id=created_students[1]["id"],
        exam_id=created_exams[2]["id"],
    ))
    
    # Create a completed registration for the completed exam
    phys_student = created_students[3]  # Alice Johnson - Physics
    phys_exam = created_exams[3]  # PHYS101 - completed
    
    # Update exam to published first to allow registration
    store[_EXAMS][phys_exam["id"]]["status"] = "published"
    reg5 = create_registration(store, RegistrationCreateRequest(
        student_id=phys_student["id"],
        exam_id=phys_exam["id"],
    ))
    # Mark registration as completed
    if not isinstance(reg5, dict) or "error" not in reg5:
        update_registration(store, reg5["id"], RegistrationUpdateRequest(status="completed"))
    # Set exam back to completed
    store[_EXAMS][phys_exam["id"]]["status"] = "completed"
    
    # Confirm some registrations
    if not isinstance(reg1, dict) or "error" not in reg1:
        update_registration(store, reg1["id"], RegistrationUpdateRequest(status="confirmed"))
    if not isinstance(reg2, dict) or "error" not in reg2:
        update_registration(store, reg2["id"], RegistrationUpdateRequest(status="confirmed"))
    
    # Create a result for the completed exam
    if not isinstance(reg5, dict) or "error" not in reg5:
        create_result(store, ResultCreateRequest(
            student_id=phys_student["id"],
            exam_id=phys_exam["id"],
            score=78,
            remarks="Good performance overall"
        ))