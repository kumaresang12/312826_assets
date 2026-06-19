import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    StudentCreate, StudentUpdate, ProfileUpdate,
    OnboardingStepCreate, OnboardingStepUpdate, OnboardingProgressUpdate,
    CourseCreate, CourseUpdate, EnrollmentCreate, EnrollmentUpdate,
    DocumentCreate, DocumentUpdate
)


# Helper functions
def _compute_student_onboarding(store: dict[str, Any], student_id: str) -> tuple[str, int]:
    """Compute onboarding_status and onboarding_progress_percentage for a student."""
    steps = list(store["onboarding_steps"].values())
    required_steps = [s for s in steps if s.get("required", True)]
    
    if not required_steps:
        return ("completed", 100)
    
    progress_records = [
        p for p in store["onboarding_progress"].values() 
        if p["student_id"] == student_id
    ]
    
    completed_count = 0
    for step in required_steps:
        progress = next((p for p in progress_records if p["step_id"] == step["id"]), None)
        if progress and progress["status"] == "completed":
            completed_count += 1
    
    percentage = int((completed_count / len(required_steps)) * 100)
    
    if completed_count == 0:
        status = "not_started"
    elif completed_count == len(required_steps):
        status = "completed"
    else:
        status = "in_progress"
    
    return (status, percentage)


def _enrich_student(store: dict[str, Any], student: dict) -> dict:
    """Add computed onboarding fields to student dict."""
    onboarding_status, onboarding_progress_percentage = _compute_student_onboarding(store, student["id"])
    return {
        **student,
        "onboarding_status": onboarding_status,
        "onboarding_progress_percentage": onboarding_progress_percentage
    }


def _enrich_course(store: dict[str, Any], course: dict) -> dict:
    """Add computed fields to course dict."""
    enrolled_count = sum(
        1 for e in store["enrollments"].values() 
        if e["course_id"] == course["id"] and e["status"] != "dropped"
    )
    available_seats = None
    if course.get("capacity") is not None:
        available_seats = course["capacity"] - enrolled_count
    return {
        **course,
        "enrolled_count": enrolled_count,
        "available_seats": available_seats
    }


def _get_student_name(store: dict[str, Any], student_id: str) -> str:
    """Get full name of a student."""
    student = store["students"].get(student_id)
    if student:
        return f"{student['first_name']} {student['last_name']}"
    return "Unknown"


# Student functions
def create_student(store: dict[str, Any], data: StudentCreate) -> Optional[dict]:
    # Check email uniqueness
    for student in store["students"].values():
        if student["email"].lower() == data.email.lower():
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "email": data.email,
        "first_name": data.first_name,
        "last_name": data.last_name,
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    store["students"][record_id] = record
    
    # Create empty profile
    profile_id = str(uuid.uuid4())
    profile = {
        "id": profile_id,
        "student_id": record_id,
        "phone_number": data.phone_number,
        "date_of_birth": data.date_of_birth,
        "address": None,
        "city": None,
        "state": None,
        "postal_code": None,
        "country": None,
        "bio": None,
        "emergency_contact_name": None,
        "emergency_contact_phone": None,
        "created_at": now,
        "updated_at": now,
    }
    store["profiles"][profile_id] = profile
    
    # Initialize onboarding progress for all existing steps
    for step in store["onboarding_steps"].values():
        progress_id = str(uuid.uuid4())
        progress = {
            "id": progress_id,
            "student_id": record_id,
            "step_id": step["id"],
            "status": "pending",
            "started_at": None,
            "completed_at": None,
            "data": {},
            "created_at": now,
            "updated_at": now,
        }
        store["onboarding_progress"][progress_id] = progress
    
    return _enrich_student(store, record)


def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    student = store["students"].get(student_id)
    if not student:
        return None
    return _enrich_student(store, student)


def get_students(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    onboarding_status: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = [_enrich_student(store, s) for s in store["students"].values()]
    
    if search:
        search_lower = search.lower()
        items = [
            i for i in items 
            if search_lower in i.get("first_name", "").lower() or
               search_lower in i.get("last_name", "").lower() or
               search_lower in i.get("email", "").lower()
        ]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if onboarding_status:
        items = [i for i in items if i.get("onboarding_status") == onboarding_status]
    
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
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_student(store, record)


def delete_student(store: dict[str, Any], student_id: str) -> bool:
    if student_id not in store["students"]:
        return False
    
    del store["students"][student_id]
    
    # Cascade delete profile
    profiles_to_delete = [p_id for p_id, p in store["profiles"].items() if p["student_id"] == student_id]
    for p_id in profiles_to_delete:
        del store["profiles"][p_id]
    
    # Cascade delete onboarding progress
    progress_to_delete = [p_id for p_id, p in store["onboarding_progress"].items() if p["student_id"] == student_id]
    for p_id in progress_to_delete:
        del store["onboarding_progress"][p_id]
    
    # Cascade delete enrollments and update course counts
    enrollments_to_delete = [e_id for e_id, e in store["enrollments"].items() if e["student_id"] == student_id]
    for e_id in enrollments_to_delete:
        del store["enrollments"][e_id]
    
    # Cascade delete documents
    docs_to_delete = [d_id for d_id, d in store["documents"].items() if d["student_id"] == student_id]
    for d_id in docs_to_delete:
        del store["documents"][d_id]
    
    return True


# Profile functions
def get_student_profile(store: dict[str, Any], student_id: str) -> Optional[dict]:
    if student_id not in store["students"]:
        return None
    
    for profile in store["profiles"].values():
        if profile["student_id"] == student_id:
            return profile
    return None


def update_student_profile(store: dict[str, Any], student_id: str, data: ProfileUpdate) -> Optional[dict]:
    if student_id not in store["students"]:
        return None
    
    profile = None
    for p in store["profiles"].values():
        if p["student_id"] == student_id:
            profile = p
            break
    
    if not profile:
        # Create profile if not exists
        profile_id = str(uuid.uuid4())
        now = datetime.utcnow()
        profile = {
            "id": profile_id,
            "student_id": student_id,
            "phone_number": None,
            "date_of_birth": None,
            "address": None,
            "city": None,
            "state": None,
            "postal_code": None,
            "country": None,
            "bio": None,
            "emergency_contact_name": None,
            "emergency_contact_phone": None,
            "created_at": now,
            "updated_at": now,
        }
        store["profiles"][profile_id] = profile
    
    for field, value in data.model_dump(exclude_unset=True).items():
        profile[field] = value
    profile["updated_at"] = datetime.utcnow()
    
    return profile


# Onboarding Step functions
def create_onboarding_step(store: dict[str, Any], data: OnboardingStepCreate) -> Optional[dict]:
    # Check order_index uniqueness
    for step in store["onboarding_steps"].values():
        if step["order_index"] == data.order_index:
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "title": data.title,
        "description": data.description,
        "order_index": data.order_index,
        "required": data.required,
        "created_at": now,
    }
    store["onboarding_steps"][record_id] = record
    
    # Create pending progress records for all existing students
    for student_id in store["students"].keys():
        progress_id = str(uuid.uuid4())
        progress = {
            "id": progress_id,
            "student_id": student_id,
            "step_id": record_id,
            "status": "pending",
            "started_at": None,
            "completed_at": None,
            "data": {},
            "created_at": now,
            "updated_at": now,
        }
        store["onboarding_progress"][progress_id] = progress
    
    return record


def get_onboarding_step(store: dict[str, Any], step_id: str) -> Optional[dict]:
    return store["onboarding_steps"].get(step_id)


def get_onboarding_steps(store: dict[str, Any]) -> dict:
    items = list(store["onboarding_steps"].values())
    items.sort(key=lambda i: i.get("order_index", 0))
    return {
        "items": items,
        "total": len(items)
    }


def update_onboarding_step(store: dict[str, Any], step_id: str, data: OnboardingStepUpdate) -> Optional[Any]:
    record = store["onboarding_steps"].get(step_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check order_index uniqueness if being updated
    if "order_index" in update_data:
        for step in store["onboarding_steps"].values():
            if step["id"] != step_id and step["order_index"] == update_data["order_index"]:
                return "duplicate"
    
    for field, value in update_data.items():
        record[field] = value
    
    return record


def delete_onboarding_step(store: dict[str, Any], step_id: str) -> bool:
    if step_id not in store["onboarding_steps"]:
        return False
    
    del store["onboarding_steps"][step_id]
    
    # Cascade delete progress records
    progress_to_delete = [p_id for p_id, p in store["onboarding_progress"].items() if p["step_id"] == step_id]
    for p_id in progress_to_delete:
        del store["onboarding_progress"][p_id]
    
    return True


# Onboarding Progress functions
def get_student_onboarding_progress(store: dict[str, Any], student_id: str) -> Optional[dict]:
    if student_id not in store["students"]:
        return None
    
    steps = list(store["onboarding_steps"].values())
    steps.sort(key=lambda s: s.get("order_index", 0))
    
    progress_records = [
        p for p in store["onboarding_progress"].values() 
        if p["student_id"] == student_id
    ]
    
    items = []
    for step in steps:
        progress = next((p for p in progress_records if p["step_id"] == step["id"]), None)
        if progress:
            items.append({
                **progress,
                "step_title": step["title"],
                "step_order_index": step["order_index"]
            })
        else:
            # Create missing progress record
            now = datetime.utcnow()
            progress_id = str(uuid.uuid4())
            new_progress = {
                "id": progress_id,
                "student_id": student_id,
                "step_id": step["id"],
                "status": "pending",
                "started_at": None,
                "completed_at": None,
                "data": {},
                "created_at": now,
                "updated_at": now,
            }
            store["onboarding_progress"][progress_id] = new_progress
            items.append({
                **new_progress,
                "step_title": step["title"],
                "step_order_index": step["order_index"]
            })
    
    items.sort(key=lambda i: i.get("step_order_index", 0))
    
    required_steps = [s for s in steps if s.get("required", True)]
    completed_count = sum(
        1 for item in items 
        if item["status"] == "completed" and 
           any(s["id"] == item["step_id"] and s.get("required", True) for s in steps)
    )
    
    total_required = len(required_steps)
    overall_percentage = int((completed_count / total_required) * 100) if total_required > 0 else 100
    
    return {
        "items": items,
        "total_steps": len(steps),
        "completed_steps": completed_count,
        "overall_progress_percentage": overall_percentage
    }


def update_student_onboarding_progress(
    store: dict[str, Any], student_id: str, step_id: str, data: OnboardingProgressUpdate
) -> Optional[dict]:
    if student_id not in store["students"]:
        return None
    if step_id not in store["onboarding_steps"]:
        return None
    
    step = store["onboarding_steps"][step_id]
    
    # Find existing progress or create new
    progress = None
    for p in store["onboarding_progress"].values():
        if p["student_id"] == student_id and p["step_id"] == step_id:
            progress = p
            break
    
    now = datetime.utcnow()
    
    if not progress:
        progress_id = str(uuid.uuid4())
        progress = {
            "id": progress_id,
            "student_id": student_id,
            "step_id": step_id,
            "status": "pending",
            "started_at": None,
            "completed_at": None,
            "data": {},
            "created_at": now,
            "updated_at": now,
        }
        store["onboarding_progress"][progress_id] = progress
    
    # Update status
    old_status = progress["status"]
    progress["status"] = data.status
    progress["updated_at"] = now
    
    if data.data is not None:
        progress["data"] = data.data
    
    # Set started_at on first in_progress
    if data.status == "in_progress" and progress["started_at"] is None:
        progress["started_at"] = now
    
    # Set completed_at when completed
    if data.status == "completed":
        progress["completed_at"] = now
    
    return {
        **progress,
        "step_title": step["title"],
        "step_order_index": step["order_index"]
    }


# Course functions
def create_course(store: dict[str, Any], data: CourseCreate) -> Optional[Any]:
    # Check code uniqueness
    for course in store["courses"].values():
        if course["code"].lower() == data.code.lower():
            return None
    
    # Validate dates
    if data.start_date and data.end_date and data.end_date < data.start_date:
        return "invalid_dates"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "title": data.title,
        "description": data.description,
        "code": data.code,
        "credits": data.credits,
        "status": data.status,
        "start_date": data.start_date,
        "end_date": data.end_date,
        "capacity": data.capacity,
        "created_at": now,
        "updated_at": now,
    }
    store["courses"][record_id] = record
    
    return _enrich_course(store, record)


def get_course(store: dict[str, Any], course_id: str) -> Optional[dict]:
    course = store["courses"].get(course_id)
    if not course:
        return None
    return _enrich_course(store, course)


def get_courses(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = [_enrich_course(store, c) for c in store["courses"].values()]
    
    if search:
        search_lower = search.lower()
        items = [
            i for i in items 
            if search_lower in i.get("title", "").lower() or
               search_lower in i.get("code", "").lower()
        ]
    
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


def update_course(store: dict[str, Any], course_id: str, data: CourseUpdate) -> Optional[dict]:
    record = store["courses"].get(course_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_course(store, record)


def delete_course(store: dict[str, Any], course_id: str) -> Optional[Any]:
    if course_id not in store["courses"]:
        return None
    
    # Check for active enrollments
    active_enrollments = sum(
        1 for e in store["enrollments"].values() 
        if e["course_id"] == course_id and e["status"] != "dropped"
    )
    if active_enrollments > 0:
        return "has_enrollments"
    
    del store["courses"][course_id]
    
    # Cascade delete enrollments
    enrollments_to_delete = [e_id for e_id, e in store["enrollments"].items() if e["course_id"] == course_id]
    for e_id in enrollments_to_delete:
        del store["enrollments"][e_id]
    
    return True


# Enrollment functions
def create_enrollment(store: dict[str, Any], data: EnrollmentCreate) -> Any:
    if data.student_id not in store["students"]:
        return "student_not_found"
    
    if data.course_id not in store["courses"]:
        return "course_not_found"
    
    course = store["courses"][data.course_id]
    
    if course["status"] != "published":
        return "course_not_published"
    
    # Check capacity
    enrolled_count = sum(
        1 for e in store["enrollments"].values() 
        if e["course_id"] == data.course_id and e["status"] != "dropped"
    )
    if course.get("capacity") is not None and enrolled_count >= course["capacity"]:
        return "course_full"
    
    # Check for duplicate enrollment
    for enrollment in store["enrollments"].values():
        if enrollment["student_id"] == data.student_id and enrollment["course_id"] == data.course_id:
            return "duplicate"
    
    student = store["students"][data.student_id]
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "student_id": data.student_id,
        "course_id": data.course_id,
        "status": "enrolled",
        "progress_percentage": 0,
        "grade": None,
        "enrolled_at": now,
        "completed_at": None,
    }
    store["enrollments"][record_id] = record
    
    return {
        **record,
        "student_name": f"{student['first_name']} {student['last_name']}",
        "course_title": course["title"],
        "course_code": course["code"]
    }


def get_enrollment(store: dict[str, Any], enrollment_id: str) -> Optional[dict]:
    enrollment = store["enrollments"].get(enrollment_id)
    if not enrollment:
        return None
    
    student = store["students"].get(enrollment["student_id"])
    course = store["courses"].get(enrollment["course_id"])
    
    return {
        **enrollment,
        "student_name": f"{student['first_name']} {student['last_name']}" if student else "Unknown",
        "course_title": course["title"] if course else "Unknown",
        "course_code": course["code"] if course else "Unknown"
    }


def get_enrollments(
    store: dict[str, Any],
    student_id: str = None,
    course_id: str = None,
    status: str = None,
    sort_by: str = "enrolled_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = []
    for enrollment in store["enrollments"].values():
        student = store["students"].get(enrollment["student_id"])
        course = store["courses"].get(enrollment["course_id"])
        items.append({
            **enrollment,
            "student_name": f"{student['first_name']} {student['last_name']}" if student else "Unknown",
            "course_title": course["title"] if course else "Unknown",
            "course_code": course["code"] if course else "Unknown"
        })
    
    if student_id:
        items = [i for i in items if i["student_id"] == student_id]
    
    if course_id:
        items = [i for i in items if i["course_id"] == course_id]
    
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


def update_enrollment(store: dict[str, Any], enrollment_id: str, data: EnrollmentUpdate) -> Optional[dict]:
    record = store["enrollments"].get(enrollment_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    
    if data.status == "completed":
        record["completed_at"] = datetime.utcnow()
    
    student = store["students"].get(record["student_id"])
    course = store["courses"].get(record["course_id"])
    
    return {
        **record,
        "student_name": f"{student['first_name']} {student['last_name']}" if student else "Unknown",
        "course_title": course["title"] if course else "Unknown",
        "course_code": course["code"] if course else "Unknown"
    }


def delete_enrollment(store: dict[str, Any], enrollment_id: str) -> bool:
    if enrollment_id not in store["enrollments"]:
        return False
    
    del store["enrollments"][enrollment_id]
    return True


# Document functions
def create_document(store: dict[str, Any], data: DocumentCreate) -> Optional[dict]:
    if data.student_id not in store["students"]:
        return None
    
    student = store["students"][data.student_id]
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "student_id": data.student_id,
        "document_type": data.document_type,
        "file_name": data.file_name,
        "file_size": data.file_size,
        "file_type": data.file_type,
        "s3_key": data.s3_key,
        "verification_status": "pending",
        "rejection_reason": None,
        "verified_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["documents"][record_id] = record
    
    return {
        **record,
        "student_name": f"{student['first_name']} {student['last_name']}"
    }


def get_document(store: dict[str, Any], document_id: str) -> Optional[dict]:
    document = store["documents"].get(document_id)
    if not document:
        return None
    
    student = store["students"].get(document["student_id"])
    return {
        **document,
        "student_name": f"{student['first_name']} {student['last_name']}" if student else "Unknown"
    }


def get_documents(
    store: dict[str, Any],
    student_id: str = None,
    document_type: str = None,
    verification_status: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = []
    for document in store["documents"].values():
        student = store["students"].get(document["student_id"])
        items.append({
            **document,
            "student_name": f"{student['first_name']} {student['last_name']}" if student else "Unknown"
        })
    
    if student_id:
        items = [i for i in items if i["student_id"] == student_id]
    
    if document_type:
        items = [i for i in items if i.get("document_type") == document_type]
    
    if verification_status:
        items = [i for i in items if i.get("verification_status") == verification_status]
    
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


def update_document(store: dict[str, Any], document_id: str, data: DocumentUpdate) -> Optional[dict]:
    record = store["documents"].get(document_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    
    if data.verification_status == "verified":
        record["verified_at"] = datetime.utcnow()
        record["rejection_reason"] = None
    elif data.verification_status and data.verification_status != "rejected":
        record["rejection_reason"] = None
    
    record["updated_at"] = datetime.utcnow()
    
    student = store["students"].get(record["student_id"])
    return {
        **record,
        "student_name": f"{student['first_name']} {student['last_name']}" if student else "Unknown"
    }


def delete_document(store: dict[str, Any], document_id: str) -> bool:
    if document_id not in store["documents"]:
        return False
    del store["documents"][document_id]
    return True


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    students = list(store["students"].values())
    total_students = len(students)
    active_students = sum(1 for s in students if s.get("status") == "active")
    
    students_onboarding_complete = 0
    students_onboarding_in_progress = 0
    for student in students:
        onboarding_status, _ = _compute_student_onboarding(store, student["id"])
        if onboarding_status == "completed":
            students_onboarding_complete += 1
        elif onboarding_status == "in_progress":
            students_onboarding_in_progress += 1
    
    courses = list(store["courses"].values())
    total_courses = len(courses)
    published_courses = sum(1 for c in courses if c.get("status") == "published")
    
    total_enrollments = len(store["enrollments"])
    
    pending_documents = sum(
        1 for d in store["documents"].values() 
        if d.get("verification_status") == "pending"
    )
    
    return {
        "total_students": total_students,
        "active_students": active_students,
        "students_onboarding_complete": students_onboarding_complete,
        "students_onboarding_in_progress": students_onboarding_in_progress,
        "total_courses": total_courses,
        "published_courses": published_courses,
        "total_enrollments": total_enrollments,
        "pending_documents": pending_documents
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store["students"]:
        return
    
    now = datetime.utcnow()
    
    # Create onboarding steps
    steps_data = [
        {"title": "Personal Information", "description": "Complete your personal profile information", "order_index": 1, "required": True},
        {"title": "Document Upload", "description": "Upload required identification documents", "order_index": 2, "required": True},
        {"title": "Academic History", "description": "Provide your academic background", "order_index": 3, "required": True},
        {"title": "Course Selection", "description": "Select your initial courses", "order_index": 4, "required": False},
        {"title": "Orientation", "description": "Complete the online orientation module", "order_index": 5, "required": True},
    ]
    
    step_ids = []
    for step_data in steps_data:
        step_id = str(uuid.uuid4())
        store["onboarding_steps"][step_id] = {
            "id": step_id,
            "title": step_data["title"],
            "description": step_data["description"],
            "order_index": step_data["order_index"],
            "required": step_data["required"],
            "created_at": now,
        }
        step_ids.append(step_id)
    
    # Create courses
    courses_data = [
        {"title": "Introduction to Computer Science", "code": "CS101", "credits": 3, "status": "published", "capacity": 30},
        {"title": "Calculus I", "code": "MATH201", "credits": 4, "status": "published", "capacity": 25},
        {"title": "English Composition", "code": "ENG101", "credits": 3, "status": "published", "capacity": 20},
        {"title": "Physics Fundamentals", "code": "PHYS101", "credits": 4, "status": "draft", "capacity": 30},
        {"title": "Introduction to Psychology", "code": "PSY101", "credits": 3, "status": "published", "capacity": 35},
    ]
    
    course_ids = []
    for course_data in courses_data:
        course_id = str(uuid.uuid4())
        store["courses"][course_id] = {
            "id": course_id,
            "title": course_data["title"],
            "description": f"A comprehensive introduction to {course_data['title'].lower()}",
            "code": course_data["code"],
            "credits": course_data["credits"],
            "status": course_data["status"],
            "start_date": date.today() + timedelta(days=30),
            "end_date": date.today() + timedelta(days=120),
            "capacity": course_data["capacity"],
            "created_at": now,
            "updated_at": now,
        }
        course_ids.append(course_id)
    
    # Create students
    students_data = [
        {"email": "john.doe@university.edu", "first_name": "John", "last_name": "Doe", "status": "active"},
        {"email": "jane.smith@university.edu", "first_name": "Jane", "last_name": "Smith", "status": "active"},
        {"email": "michael.johnson@university.edu", "first_name": "Michael", "last_name": "Johnson", "status": "active"},
        {"email": "emily.williams@university.edu", "first_name": "Emily", "last_name": "Williams", "status": "inactive"},
        {"email": "david.brown@university.edu", "first_name": "David", "last_name": "Brown", "status": "active"},
    ]
    
    student_ids = []
    for i, student_data in enumerate(students_data):
        student_id = str(uuid.uuid4())
        store["students"][student_id] = {
            "id": student_id,
            "email": student_data["email"],
            "first_name": student_data["first_name"],
            "last_name": student_data["last_name"],
            "status": student_data["status"],
            "created_at": now - timedelta(days=30 - i * 5),
            "updated_at": now,
        }
        student_ids.append(student_id)
        
        # Create profile
        profile_id = str(uuid.uuid4())
        store["profiles"][profile_id] = {
            "id": profile_id,
            "student_id": student_id,
            "phone_number": f"+1-555-{100 + i:03d}-{1000 + i * 111:04d}",
            "date_of_birth": date(1998 + i, 3 + i, 15 + i),
            "address": f"{100 + i * 10} University Ave",
            "city": "College Town",
            "state": "State",
            "postal_code": f"{10000 + i * 1000}",
            "country": "USA",
            "bio": f"Student interested in various academic pursuits.",
            "emergency_contact_name": f"Parent of {student_data['first_name']}",
            "emergency_contact_phone": f"+1-555-{200 + i:03d}-{2000 + i * 111:04d}",
            "created_at": now,
            "updated_at": now,
        }
        
        # Create onboarding progress
        for j, step_id in enumerate(step_ids):
            progress_id = str(uuid.uuid4())
            if i == 0:  # John - completed all
                status = "completed"
                completed_at = now - timedelta(days=10)
            elif i == 1 and j < 3:  # Jane - 3 completed
                status = "completed"
                completed_at = now - timedelta(days=5)
            elif i == 2 and j < 2:  # Michael - 2 completed
                status = "completed"
                completed_at = now - timedelta(days=3)
            elif i == 2 and j == 2:  # Michael - 1 in progress
                status = "in_progress"
                completed_at = None
            else:
                status = "pending"
                completed_at = None
            
            store["onboarding_progress"][progress_id] = {
                "id": progress_id,
                "student_id": student_id,
                "step_id": step_id,
                "status": status,
                "started_at": now - timedelta(days=20) if status != "pending" else None,
                "completed_at": completed_at,
                "data": {},
                "created_at": now,
                "updated_at": now,
            }
    
    # Create enrollments (only in published courses)
    published_course_ids = [course_ids[0], course_ids[1], course_ids[2], course_ids[4]]
    enrollment_data = [
        (student_ids[0], published_course_ids[0], "enrolled", 45),
        (student_ids[0], published_course_ids[1], "enrolled", 30),
        (student_ids[1], published_course_ids[0], "completed", 100),
        (student_ids[1], published_course_ids[2], "enrolled", 60),
        (student_ids[2], published_course_ids[1], "enrolled", 25),
        (student_ids[4], published_course_ids[0], "enrolled", 15),
        (student_ids[4], published_course_ids[3], "dropped", 10),
    ]
    
    for student_id, course_id, status, progress in enrollment_data:
        enrollment_id = str(uuid.uuid4())
        store["enrollments"][enrollment_id] = {
            "id": enrollment_id,
            "student_id": student_id,
            "course_id": course_id,
            "status": status,
            "progress_percentage": progress,
            "grade": "A" if status == "completed" else None,
            "enrolled_at": now - timedelta(days=15),
            "completed_at": now - timedelta(days=2) if status == "completed" else None,
        }
    
    # Create documents
    documents_data = [
        (student_ids[0], "transcript", "john_transcript.pdf", 245000, "application/pdf", "pending"),
        (student_ids[0], "id", "john_id_card.jpg", 125000, "image/jpeg", "verified"),
        (student_ids[1], "transcript", "jane_transcript.pdf", 198000, "application/pdf", "verified"),
        (student_ids[1], "diploma", "jane_diploma.pdf", 320000, "application/pdf", "pending"),
        (student_ids[2], "proof_of_address", "michael_address.pdf", 89000, "application/pdf", "rejected"),
        (student_ids[4], "id", "david_passport.jpg", 156000, "image/jpeg", "pending"),
    ]
    
    for student_id, doc_type, file_name, file_size, file_type, verification_status in documents_data:
        document_id = str(uuid.uuid4())
        store["documents"][document_id] = {
            "id": document_id,
            "student_id": student_id,
            "document_type": doc_type,
            "file_name": file_name,
            "file_size": file_size,
            "file_type": file_type,
            "s3_key": f"documents/{student_id}/{file_name}",
            "verification_status": verification_status,
            "rejection_reason": "Address document is outdated. Please provide a recent utility bill." if verification_status == "rejected" else None,
            "verified_at": now - timedelta(days=3) if verification_status == "verified" else None,
            "created_at": now - timedelta(days=10),
            "updated_at": now,
        }