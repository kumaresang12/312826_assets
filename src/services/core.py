import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    StudentCreate, StudentUpdate,
    DocumentCreate, DocumentUpdate, DocumentVerification,
    TaskCreate, TaskUpdate
)
from src.database import get_store

_STUDENTS = "students"
_DOCUMENTS = "documents"
_TASKS = "tasks"

_student_counter = 100000


def _next_student_number(store: dict[str, Any]) -> str:
    global _student_counter
    _student_counter += 1
    return f"STU-{_student_counter}"


def _get_student_name(store: dict[str, Any], student_id: str) -> str:
    student = store[_STUDENTS].get(student_id)
    if student:
        return f"{student['first_name']} {student['last_name']}"
    return "Unknown"


def _calculate_progress(store: dict[str, Any], student_id: str) -> int:
    tasks = [t for t in store[_TASKS].values() if t.get("student_id") == student_id]
    if not tasks:
        return 0
    completed = sum(1 for t in tasks if t.get("status") == "completed")
    return int((completed / len(tasks)) * 100)


def _is_task_overdue(task: dict) -> bool:
    due_date = task.get("due_date")
    status = task.get("status")
    if status == "completed":
        return False
    if due_date:
        if isinstance(due_date, date):
            return due_date < date.today()
    return False


def _email_exists(store: dict[str, Any], email: str, exclude_id: Optional[str] = None) -> bool:
    for sid, student in store[_STUDENTS].items():
        if student.get("email", "").lower() == email.lower():
            if exclude_id and sid == exclude_id:
                continue
            return True
    return False


# Student Functions
def create_student(store: dict[str, Any], data: StudentCreate) -> Optional[dict]:
    if _email_exists(store, data.email):
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    student_number = _next_student_number(store)
    
    record = {
        "id": record_id,
        "student_number": student_number,
        "first_name": data.first_name,
        "last_name": data.last_name,
        "email": data.email,
        "phone": data.phone,
        "date_of_birth": data.date_of_birth,
        "address": data.address,
        "program": data.program,
        "enrollment_term": data.enrollment_term,
        "status": "pending",
        "progress_percentage": 0,
        "created_at": now,
        "updated_at": now,
    }
    store[_STUDENTS][record_id] = record
    return record


def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    student = store[_STUDENTS].get(student_id)
    if student:
        student["progress_percentage"] = _calculate_progress(store, student_id)
    return student


def get_students(store: dict[str, Any], search: str = None, status: str = None,
                 sort_by: str = "created_at", order: str = "desc",
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_STUDENTS].values())
    
    # Update progress for all students
    for item in items:
        item["progress_percentage"] = _calculate_progress(store, item["id"])
    
    # Search filter
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("first_name", "").lower()
                 or search_lower in i.get("last_name", "").lower()
                 or search_lower in i.get("email", "").lower()]
    
    # Status filter
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "last_name":
        items.sort(key=lambda i: i.get("last_name", "").lower(), reverse=reverse)
    elif sort_by == "progress_percentage":
        items.sort(key=lambda i: i.get("progress_percentage", 0), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 1
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages
    }


def update_student(store: dict[str, Any], student_id: str, data: StudentUpdate) -> Optional[dict]:
    record = store[_STUDENTS].get(student_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    record["progress_percentage"] = _calculate_progress(store, student_id)
    return record


def delete_student(store: dict[str, Any], student_id: str) -> bool:
    if student_id not in store[_STUDENTS]:
        return False
    
    # Cascade delete documents
    docs_to_delete = [d_id for d_id, d in store[_DOCUMENTS].items() if d.get("student_id") == student_id]
    for d_id in docs_to_delete:
        del store[_DOCUMENTS][d_id]
    
    # Cascade delete tasks
    tasks_to_delete = [t_id for t_id, t in store[_TASKS].items() if t.get("student_id") == student_id]
    for t_id in tasks_to_delete:
        del store[_TASKS][t_id]
    
    del store[_STUDENTS][student_id]
    return True


# Document Functions
def create_document(store: dict[str, Any], data: DocumentCreate) -> Optional[dict]:
    # Verify student exists
    if data.student_id not in store[_STUDENTS]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    student_name = _get_student_name(store, data.student_id)
    
    record = {
        "id": record_id,
        "student_id": data.student_id,
        "student_name": student_name,
        "document_type": data.document_type,
        "file_name": data.file_name,
        "file_url": data.file_url,
        "file_size_bytes": data.file_size_bytes,
        "verification_status": "pending",
        "reviewer_notes": None,
        "notes": data.notes,
        "created_at": now,
        "updated_at": now,
    }
    store[_DOCUMENTS][record_id] = record
    return record


def get_document(store: dict[str, Any], document_id: str) -> Optional[dict]:
    doc = store[_DOCUMENTS].get(document_id)
    if doc:
        doc["student_name"] = _get_student_name(store, doc.get("student_id", ""))
    return doc


def get_documents(store: dict[str, Any], student_id: str = None, document_type: str = None,
                  verification_status: str = None, sort_by: str = "created_at", order: str = "desc",
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_DOCUMENTS].values())
    
    # Update student names
    for item in items:
        item["student_name"] = _get_student_name(store, item.get("student_id", ""))
    
    # Filters
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    if document_type:
        items = [i for i in items if i.get("document_type") == document_type]
    if verification_status:
        items = [i for i in items if i.get("verification_status") == verification_status]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "document_type":
        items.sort(key=lambda i: i.get("document_type", ""), reverse=reverse)
    elif sort_by == "verification_status":
        items.sort(key=lambda i: i.get("verification_status", ""), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 1
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages
    }


def update_document(store: dict[str, Any], document_id: str, data: DocumentUpdate) -> Optional[dict]:
    record = store[_DOCUMENTS].get(document_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    record["student_name"] = _get_student_name(store, record.get("student_id", ""))
    return record


def delete_document(store: dict[str, Any], document_id: str) -> bool:
    if document_id not in store[_DOCUMENTS]:
        return False
    del store[_DOCUMENTS][document_id]
    return True


def verify_document(store: dict[str, Any], document_id: str, data: DocumentVerification) -> Optional[dict]:
    record = store[_DOCUMENTS].get(document_id)
    if not record:
        return None
    
    record["verification_status"] = data.verification_status
    record["reviewer_notes"] = data.reviewer_notes
    record["updated_at"] = datetime.utcnow()
    record["student_name"] = _get_student_name(store, record.get("student_id", ""))
    return record


# Task Functions
def create_task(store: dict[str, Any], data: TaskCreate) -> Optional[dict]:
    # Verify student exists
    if data.student_id not in store[_STUDENTS]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    student_name = _get_student_name(store, data.student_id)
    
    record = {
        "id": record_id,
        "student_id": data.student_id,
        "student_name": student_name,
        "title": data.title,
        "description": data.description,
        "due_date": data.due_date,
        "status": "not_started",
        "category": data.category or "other",
        "is_overdue": False,
        "created_at": now,
        "updated_at": now,
    }
    record["is_overdue"] = _is_task_overdue(record)
    store[_TASKS][record_id] = record
    
    # Recalculate student progress
    if data.student_id in store[_STUDENTS]:
        store[_STUDENTS][data.student_id]["progress_percentage"] = _calculate_progress(store, data.student_id)
    
    return record


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store[_TASKS].get(task_id)
    if task:
        task["is_overdue"] = _is_task_overdue(task)
        task["student_name"] = _get_student_name(store, task.get("student_id", ""))
    return task


def get_tasks(store: dict[str, Any], student_id: str = None, status: str = None,
              is_overdue: bool = None, sort_by: str = "due_date", order: str = "asc",
              page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_TASKS].values())
    
    # Update computed fields
    for item in items:
        item["is_overdue"] = _is_task_overdue(item)
        item["student_name"] = _get_student_name(store, item.get("student_id", ""))
    
    # Filters
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    if status:
        items = [i for i in items if i.get("status") == status]
    if is_overdue is not None:
        items = [i for i in items if i.get("is_overdue") == is_overdue]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "title":
        items.sort(key=lambda i: i.get("title", "").lower(), reverse=reverse)
    elif sort_by == "status":
        items.sort(key=lambda i: i.get("status", ""), reverse=reverse)
    elif sort_by == "due_date":
        items.sort(key=lambda i: i.get("due_date") or date.max, reverse=reverse)
    else:
        items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    total_pages = (total + page_size - 1) // page_size if total > 0 else 1
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages
    }


def update_task(store: dict[str, Any], task_id: str, data: TaskUpdate) -> Optional[dict]:
    record = store[_TASKS].get(task_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    record["is_overdue"] = _is_task_overdue(record)
    record["student_name"] = _get_student_name(store, record.get("student_id", ""))
    
    # Recalculate student progress
    student_id = record.get("student_id")
    if student_id and student_id in store[_STUDENTS]:
        store[_STUDENTS][student_id]["progress_percentage"] = _calculate_progress(store, student_id)
    
    return record


def delete_task(store: dict[str, Any], task_id: str) -> bool:
    task = store[_TASKS].get(task_id)
    if not task:
        return False
    
    student_id = task.get("student_id")
    del store[_TASKS][task_id]
    
    # Recalculate student progress
    if student_id and student_id in store[_STUDENTS]:
        store[_STUDENTS][student_id]["progress_percentage"] = _calculate_progress(store, student_id)
    
    return True


# Dashboard Stats
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    students = list(store[_STUDENTS].values())
    documents = list(store[_DOCUMENTS].values())
    tasks = list(store[_TASKS].values())
    
    # Update progress for all students
    for student in students:
        student["progress_percentage"] = _calculate_progress(store, student["id"])
    
    # Update overdue status for all tasks
    for task in tasks:
        task["is_overdue"] = _is_task_overdue(task)
    
    total_students = len(students)
    students_pending = sum(1 for s in students if s.get("status") == "pending")
    students_in_progress = sum(1 for s in students if s.get("status") == "in_progress")
    students_completed = sum(1 for s in students if s.get("status") == "completed")
    
    total_documents = len(documents)
    documents_pending_review = sum(1 for d in documents if d.get("verification_status") == "pending")
    documents_verified = sum(1 for d in documents if d.get("verification_status") == "verified")
    documents_rejected = sum(1 for d in documents if d.get("verification_status") == "rejected")
    
    total_tasks = len(tasks)
    tasks_overdue = sum(1 for t in tasks if t.get("is_overdue"))
    
    if total_students > 0:
        average_progress = sum(s.get("progress_percentage", 0) for s in students) / total_students
    else:
        average_progress = 0.0
    
    return {
        "total_students": total_students,
        "students_pending": students_pending,
        "students_in_progress": students_in_progress,
        "students_completed": students_completed,
        "total_documents": total_documents,
        "documents_pending_review": documents_pending_review,
        "documents_verified": documents_verified,
        "documents_rejected": documents_rejected,
        "total_tasks": total_tasks,
        "tasks_overdue": tasks_overdue,
        "average_progress_percentage": round(average_progress, 2)
    }


# Seed Data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store[_STUDENTS]:
        return  # Already seeded
    
    today = date.today()
    
    # Create students
    student1 = create_student(store, StudentCreate(
        first_name="Emily",
        last_name="Johnson",
        email="emily.johnson@university.edu",
        phone="+1-555-0101",
        date_of_birth=date(2002, 3, 15),
        address="123 College Ave, Boston, MA 02115",
        program="Computer Science",
        enrollment_term="Fall 2024"
    ))
    
    student2 = create_student(store, StudentCreate(
        first_name="Michael",
        last_name="Chen",
        email="michael.chen@university.edu",
        phone="+1-555-0102",
        date_of_birth=date(2001, 7, 22),
        address="456 University Blvd, Boston, MA 02116",
        program="Business Administration",
        enrollment_term="Fall 2024"
    ))
    
    student3 = create_student(store, StudentCreate(
        first_name="Sarah",
        last_name="Williams",
        email="sarah.williams@university.edu",
        phone="+1-555-0103",
        date_of_birth=date(2002, 11, 8),
        address="789 Campus Dr, Boston, MA 02117",
        program="Biology",
        enrollment_term="Spring 2025"
    ))
    
    student4 = create_student(store, StudentCreate(
        first_name="James",
        last_name="Rodriguez",
        email="james.rodriguez@university.edu",
        phone="+1-555-0104",
        date_of_birth=date(2001, 5, 30),
        address="321 Scholar Lane, Boston, MA 02118",
        program="Engineering",
        enrollment_term="Fall 2024"
    ))
    
    # Update student statuses
    if student1:
        update_student(store, student1["id"], StudentUpdate(status="in_progress"))
    if student2:
        update_student(store, student2["id"], StudentUpdate(status="in_progress"))
    if student4:
        update_student(store, student4["id"], StudentUpdate(status="completed"))
    
    # Create documents
    if student1:
        create_document(store, DocumentCreate(
            student_id=student1["id"],
            document_type="government_id",
            file_name="emily_passport.pdf",
            file_url="/uploads/emily_passport.pdf",
            file_size_bytes=1024000,
            notes="US Passport"
        ))
        doc = create_document(store, DocumentCreate(
            student_id=student1["id"],
            document_type="transcript",
            file_name="emily_transcript.pdf",
            file_url="/uploads/emily_transcript.pdf",
            file_size_bytes=512000
        ))
        if doc:
            verify_document(store, doc["id"], DocumentVerification(
                verification_status="verified",
                reviewer_notes="Verified official transcript"
            ))
    
    if student2:
        create_document(store, DocumentCreate(
            student_id=student2["id"],
            document_type="government_id",
            file_name="michael_id.pdf",
            file_url="/uploads/michael_id.pdf",
            file_size_bytes=768000,
            notes="State ID"
        ))
        create_document(store, DocumentCreate(
            student_id=student2["id"],
            document_type="vaccination_record",
            file_name="michael_vaccines.pdf",
            file_url="/uploads/michael_vaccines.pdf",
            file_size_bytes=256000
        ))
    
    if student3:
        doc = create_document(store, DocumentCreate(
            student_id=student3["id"],
            document_type="proof_of_address",
            file_name="sarah_address.pdf",
            file_url="/uploads/sarah_address.pdf",
            file_size_bytes=128000
        ))
        if doc:
            verify_document(store, doc["id"], DocumentVerification(
                verification_status="rejected",
                reviewer_notes="Document is expired, please submit current utility bill"
            ))
    
    # Create tasks
    if student1:
        create_task(store, TaskCreate(
            student_id=student1["id"],
            title="Complete Financial Aid Application",
            description="Submit FAFSA and university financial aid forms",
            due_date=today + timedelta(days=14),
            category="form"
        ))
        task = create_task(store, TaskCreate(
            student_id=student1["id"],
            title="Submit Official Transcripts",
            description="Request and submit official high school transcripts",
            due_date=today + timedelta(days=7),
            category="document"
        ))
        if task:
            update_task(store, task["id"], TaskUpdate(status="completed"))
        create_task(store, TaskCreate(
            student_id=student1["id"],
            title="Attend New Student Orientation",
            description="Virtual orientation session for incoming freshmen",
            due_date=today + timedelta(days=21),
            category="orientation"
        ))
    
    if student2:
        create_task(store, TaskCreate(
            student_id=student2["id"],
            title="Pay Enrollment Deposit",
            description="Submit $500 enrollment deposit to secure your spot",
            due_date=today - timedelta(days=3),
            category="payment"
        ))
        create_task(store, TaskCreate(
            student_id=student2["id"],
            title="Complete Health Forms",
            description="Submit immunization records and health insurance information",
            due_date=today + timedelta(days=10),
            category="form"
        ))
    
    if student3:
        create_task(store, TaskCreate(
            student_id=student3["id"],
            title="Submit Proof of Address",
            description="Upload valid proof of residency document",
            due_date=today + timedelta(days=5),
            category="document"
        ))
    
    if student4:
        task1 = create_task(store, TaskCreate(
            student_id=student4["id"],
            title="Complete All Onboarding Steps",
            description="Ensure all required documents and forms are submitted",
            due_date=today - timedelta(days=7),
            category="other"
        ))
        if task1:
            update_task(store, task1["id"], TaskUpdate(status="completed"))
        task2 = create_task(store, TaskCreate(
            student_id=student4["id"],
            title="Register for Classes",
            description="Select and register for Fall 2024 courses",
            due_date=today - timedelta(days=5),
            category="form"
        ))
        if task2:
            update_task(store, task2["id"], TaskUpdate(status="completed"))