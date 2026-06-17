"""Core business logic and in-memory CRUD operations."""
import uuid
from datetime import datetime, date
from typing import Any, Optional, Union

from src.schemas import (
    StudentCreate, StudentUpdate,
    DocumentCreate, DocumentUpdate,
    OrientationModuleCreate, OrientationModuleUpdate,
    StudentProgressCreate, StudentProgressUpdate,
)

_STUDENTS = "students"
_DOCUMENTS = "documents"
_ORIENTATION_MODULES = "orientation_modules"
_STUDENT_PROGRESS = "student_progress"


def _compute_profile_completion(data: dict) -> int:
    """Compute profile completion percentage based on filled optional fields."""
    optional_fields = [
        'phone', 'date_of_birth', 'address_line1', 'city', 'state',
        'postal_code', 'country', 'emergency_contact_name', 'emergency_contact_phone'
    ]
    filled = sum(1 for field in optional_fields if data.get(field) is not None)
    return int((filled / len(optional_fields)) * 100)


# Student CRUD
def create_student(store: dict[str, Any], data: StudentCreate) -> Optional[dict]:
    """Create a new student record."""
    # Check email uniqueness
    for student in store[_STUDENTS].values():
        if student.get("email") == data.email:
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record_data = data.model_dump()
    record = {
        "id": record_id,
        **record_data,
        "status": "pending",
        "profile_completion_percentage": _compute_profile_completion(record_data),
        "created_at": now,
        "updated_at": now,
    }
    store[_STUDENTS][record_id] = record
    return record


def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    """Get a student by ID."""
    return store[_STUDENTS].get(student_id)


def get_students(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List students with filtering, sorting, and pagination."""
    items = list(store[_STUDENTS].values())
    
    # Search by name or email
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in str(i.get("first_name", "")).lower()
            or search_lower in str(i.get("last_name", "")).lower()
            or search_lower in str(i.get("email", "")).lower()
        ]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def update_student(store: dict[str, Any], student_id: str, data: StudentUpdate) -> Optional[dict]:
    """Update a student record."""
    record = store[_STUDENTS].get(student_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    
    record["profile_completion_percentage"] = _compute_profile_completion(record)
    record["updated_at"] = datetime.utcnow()
    return record


def delete_student(store: dict[str, Any], student_id: str) -> bool:
    """Delete a student and cascade to documents and progress."""
    if student_id not in store[_STUDENTS]:
        return False
    
    # Cascade delete documents
    docs_to_delete = [
        doc_id for doc_id, doc in store[_DOCUMENTS].items()
        if doc.get("student_id") == student_id
    ]
    for doc_id in docs_to_delete:
        del store[_DOCUMENTS][doc_id]
    
    # Cascade delete progress
    progress_to_delete = [
        prog_id for prog_id, prog in store[_STUDENT_PROGRESS].items()
        if prog.get("student_id") == student_id
    ]
    for prog_id in progress_to_delete:
        del store[_STUDENT_PROGRESS][prog_id]
    
    del store[_STUDENTS][student_id]
    return True


# Document CRUD
def create_document(store: dict[str, Any], data: DocumentCreate) -> Optional[dict]:
    """Create a new document record."""
    # Verify student exists
    if data.student_id not in store[_STUDENTS]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "pending",
        "reviewer_notes": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_DOCUMENTS][record_id] = record
    return record


def get_document(store: dict[str, Any], document_id: str) -> Optional[dict]:
    """Get a document by ID."""
    return store[_DOCUMENTS].get(document_id)


def get_documents(
    store: dict[str, Any],
    student_id: str = None,
    status: str = None,
    document_type: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List documents with filtering, sorting, and pagination."""
    items = list(store[_DOCUMENTS].values())
    
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if document_type:
        items = [i for i in items if i.get("document_type") == document_type]
    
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
    }


def update_document(store: dict[str, Any], document_id: str, data: DocumentUpdate) -> Optional[dict]:
    """Update a document record."""
    record = store[_DOCUMENTS].get(document_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_document(store: dict[str, Any], document_id: str) -> bool:
    """Delete a document record."""
    if document_id not in store[_DOCUMENTS]:
        return False
    del store[_DOCUMENTS][document_id]
    return True


# Orientation Module CRUD
def create_orientation_module(store: dict[str, Any], data: OrientationModuleCreate) -> Optional[dict]:
    """Create a new orientation module."""
    # Check sequence order uniqueness
    for module in store[_ORIENTATION_MODULES].values():
        if module.get("sequence_order") == data.sequence_order:
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_ORIENTATION_MODULES][record_id] = record
    return record


def get_orientation_module(store: dict[str, Any], module_id: str) -> Optional[dict]:
    """Get an orientation module by ID."""
    return store[_ORIENTATION_MODULES].get(module_id)


def get_orientation_modules(
    store: dict[str, Any],
    is_required: bool = None,
    sort_by: str = "sequence_order",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List orientation modules with filtering, sorting, and pagination."""
    items = list(store[_ORIENTATION_MODULES].values())
    
    if is_required is not None:
        items = [i for i in items if i.get("is_required") == is_required]
    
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
    }


def update_orientation_module(
    store: dict[str, Any],
    module_id: str,
    data: OrientationModuleUpdate
) -> Union[Optional[dict], str]:
    """Update an orientation module."""
    record = store[_ORIENTATION_MODULES].get(module_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check sequence order uniqueness if being updated
    if "sequence_order" in update_data:
        new_order = update_data["sequence_order"]
        for mid, module in store[_ORIENTATION_MODULES].items():
            if mid != module_id and module.get("sequence_order") == new_order:
                return "sequence_exists"
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_orientation_module(store: dict[str, Any], module_id: str) -> bool:
    """Delete an orientation module and cascade to progress."""
    if module_id not in store[_ORIENTATION_MODULES]:
        return False
    
    # Cascade delete progress records
    progress_to_delete = [
        prog_id for prog_id, prog in store[_STUDENT_PROGRESS].items()
        if prog.get("module_id") == module_id
    ]
    for prog_id in progress_to_delete:
        del store[_STUDENT_PROGRESS][prog_id]
    
    del store[_ORIENTATION_MODULES][module_id]
    return True


# Student Progress CRUD
def create_student_progress(
    store: dict[str, Any],
    data: StudentProgressCreate
) -> Union[Optional[dict], str]:
    """Create a student progress record."""
    # Verify student exists
    if data.student_id not in store[_STUDENTS]:
        return None
    
    # Verify module exists
    if data.module_id not in store[_ORIENTATION_MODULES]:
        return None
    
    # Check uniqueness of (student_id, module_id)
    for prog in store[_STUDENT_PROGRESS].values():
        if prog.get("student_id") == data.student_id and prog.get("module_id") == data.module_id:
            return "duplicate"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "completed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    
    # Set completed_at if status is completed
    if record.get("status") == "completed":
        record["completed_at"] = now
    
    store[_STUDENT_PROGRESS][record_id] = record
    return record


def get_student_progress(store: dict[str, Any], progress_id: str) -> Optional[dict]:
    """Get a progress record by ID."""
    return store[_STUDENT_PROGRESS].get(progress_id)


def get_student_progress_list(
    store: dict[str, Any],
    student_id: str = None,
    module_id: str = None,
    status: str = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List student progress records with filtering and pagination."""
    items = list(store[_STUDENT_PROGRESS].values())
    
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    
    if module_id:
        items = [i for i in items if i.get("module_id") == module_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by created_at descending
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def update_student_progress(
    store: dict[str, Any],
    progress_id: str,
    data: StudentProgressUpdate
) -> Optional[dict]:
    """Update a student progress record."""
    record = store[_STUDENT_PROGRESS].get(progress_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    old_status = record.get("status")
    
    for field, value in update_data.items():
        record[field] = value
    
    # Auto-set completed_at when status changes to completed
    new_status = record.get("status")
    if new_status == "completed" and old_status != "completed":
        if record.get("completed_at") is None:
            record["completed_at"] = datetime.utcnow()
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_student_progress(store: dict[str, Any], progress_id: str) -> bool:
    """Delete a progress record."""
    if progress_id not in store[_STUDENT_PROGRESS]:
        return False
    del store[_STUDENT_PROGRESS][progress_id]
    return True


# Dashboard Stats
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    """Get dashboard statistics."""
    students = list(store[_STUDENTS].values())
    documents = list(store[_DOCUMENTS].values())
    progress = list(store[_STUDENT_PROGRESS].values())
    modules = list(store[_ORIENTATION_MODULES].values())
    
    total_students = len(students)
    students_completed = sum(1 for s in students if s.get("status") == "completed")
    students_in_progress = sum(1 for s in students if s.get("status") == "in_progress")
    students_pending = sum(1 for s in students if s.get("status") == "pending")
    
    documents_pending_review = sum(
        1 for d in documents if d.get("status") in ("pending", "under_review")
    )
    documents_approved = sum(1 for d in documents if d.get("status") == "approved")
    documents_rejected = sum(1 for d in documents if d.get("status") == "rejected")
    
    # Calculate orientation completion rate
    required_modules = [m for m in modules if m.get("is_required")]
    required_module_ids = {m["id"] for m in required_modules}
    
    if total_students == 0 or len(required_module_ids) == 0:
        orientation_completion_rate = 0.0
    else:
        students_with_all_required = 0
        for student in students:
            student_progress = [
                p for p in progress
                if p.get("student_id") == student["id"]
                and p.get("module_id") in required_module_ids
                and p.get("status") == "completed"
            ]
            completed_module_ids = {p["module_id"] for p in student_progress}
            if completed_module_ids == required_module_ids:
                students_with_all_required += 1
        
        orientation_completion_rate = (students_with_all_required / total_students) * 100
    
    return {
        "total_students": total_students,
        "students_completed": students_completed,
        "students_in_progress": students_in_progress,
        "students_pending": students_pending,
        "documents_pending_review": documents_pending_review,
        "documents_approved": documents_approved,
        "documents_rejected": documents_rejected,
        "orientation_completion_rate": round(orientation_completion_rate, 2),
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    
    store = get_store()
    
    if store[_STUDENTS]:
        return  # Already seeded
    
    # Create sample students
    from src.schemas import StudentCreate, DocumentCreate, OrientationModuleCreate, StudentProgressCreate
    
    student1_data = StudentCreate(
        email="john.doe@university.edu",
        first_name="John",
        last_name="Doe",
        phone="+1-555-0101",
        date_of_birth=date(2000, 5, 15),
        address_line1="123 Campus Drive",
        city="University City",
        state="California",
        postal_code="90210",
        country="USA",
        emergency_contact_name="Jane Doe",
        emergency_contact_phone="+1-555-0102",
        emergency_contact_relationship="Mother",
    )
    student1 = create_student(store, student1_data)
    
    student2_data = StudentCreate(
        email="emily.smith@university.edu",
        first_name="Emily",
        last_name="Smith",
        phone="+1-555-0201",
        date_of_birth=date(2001, 8, 22),
        address_line1="456 College Ave",
        city="University City",
        state="California",
        postal_code="90211",
        country="USA",
    )
    student2 = create_student(store, student2_data)
    
    student3_data = StudentCreate(
        email="michael.johnson@university.edu",
        first_name="Michael",
        last_name="Johnson",
    )
    student3 = create_student(store, student3_data)
    
    student4_data = StudentCreate(
        email="sarah.williams@university.edu",
        first_name="Sarah",
        last_name="Williams",
        phone="+1-555-0401",
        date_of_birth=date(1999, 12, 3),
        address_line1="789 Scholar Lane",
        city="Academic Town",
        state="New York",
        postal_code="10001",
        country="USA",
        emergency_contact_name="Robert Williams",
        emergency_contact_phone="+1-555-0402",
        emergency_contact_relationship="Father",
        accessibility_needs="Wheelchair accessible rooms required",
    )
    student4 = create_student(store, student4_data)
    
    # Update student statuses
    if student1:
        store[_STUDENTS][student1["id"]]["status"] = "in_progress"
    if student4:
        store[_STUDENTS][student4["id"]]["status"] = "completed"
    
    # Create sample documents
    if student1:
        doc1_data = DocumentCreate(
            student_id=student1["id"],
            document_type="id_card",
            file_name="john_doe_id.pdf",
            file_url="/uploads/john_doe_id.pdf",
            file_size_bytes=245678,
        )
        doc1 = create_document(store, doc1_data)
        if doc1:
            store[_DOCUMENTS][doc1["id"]]["status"] = "approved"
        
        doc2_data = DocumentCreate(
            student_id=student1["id"],
            document_type="transcript",
            file_name="john_doe_transcript.pdf",
            file_url="/uploads/john_doe_transcript.pdf",
            file_size_bytes=512000,
            notes="High school transcript",
        )
        create_document(store, doc2_data)
    
    if student2:
        doc3_data = DocumentCreate(
            student_id=student2["id"],
            document_type="vaccination",
            file_name="emily_smith_vaccination.pdf",
            file_url="/uploads/emily_smith_vaccination.pdf",
            file_size_bytes=128000,
        )
        doc3 = create_document(store, doc3_data)
        if doc3:
            store[_DOCUMENTS][doc3["id"]]["status"] = "under_review"
    
    if student4:
        doc4_data = DocumentCreate(
            student_id=student4["id"],
            document_type="insurance",
            file_name="sarah_williams_insurance.pdf",
            file_url="/uploads/sarah_williams_insurance.pdf",
            file_size_bytes=340000,
        )
        doc4 = create_document(store, doc4_data)
        if doc4:
            store[_DOCUMENTS][doc4["id"]]["status"] = "approved"
    
    # Create sample orientation modules
    module1_data = OrientationModuleCreate(
        title="Welcome to Campus",
        description="Introduction to university campus, facilities, and resources available to students.",
        video_url="https://videos.university.edu/welcome.mp4",
        duration_minutes=15,
        sequence_order=1,
        is_required=True,
        passing_score=80,
    )
    module1 = create_orientation_module(store, module1_data)
    
    module2_data = OrientationModuleCreate(
        title="Academic Policies",
        description="Overview of academic policies, grading system, and academic integrity.",
        video_url="https://videos.university.edu/academic-policies.mp4",
        duration_minutes=25,
        sequence_order=2,
        is_required=True,
        passing_score=70,
    )
    module2 = create_orientation_module(store, module2_data)
    
    module3_data = OrientationModuleCreate(
        title="Campus Safety",
        description="Safety protocols, emergency procedures, and campus security resources.",
        video_url="https://videos.university.edu/safety.mp4",
        duration_minutes=20,
        sequence_order=3,
        is_required=True,
        passing_score=90,
    )
    module3 = create_orientation_module(store, module3_data)
    
    module4_data = OrientationModuleCreate(
        title="Student Life",
        description="Clubs, organizations, and extracurricular activities available on campus.",
        video_url="https://videos.university.edu/student-life.mp4",
        duration_minutes=10,
        sequence_order=4,
        is_required=False,
    )
    module4 = create_orientation_module(store, module4_data)
    
    module5_data = OrientationModuleCreate(
        title="IT Services",
        description="University IT resources, email setup, and online learning platforms.",
        video_url="https://videos.university.edu/it-services.mp4",
        duration_minutes=12,
        sequence_order=5,
        is_required=True,
        passing_score=75,
    )
    module5 = create_orientation_module(store, module5_data)
    
    # Create sample student progress
    if student1 and module1:
        prog1_data = StudentProgressCreate(
            student_id=student1["id"],
            module_id=module1["id"],
            status="completed",
            quiz_score=95,
            video_watch_percentage=100,
        )
        create_student_progress(store, prog1_data)
    
    if student1 and module2:
        prog2_data = StudentProgressCreate(
            student_id=student1["id"],
            module_id=module2["id"],
            status="in_progress",
            video_watch_percentage=60,
        )
        create_student_progress(store, prog2_data)
    
    if student4 and module1:
        prog3_data = StudentProgressCreate(
            student_id=student4["id"],
            module_id=module1["id"],
            status="completed",
            quiz_score=88,
            video_watch_percentage=100,
        )
        create_student_progress(store, prog3_data)
    
    if student4 and module2:
        prog4_data = StudentProgressCreate(
            student_id=student4["id"],
            module_id=module2["id"],
            status="completed",
            quiz_score=92,
            video_watch_percentage=100,
        )
        create_student_progress(store, prog4_data)
    
    if student4 and module3:
        prog5_data = StudentProgressCreate(
            student_id=student4["id"],
            module_id=module3["id"],
            status="completed",
            quiz_score=100,
            video_watch_percentage=100,
        )
        create_student_progress(store, prog5_data)
    
    if student4 and module5:
        prog6_data = StudentProgressCreate(
            student_id=student4["id"],
            module_id=module5["id"],
            status="completed",
            quiz_score=85,
            video_watch_percentage=100,
        )
        create_student_progress(store, prog6_data)