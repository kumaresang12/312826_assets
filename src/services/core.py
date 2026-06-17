import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    StudentCreate, StudentUpdate,
    DocumentCreate, DocumentUpdate,
    OrientationModuleCreate, OrientationModuleUpdate,
    StudentProgressCreate, StudentProgressUpdate
)

STUDENTS = "students"
DOCUMENTS = "documents"
ORIENTATION_MODULES = "orientation_modules"
STUDENT_PROGRESS = "student_progress"


def _calculate_profile_completion(data: dict) -> int:
    """Calculate profile completion percentage based on filled fields."""
    profile_fields = [
        'first_name', 'last_name', 'phone', 'date_of_birth',
        'address_line1', 'city', 'state', 'postal_code', 'country',
        'emergency_contact_name', 'emergency_contact_phone', 'emergency_contact_relationship',
        'accessibility_needs', 'consent_given'
    ]
    filled = 0
    for field in profile_fields:
        value = data.get(field)
        if value is not None and value != '' and value is not False:
            filled += 1
    return int((filled / len(profile_fields)) * 100)


def _auto_transition_status(record: dict) -> str:
    """Auto-transition student status based on profile completion and consent."""
    current_status = record.get('status', 'incomplete')
    completion = record.get('profile_completion_percentage', 0)
    consent = record.get('consent_given', False)
    
    if current_status == 'incomplete' and completion == 100 and consent:
        return 'pending_verification'
    return current_status


# Student Functions
def create_student(store: dict[str, Any], data: StudentCreate) -> Optional[dict]:
    # Check email uniqueness
    for student in store[STUDENTS].values():
        if student['email'].lower() == data.email.lower():
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "incomplete",
        "created_at": now,
        "updated_at": now,
    }
    record['profile_completion_percentage'] = _calculate_profile_completion(record)
    record['status'] = _auto_transition_status(record)
    store[STUDENTS][record_id] = record
    return record


def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    return store[STUDENTS].get(student_id)


def get_students(store: dict[str, Any], search: str = None, status: str = None,
                 sort_by: str = "created_at", order: str = "desc",
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store[STUDENTS].values())
    
    # Search by name or email
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in i.get('first_name', '').lower() or
                 search_lower in i.get('last_name', '').lower() or
                 search_lower in i.get('email', '').lower()]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get('status') == status]
    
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
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_student(store: dict[str, Any], student_id: str, data: StudentUpdate) -> Optional[dict]:
    record = store[STUDENTS].get(student_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        if field != 'email':  # Email is immutable
            record[field] = value
    
    record['profile_completion_percentage'] = _calculate_profile_completion(record)
    record['status'] = _auto_transition_status(record)
    record["updated_at"] = datetime.utcnow()
    return record


def delete_student(store: dict[str, Any], student_id: str) -> bool:
    if student_id not in store[STUDENTS]:
        return False
    
    # Cascade delete documents
    docs_to_delete = [doc_id for doc_id, doc in store[DOCUMENTS].items() if doc.get('student_id') == student_id]
    for doc_id in docs_to_delete:
        del store[DOCUMENTS][doc_id]
    
    # Cascade delete progress records
    progress_to_delete = [prog_id for prog_id, prog in store[STUDENT_PROGRESS].items() if prog.get('student_id') == student_id]
    for prog_id in progress_to_delete:
        del store[STUDENT_PROGRESS][prog_id]
    
    del store[STUDENTS][student_id]
    return True


# Document Functions
def create_document(store: dict[str, Any], data: DocumentCreate) -> Optional[dict]:
    # Verify student exists
    if data.student_id not in store[STUDENTS]:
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
    if record.get('file_size_bytes') is None:
        record['file_size_bytes'] = 0
    store[DOCUMENTS][record_id] = record
    return record


def get_document(store: dict[str, Any], document_id: str) -> Optional[dict]:
    return store[DOCUMENTS].get(document_id)


def get_documents(store: dict[str, Any], student_id: str = None, document_type: str = None,
                  status: str = None, sort_by: str = "created_at", order: str = "desc",
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store[DOCUMENTS].values())
    
    if student_id:
        items = [i for i in items if i.get('student_id') == student_id]
    
    if document_type:
        items = [i for i in items if i.get('document_type') == document_type]
    
    if status:
        items = [i for i in items if i.get('status') == status]
    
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


def update_document(store: dict[str, Any], document_id: str, data: DocumentUpdate) -> Optional[dict]:
    record = store[DOCUMENTS].get(document_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_document(store: dict[str, Any], document_id: str) -> bool:
    if document_id not in store[DOCUMENTS]:
        return False
    del store[DOCUMENTS][document_id]
    return True


# Orientation Module Functions
def create_orientation_module(store: dict[str, Any], data: OrientationModuleCreate) -> Optional[dict]:
    # Check sequence_order uniqueness
    for module in store[ORIENTATION_MODULES].values():
        if module.get('sequence_order') == data.sequence_order:
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[ORIENTATION_MODULES][record_id] = record
    return record


def get_orientation_module(store: dict[str, Any], module_id: str) -> Optional[dict]:
    return store[ORIENTATION_MODULES].get(module_id)


def get_orientation_modules(store: dict[str, Any], is_required: bool = None,
                            sort_by: str = "sequence_order", order: str = "asc",
                            page: int = 1, page_size: int = 20) -> dict:
    items = list(store[ORIENTATION_MODULES].values())
    
    if is_required is not None:
        items = [i for i in items if i.get('is_required') == is_required]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or 0, reverse=reverse)
    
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


def update_orientation_module(store: dict[str, Any], module_id: str, data: OrientationModuleUpdate) -> Optional[Any]:
    record = store[ORIENTATION_MODULES].get(module_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check sequence_order uniqueness if being updated
    if 'sequence_order' in update_data:
        for mid, module in store[ORIENTATION_MODULES].items():
            if mid != module_id and module.get('sequence_order') == update_data['sequence_order']:
                return "sequence_exists"
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_orientation_module(store: dict[str, Any], module_id: str) -> bool:
    if module_id not in store[ORIENTATION_MODULES]:
        return False
    
    # Cascade delete progress records
    progress_to_delete = [prog_id for prog_id, prog in store[STUDENT_PROGRESS].items() if prog.get('module_id') == module_id]
    for prog_id in progress_to_delete:
        del store[STUDENT_PROGRESS][prog_id]
    
    del store[ORIENTATION_MODULES][module_id]
    return True


# Student Progress Functions
def create_student_progress(store: dict[str, Any], data: StudentProgressCreate) -> Any:
    # Verify student exists
    if data.student_id not in store[STUDENTS]:
        return "student_not_found"
    
    # Verify module exists
    if data.module_id not in store[ORIENTATION_MODULES]:
        return "module_not_found"
    
    # Check unique constraint
    for prog in store[STUDENT_PROGRESS].values():
        if prog.get('student_id') == data.student_id and prog.get('module_id') == data.module_id:
            return "duplicate"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "student_id": data.student_id,
        "module_id": data.module_id,
        "status": "not_started",
        "quiz_score": None,
        "video_watch_percentage": 0,
        "completed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[STUDENT_PROGRESS][record_id] = record
    return record


def get_student_progress(store: dict[str, Any], progress_id: str) -> Optional[dict]:
    return store[STUDENT_PROGRESS].get(progress_id)


def get_student_progress_list(store: dict[str, Any], student_id: str = None,
                               module_id: str = None, status: str = None,
                               page: int = 1, page_size: int = 20) -> dict:
    items = list(store[STUDENT_PROGRESS].values())
    
    if student_id:
        items = [i for i in items if i.get('student_id') == student_id]
    
    if module_id:
        items = [i for i in items if i.get('module_id') == module_id]
    
    if status:
        items = [i for i in items if i.get('status') == status]
    
    items.sort(key=lambda i: i.get('created_at') or "", reverse=True)
    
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


def update_student_progress(store: dict[str, Any], progress_id: str, data: StudentProgressUpdate) -> Optional[dict]:
    record = store[STUDENT_PROGRESS].get(progress_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    old_status = record.get('status')
    new_status = update_data.get('status', old_status)
    
    for field, value in update_data.items():
        record[field] = value
    
    # Auto-set completed_at when status changes to completed
    if old_status != 'completed' and new_status == 'completed':
        record['completed_at'] = datetime.utcnow()
    
    record["updated_at"] = datetime.utcnow()
    return record


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    students = list(store[STUDENTS].values())
    documents = list(store[DOCUMENTS].values())
    progress_records = list(store[STUDENT_PROGRESS].values())
    modules = list(store[ORIENTATION_MODULES].values())
    
    total_students = len(students)
    
    students_by_status = {
        "incomplete": 0,
        "pending_verification": 0,
        "verified": 0,
        "active": 0
    }
    for student in students:
        status = student.get('status', 'incomplete')
        if status in students_by_status:
            students_by_status[status] += 1
    
    total_documents = len(documents)
    documents_pending_review = sum(1 for doc in documents if doc.get('status') == 'pending')
    
    # Calculate orientation completion rate
    active_students = [s for s in students if s.get('status') == 'active']
    required_modules = [m for m in modules if m.get('is_required', True)]
    
    orientation_completion_rate = 0.0
    if active_students and required_modules:
        students_completed_all = 0
        required_module_ids = {m['id'] for m in required_modules}
        
        for student in active_students:
            student_progress = [p for p in progress_records if p.get('student_id') == student['id']]
            completed_module_ids = {p.get('module_id') for p in student_progress if p.get('status') == 'completed'}
            
            if required_module_ids.issubset(completed_module_ids):
                students_completed_all += 1
        
        orientation_completion_rate = (students_completed_all / len(active_students)) * 100 if active_students else 0.0
    
    return {
        "total_students": total_students,
        "students_by_status": students_by_status,
        "total_documents": total_documents,
        "documents_pending_review": documents_pending_review,
        "orientation_completion_rate": orientation_completion_rate
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store[STUDENTS]:
        return
    
    # Create sample students
    from src.schemas import StudentCreate, DocumentCreate, OrientationModuleCreate, StudentProgressCreate
    
    student1_data = StudentCreate(
        email="john.smith@university.edu",
        first_name="John",
        last_name="Smith",
        phone="+1-555-0101",
        date_of_birth=date(2002, 3, 15),
        address_line1="123 Campus Drive",
        city="Boston",
        state="MA",
        postal_code="02115",
        country="USA",
        emergency_contact_name="Mary Smith",
        emergency_contact_phone="+1-555-0102",
        emergency_contact_relationship="Mother",
        consent_given=True
    )
    student1 = create_student(store, student1_data)
    
    student2_data = StudentCreate(
        email="emma.johnson@university.edu",
        first_name="Emma",
        last_name="Johnson",
        phone="+1-555-0201",
        date_of_birth=date(2001, 7, 22),
        address_line1="456 University Ave",
        city="Cambridge",
        state="MA",
        postal_code="02139",
        country="USA",
        emergency_contact_name="Robert Johnson",
        emergency_contact_phone="+1-555-0202",
        emergency_contact_relationship="Father",
        consent_given=True
    )
    student2 = create_student(store, student2_data)
    
    student3_data = StudentCreate(
        email="michael.chen@university.edu",
        first_name="Michael",
        last_name="Chen",
        phone="+1-555-0301"
    )
    student3 = create_student(store, student3_data)
    
    # Update student statuses for variety
    if student1:
        store[STUDENTS][student1['id']]['status'] = 'active'
    if student2:
        store[STUDENTS][student2['id']]['status'] = 'verified'
    
    # Create sample documents
    if student1:
        doc1_data = DocumentCreate(
            student_id=student1['id'],
            document_type="id_card",
            file_name="john_smith_id.pdf",
            file_url="/uploads/john_smith_id.pdf",
            file_size_bytes=245760
        )
        doc1 = create_document(store, doc1_data)
        if doc1:
            store[DOCUMENTS][doc1['id']]['status'] = 'approved'
        
        doc2_data = DocumentCreate(
            student_id=student1['id'],
            document_type="transcript",
            file_name="john_smith_transcript.pdf",
            file_url="/uploads/john_smith_transcript.pdf",
            file_size_bytes=512000
        )
        create_document(store, doc2_data)
    
    if student2:
        doc3_data = DocumentCreate(
            student_id=student2['id'],
            document_type="vaccination_record",
            file_name="emma_vaccination.pdf",
            file_url="/uploads/emma_vaccination.pdf",
            file_size_bytes=128000
        )
        create_document(store, doc3_data)
    
    # Create orientation modules
    module1_data = OrientationModuleCreate(
        title="Campus Safety and Security",
        description="Learn about campus safety protocols, emergency procedures, and security resources.",
        video_url="https://example.com/videos/campus-safety.mp4",
        sequence_order=1,
        duration_minutes=30,
        is_required=True,
        passing_score=70
    )
    module1 = create_orientation_module(store, module1_data)
    
    module2_data = OrientationModuleCreate(
        title="Academic Policies and Integrity",
        description="Understanding academic policies, honor code, and integrity standards.",
        video_url="https://example.com/videos/academic-integrity.mp4",
        content_html="<h1>Academic Integrity</h1><p>This module covers...</p>",
        sequence_order=2,
        duration_minutes=45,
        is_required=True,
        passing_score=80
    )
    module2 = create_orientation_module(store, module2_data)
    
    module3_data = OrientationModuleCreate(
        title="Student Services Overview",
        description="Explore available student services including health, counseling, and career services.",
        sequence_order=3,
        duration_minutes=25,
        is_required=False
    )
    module3 = create_orientation_module(store, module3_data)
    
    module4_data = OrientationModuleCreate(
        title="Technology and IT Resources",
        description="Introduction to campus technology, email, learning management systems, and IT support.",
        video_url="https://example.com/videos/it-resources.mp4",
        sequence_order=4,
        duration_minutes=20,
        is_required=True,
        passing_score=60
    )
    module4 = create_orientation_module(store, module4_data)
    
    # Create student progress records
    if student1 and module1:
        prog1_data = StudentProgressCreate(student_id=student1['id'], module_id=module1['id'])
        prog1 = create_student_progress(store, prog1_data)
        if isinstance(prog1, dict):
            store[STUDENT_PROGRESS][prog1['id']]['status'] = 'completed'
            store[STUDENT_PROGRESS][prog1['id']]['quiz_score'] = 85
            store[STUDENT_PROGRESS][prog1['id']]['video_watch_percentage'] = 100
            store[STUDENT_PROGRESS][prog1['id']]['completed_at'] = datetime.utcnow() - timedelta(days=5)
    
    if student1 and module2:
        prog2_data = StudentProgressCreate(student_id=student1['id'], module_id=module2['id'])
        prog2 = create_student_progress(store, prog2_data)
        if isinstance(prog2, dict):
            store[STUDENT_PROGRESS][prog2['id']]['status'] = 'completed'
            store[STUDENT_PROGRESS][prog2['id']]['quiz_score'] = 92
            store[STUDENT_PROGRESS][prog2['id']]['video_watch_percentage'] = 100
            store[STUDENT_PROGRESS][prog2['id']]['completed_at'] = datetime.utcnow() - timedelta(days=3)
    
    if student1 and module4:
        prog3_data = StudentProgressCreate(student_id=student1['id'], module_id=module4['id'])
        prog3 = create_student_progress(store, prog3_data)
        if isinstance(prog3, dict):
            store[STUDENT_PROGRESS][prog3['id']]['status'] = 'completed'
            store[STUDENT_PROGRESS][prog3['id']]['quiz_score'] = 78
            store[STUDENT_PROGRESS][prog3['id']]['video_watch_percentage'] = 100
            store[STUDENT_PROGRESS][prog3['id']]['completed_at'] = datetime.utcnow() - timedelta(days=1)
    
    if student2 and module1:
        prog4_data = StudentProgressCreate(student_id=student2['id'], module_id=module1['id'])
        prog4 = create_student_progress(store, prog4_data)
        if isinstance(prog4, dict):
            store[STUDENT_PROGRESS][prog4['id']]['status'] = 'in_progress'
            store[STUDENT_PROGRESS][prog4['id']]['video_watch_percentage'] = 60