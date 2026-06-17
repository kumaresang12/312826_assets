import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, Union
from src.schemas import (
    StudentCreate, StudentUpdate,
    DocumentCreate, DocumentUpdate,
    OrientationSessionCreate, OrientationSessionUpdate,
    EnrollmentUpdate,
)
from src.database import get_store

_STUDENTS = "students"
_DOCUMENTS = "documents"
_ORIENTATION_SESSIONS = "orientation_sessions"
_ENROLLMENTS = "enrollments"


def _next_student_number(store: dict[str, Any]) -> str:
    count = len(store[_STUDENTS])
    return f"STU-{count + 1:04d}"


def _get_student_name(store: dict[str, Any], student_id: str) -> str:
    student = store[_STUDENTS].get(student_id)
    if student:
        return f"{student['first_name']} {student['last_name']}"
    return ""


def _get_student_email(store: dict[str, Any], student_id: str) -> str:
    student = store[_STUDENTS].get(student_id)
    if student:
        return student["email"]
    return ""


def _get_enrolled_count(store: dict[str, Any], session_id: str) -> int:
    return sum(1 for e in store[_ENROLLMENTS].values() if e["session_id"] == session_id)


def _get_session_enrollments(store: dict[str, Any], session_id: str) -> list[dict]:
    enrollments = []
    for e in store[_ENROLLMENTS].values():
        if e["session_id"] == session_id:
            enrollments.append({
                **e,
                "student_name": _get_student_name(store, e["student_id"]),
                "student_email": _get_student_email(store, e["student_id"]),
            })
    return enrollments


# Student Functions
def create_student(store: dict[str, Any], data: StudentCreate) -> Optional[dict]:
    # Check email uniqueness
    for student in store[_STUDENTS].values():
        if student["email"].lower() == data.email.lower():
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "student_number": _next_student_number(store),
        **data.model_dump(),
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
    
    # Search by name or email
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("first_name", "").lower()
            or search_lower in i.get("last_name", "").lower()
            or search_lower in i.get("email", "").lower()
        ]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by program
    if program:
        items = [i for i in items if i.get("program") == program]
    
    # Sort
    reverse = order == "desc"
    if sort_by == "last_name":
        items.sort(key=lambda i: i.get("last_name", "").lower(), reverse=reverse)
    elif sort_by == "status":
        items.sort(key=lambda i: i.get("status", ""), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    
    # Paginate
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


def update_student(store: dict[str, Any], student_id: str, data: StudentUpdate) -> Optional[dict]:
    record = store[_STUDENTS].get(student_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_student(store: dict[str, Any], student_id: str) -> bool:
    if student_id not in store[_STUDENTS]:
        return False
    
    # Cascade delete documents
    doc_ids_to_delete = [
        doc_id for doc_id, doc in store[_DOCUMENTS].items()
        if doc["student_id"] == student_id
    ]
    for doc_id in doc_ids_to_delete:
        del store[_DOCUMENTS][doc_id]
    
    # Cascade delete enrollments
    enrollment_ids_to_delete = [
        e_id for e_id, e in store[_ENROLLMENTS].items()
        if e["student_id"] == student_id
    ]
    for e_id in enrollment_ids_to_delete:
        del store[_ENROLLMENTS][e_id]
    
    del store[_STUDENTS][student_id]
    return True


# Document Functions
def create_document(store: dict[str, Any], data: DocumentCreate) -> Optional[dict]:
    # Validate student exists
    if data.student_id not in store[_STUDENTS]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "pending_review",
        "review_notes": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_DOCUMENTS][record_id] = record
    
    # Return with computed student_name
    return {
        **record,
        "student_name": _get_student_name(store, data.student_id),
    }


def get_document(store: dict[str, Any], document_id: str) -> Optional[dict]:
    record = store[_DOCUMENTS].get(document_id)
    if not record:
        return None
    return {
        **record,
        "student_name": _get_student_name(store, record["student_id"]),
    }


def get_documents(
    store: dict[str, Any],
    student_id: str = None,
    document_type: str = None,
    status: str = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_DOCUMENTS].values())
    
    # Filter by student_id
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    
    # Filter by document_type
    if document_type:
        items = [i for i in items if i.get("document_type") == document_type]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Add student_name
    items_with_name = [
        {**i, "student_name": _get_student_name(store, i["student_id"])}
        for i in items
    ]
    
    # Paginate
    total = len(items_with_name)
    start = (page - 1) * page_size
    paginated = items_with_name[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_document(store: dict[str, Any], document_id: str, data: DocumentUpdate) -> Optional[dict]:
    record = store[_DOCUMENTS].get(document_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return {
        **record,
        "student_name": _get_student_name(store, record["student_id"]),
    }


def delete_document(store: dict[str, Any], document_id: str) -> bool:
    if document_id not in store[_DOCUMENTS]:
        return False
    del store[_DOCUMENTS][document_id]
    return True


# Orientation Session Functions
def create_orientation_session(store: dict[str, Any], data: OrientationSessionCreate) -> Optional[dict]:
    # Validate end_time > start_time
    if data.end_time <= data.start_time:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "scheduled",
        "created_at": now,
        "updated_at": now,
    }
    store[_ORIENTATION_SESSIONS][record_id] = record
    
    return {
        **record,
        "enrolled_count": 0,
        "enrollments": [],
    }


def get_orientation_session(store: dict[str, Any], session_id: str) -> Optional[dict]:
    record = store[_ORIENTATION_SESSIONS].get(session_id)
    if not record:
        return None
    return {
        **record,
        "enrolled_count": _get_enrolled_count(store, session_id),
        "enrollments": _get_session_enrollments(store, session_id),
    }


def get_orientation_sessions(
    store: dict[str, Any],
    status: str = None,
    date_from: str = None,
    date_to: str = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store[_ORIENTATION_SESSIONS].values())
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by date_from
    if date_from:
        try:
            from_date = date.fromisoformat(date_from)
            items = [i for i in items if i.get("session_date") and i["session_date"] >= from_date]
        except ValueError:
            pass
    
    # Filter by date_to
    if date_to:
        try:
            to_date = date.fromisoformat(date_to)
            items = [i for i in items if i.get("session_date") and i["session_date"] <= to_date]
        except ValueError:
            pass
    
    # Sort by session_date desc
    items.sort(key=lambda i: i.get("session_date") or date.min, reverse=True)
    
    # Add enrolled_count and enrollments
    items_with_counts = [
        {
            **i,
            "enrolled_count": _get_enrolled_count(store, i["id"]),
            "enrollments": _get_session_enrollments(store, i["id"]),
        }
        for i in items
    ]
    
    # Paginate
    total = len(items_with_counts)
    start = (page - 1) * page_size
    paginated = items_with_counts[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_orientation_session(
    store: dict[str, Any], session_id: str, data: OrientationSessionUpdate
) -> Union[Optional[dict], str]:
    record = store[_ORIENTATION_SESSIONS].get(session_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate capacity >= enrolled_count
    if "capacity" in update_data:
        enrolled_count = _get_enrolled_count(store, session_id)
        if update_data["capacity"] < enrolled_count:
            return f"Capacity cannot be less than current enrolled count ({enrolled_count})"
    
    # Validate end_time > start_time if both provided or one is updated
    new_start = update_data.get("start_time", record["start_time"])
    new_end = update_data.get("end_time", record["end_time"])
    if new_end <= new_start:
        return "end_time must be after start_time"
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return {
        **record,
        "enrolled_count": _get_enrolled_count(store, session_id),
        "enrollments": _get_session_enrollments(store, session_id),
    }


def delete_orientation_session(store: dict[str, Any], session_id: str) -> bool:
    if session_id not in store[_ORIENTATION_SESSIONS]:
        return False
    
    # Cascade delete enrollments
    enrollment_ids_to_delete = [
        e_id for e_id, e in store[_ENROLLMENTS].items()
        if e["session_id"] == session_id
    ]
    for e_id in enrollment_ids_to_delete:
        del store[_ENROLLMENTS][e_id]
    
    del store[_ORIENTATION_SESSIONS][session_id]
    return True


# Enrollment Functions
def enroll_student_in_session(
    store: dict[str, Any], session_id: str, student_id: str
) -> Union[Optional[dict], str]:
    # Validate session exists
    session = store[_ORIENTATION_SESSIONS].get(session_id)
    if not session:
        return None
    
    # Validate student exists
    if student_id not in store[_STUDENTS]:
        return None
    
    # Check session status
    if session["status"] in ["completed", "cancelled"]:
        return f"Cannot enroll in session with status '{session['status']}'"
    
    # Check capacity
    enrolled_count = _get_enrolled_count(store, session_id)
    if enrolled_count >= session["capacity"]:
        return "Session is at full capacity"
    
    # Check duplicate enrollment
    for e in store[_ENROLLMENTS].values():
        if e["session_id"] == session_id and e["student_id"] == student_id:
            return "Student is already enrolled in this session"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "session_id": session_id,
        "student_id": student_id,
        "attendance_status": "enrolled",
        "created_at": now,
    }
    store[_ENROLLMENTS][record_id] = record
    
    return {
        **record,
        "student_name": _get_student_name(store, student_id),
        "student_email": _get_student_email(store, student_id),
    }


def update_enrollment(store: dict[str, Any], enrollment_id: str, data: EnrollmentUpdate) -> Optional[dict]:
    record = store[_ENROLLMENTS].get(enrollment_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    
    return {
        **record,
        "student_name": _get_student_name(store, record["student_id"]),
        "student_email": _get_student_email(store, record["student_id"]),
    }


def delete_enrollment(store: dict[str, Any], enrollment_id: str) -> bool:
    if enrollment_id not in store[_ENROLLMENTS]:
        return False
    del store[_ENROLLMENTS][enrollment_id]
    return True


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    students = list(store[_STUDENTS].values())
    documents = list(store[_DOCUMENTS].values())
    sessions = list(store[_ORIENTATION_SESSIONS].values())
    
    total_students = len(students)
    
    # Status breakdown
    status_breakdown = {
        "pending": 0,
        "documents_submitted": 0,
        "orientation_scheduled": 0,
        "completed": 0,
    }
    for student in students:
        status = student.get("status", "pending")
        if status in status_breakdown:
            status_breakdown[status] += 1
    
    students_pending = status_breakdown["pending"]
    students_completed = status_breakdown["completed"]
    
    # Documents pending review
    documents_pending_review = sum(1 for doc in documents if doc.get("status") == "pending_review")
    
    # Upcoming sessions (date >= today and status = scheduled)
    today = date.today()
    upcoming_sessions = sum(
        1 for session in sessions
        if session.get("session_date") and session["session_date"] >= today
        and session.get("status") == "scheduled"
    )
    
    # Recent registrations (last 5 students by created_at)
    sorted_students = sorted(
        students,
        key=lambda s: s.get("created_at") or datetime.min,
        reverse=True
    )
    recent_registrations = sorted_students[:5]
    
    return {
        "total_students": total_students,
        "students_pending": students_pending,
        "students_completed": students_completed,
        "documents_pending_review": documents_pending_review,
        "upcoming_sessions": upcoming_sessions,
        "recent_registrations": recent_registrations,
        "status_breakdown": status_breakdown,
    }


# Seed Data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store[_STUDENTS]:
        return  # Already seeded
    
    # Create sample students
    from src.schemas import StudentCreate, DocumentCreate, OrientationSessionCreate
    
    student1_data = StudentCreate(
        first_name="Emily",
        last_name="Johnson",
        email="emily.johnson@university.edu",
        phone="+1-555-0101",
        date_of_birth=date(2002, 3, 15),
        program="Computer Science",
        address="123 College Ave, Boston, MA 02115",
        emergency_contact_name="Robert Johnson",
        emergency_contact_phone="+1-555-0102",
    )
    student1 = create_student(store, student1_data)
    
    student2_data = StudentCreate(
        first_name="Michael",
        last_name="Chen",
        email="michael.chen@university.edu",
        phone="+1-555-0201",
        date_of_birth=date(2001, 7, 22),
        program="Electrical Engineering",
        address="456 University Blvd, Boston, MA 02116",
        emergency_contact_name="Linda Chen",
        emergency_contact_phone="+1-555-0202",
    )
    student2 = create_student(store, student2_data)
    update_student(store, student2["id"], StudentUpdate(status="documents_submitted"))
    
    student3_data = StudentCreate(
        first_name="Sarah",
        last_name="Williams",
        email="sarah.williams@university.edu",
        phone="+1-555-0301",
        date_of_birth=date(2002, 11, 8),
        program="Business Administration",
        address="789 Campus Dr, Boston, MA 02117",
        emergency_contact_name="James Williams",
        emergency_contact_phone="+1-555-0302",
    )
    student3 = create_student(store, student3_data)
    update_student(store, student3["id"], StudentUpdate(status="orientation_scheduled"))
    
    student4_data = StudentCreate(
        first_name="David",
        last_name="Martinez",
        email="david.martinez@university.edu",
        phone="+1-555-0401",
        date_of_birth=date(2001, 5, 30),
        program="Psychology",
        address="321 Academic Way, Boston, MA 02118",
        emergency_contact_name="Maria Martinez",
        emergency_contact_phone="+1-555-0402",
    )
    student4 = create_student(store, student4_data)
    update_student(store, student4["id"], StudentUpdate(status="completed"))
    
    # Create sample documents
    doc1_data = DocumentCreate(
        student_id=student1["id"],
        document_type="id_proof",
        file_name="emily_passport.pdf",
        file_url="https://storage.example.com/docs/emily_passport.pdf",
        notes="Passport scan",
    )
    create_document(store, doc1_data)
    
    doc2_data = DocumentCreate(
        student_id=student2["id"],
        document_type="transcript",
        file_name="michael_transcript.pdf",
        file_url="https://storage.example.com/docs/michael_transcript.pdf",
        notes="High school transcript",
    )
    doc2 = create_document(store, doc2_data)
    update_document(store, doc2["id"], DocumentUpdate(status="approved", review_notes="Verified"))
    
    doc3_data = DocumentCreate(
        student_id=student2["id"],
        document_type="photo",
        file_name="michael_photo.jpg",
        file_url="https://storage.example.com/docs/michael_photo.jpg",
    )
    create_document(store, doc3_data)
    
    doc4_data = DocumentCreate(
        student_id=student3["id"],
        document_type="medical_form",
        file_name="sarah_medical.pdf",
        file_url="https://storage.example.com/docs/sarah_medical.pdf",
        notes="Medical history form",
    )
    doc4 = create_document(store, doc4_data)
    update_document(store, doc4["id"], DocumentUpdate(status="approved"))
    
    # Create sample orientation sessions
    today = date.today()
    
    session1_data = OrientationSessionCreate(
        title="Fall 2024 New Student Orientation - Session A",
        description="Welcome session for all incoming freshmen. Learn about campus resources, academic advising, and student life.",
        session_date=today + timedelta(days=7),
        start_time="09:00",
        end_time="12:00",
        location="Main Auditorium, Building A",
        capacity=100,
    )
    session1 = create_orientation_session(store, session1_data)
    
    session2_data = OrientationSessionCreate(
        title="Fall 2024 New Student Orientation - Session B",
        description="Afternoon orientation session with department tours and faculty meet-and-greet.",
        session_date=today + timedelta(days=7),
        start_time="14:00",
        end_time="17:00",
        location="Student Center, Room 201",
        capacity=75,
    )
    session2 = create_orientation_session(store, session2_data)
    
    session3_data = OrientationSessionCreate(
        title="Engineering Department Welcome",
        description="Specialized orientation for engineering students with lab tours.",
        session_date=today + timedelta(days=14),
        start_time="10:00",
        end_time="13:00",
        location="Engineering Building, Room E101",
        capacity=50,
    )
    create_orientation_session(store, session3_data)
    
    # Enroll students in sessions
    enroll_student_in_session(store, session1["id"], student3["id"])
    enroll_student_in_session(store, session2["id"], student1["id"])