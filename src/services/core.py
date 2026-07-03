import uuid
from datetime import datetime, timedelta
from typing import Any, Optional
from src.schemas import StudentRequest, StudentUpdate, TaskRequest, TaskUpdate, DocumentRequest, DocumentUpdate
from src.database import get_store

_STUDENTS_COLLECTION = "students"
_TASKS_COLLECTION = "tasks" 
_DOCUMENTS_COLLECTION = "documents"

# Student counter for generating student IDs
_student_counter = 0

def _next_student_id(store: dict[str, Any]) -> str:
    global _student_counter
    year = datetime.utcnow().year
    count = len(store[_STUDENTS_COLLECTION])
    _student_counter = max(_student_counter, count)
    _student_counter += 1
    return f"STU-{year}{_student_counter:05d}"

def _calculate_progress(store: dict[str, Any], student_id: str) -> int:
    """Calculate student progress based on completed tasks percentage."""
    student_tasks = [task for task in store[_TASKS_COLLECTION].values() 
                    if task.get("student_id") == student_id]
    if not student_tasks:
        return 0
    
    completed_tasks = [task for task in student_tasks 
                      if task.get("status") == "completed"]
    
    return int((len(completed_tasks) / len(student_tasks)) * 100)

def _check_overdue_status(task: dict) -> dict:
    """Update task status to overdue if due_date has passed and status is pending/in_progress."""
    if (task.get("due_date") and 
        isinstance(task["due_date"], datetime) and
        task["due_date"] < datetime.utcnow() and
        task.get("status") in ["pending", "in_progress"]):
        task["status"] = "overdue"
    return task

# Student CRUD operations
def create_student(store: dict[str, Any], data: StudentRequest) -> dict:
    # Check email uniqueness
    for student in store[_STUDENTS_COLLECTION].values():
        if student.get("email") == data.email:
            raise ValueError("Email already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    student_id = _next_student_id(store)
    
    record = {
        "id": record_id,
        "student_id": student_id,
        "progress": 0,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_STUDENTS_COLLECTION][record_id] = record
    return record

def get_students(store: dict[str, Any], status: str = None, search: str = None, 
                page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_STUDENTS_COLLECTION].values())
    
    # Add computed progress field
    for item in items:
        item["progress"] = _calculate_progress(store, item["id"])
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Search across multiple fields
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("first_name", "")).lower() or
            search_lower in str(i.get("last_name", "")).lower() or
            search_lower in str(i.get("email", "")).lower() or
            search_lower in str(i.get("student_id", "")).lower()
        )]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "students": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    record = store[_STUDENTS_COLLECTION].get(student_id)
    if record:
        record["progress"] = _calculate_progress(store, student_id)
    return record

def update_student(store: dict[str, Any], student_id: str, data: StudentUpdate) -> Optional[dict]:
    record = store[_STUDENTS_COLLECTION].get(student_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check email uniqueness if email is being updated
    if "email" in update_data:
        for sid, student in store[_STUDENTS_COLLECTION].items():
            if sid != student_id and student.get("email") == update_data["email"]:
                raise ValueError("Email already exists")
    
    # student_id is immutable - remove if present
    update_data.pop("student_id", None)
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Recompute progress
    record["progress"] = _calculate_progress(store, student_id)
    
    return record

def delete_student(store: dict[str, Any], student_id: str) -> bool:
    if student_id not in store[_STUDENTS_COLLECTION]:
        return False
    
    # Cascade delete associated tasks and documents
    tasks_to_delete = [tid for tid, task in store[_TASKS_COLLECTION].items() 
                      if task.get("student_id") == student_id]
    for tid in tasks_to_delete:
        del store[_TASKS_COLLECTION][tid]
    
    docs_to_delete = [did for did, doc in store[_DOCUMENTS_COLLECTION].items() 
                     if doc.get("student_id") == student_id]
    for did in docs_to_delete:
        del store[_DOCUMENTS_COLLECTION][did]
    
    del store[_STUDENTS_COLLECTION][student_id]
    return True

# Task CRUD operations
def create_task(store: dict[str, Any], data: TaskRequest) -> dict:
    # Validate student exists
    if data.student_id not in store[_STUDENTS_COLLECTION]:
        raise ValueError("Student not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "completed_at": None,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_TASKS_COLLECTION][record_id] = record
    
    # Update student progress
    student = store[_STUDENTS_COLLECTION][data.student_id]
    student["progress"] = _calculate_progress(store, data.student_id)
    student["updated_at"] = now
    
    return _check_overdue_status(record)

def get_tasks(store: dict[str, Any], student_id: str = None, status: str = None,
             page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_TASKS_COLLECTION].values())
    
    # Check and update overdue status
    items = [_check_overdue_status(item) for item in items]
    
    # Filter by student_id
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by due_date asc then priority desc
    def sort_key(item):
        due_date = item.get("due_date") or datetime.max
        priority_order = {"high": 0, "medium": 1, "low": 2}
        priority_val = priority_order.get(item.get("priority", "medium"), 1)
        return (due_date, priority_val)
    
    items.sort(key=sort_key)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "tasks": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    record = store[_TASKS_COLLECTION].get(task_id)
    return _check_overdue_status(record) if record else None

def update_task(store: dict[str, Any], task_id: str, data: TaskUpdate) -> Optional[dict]:
    record = store[_TASKS_COLLECTION].get(task_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # student_id is immutable
    original_student_id = record.get("student_id")
    update_data.pop("student_id", None)
    
    # Handle status changes for completed_at
    if "status" in update_data:
        if update_data["status"] == "completed" and record.get("status") != "completed":
            record["completed_at"] = datetime.utcnow()
        elif update_data["status"] != "completed" and record.get("status") == "completed":
            record["completed_at"] = None
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Update student progress if task status changed
    if "status" in update_data and original_student_id:
        student = store[_STUDENTS_COLLECTION].get(original_student_id)
        if student:
            student["progress"] = _calculate_progress(store, original_student_id)
            student["updated_at"] = datetime.utcnow()
    
    return _check_overdue_status(record)

def delete_task(store: dict[str, Any], task_id: str) -> bool:
    if task_id not in store[_TASKS_COLLECTION]:
        return False
    
    task = store[_TASKS_COLLECTION][task_id]
    student_id = task.get("student_id")
    
    del store[_TASKS_COLLECTION][task_id]
    
    # Update student progress
    if student_id and student_id in store[_STUDENTS_COLLECTION]:
        student = store[_STUDENTS_COLLECTION][student_id]
        student["progress"] = _calculate_progress(store, student_id)
        student["updated_at"] = datetime.utcnow()
    
    return True

# Document CRUD operations  
def upload_document(store: dict[str, Any], data: DocumentRequest) -> dict:
    # Validate student exists
    if data.student_id not in store[_STUDENTS_COLLECTION]:
        raise ValueError("Student not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "verification_notes": None,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_DOCUMENTS_COLLECTION][record_id] = record
    return record

def get_documents(store: dict[str, Any], student_id: str = None, type: str = None,
                 status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_DOCUMENTS_COLLECTION].values())
    
    # Filter by student_id
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    
    # Filter by type
    if type:
        items = [i for i in items if i.get("type") == type]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "documents": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_document(store: dict[str, Any], document_id: str) -> Optional[dict]:
    return store[_DOCUMENTS_COLLECTION].get(document_id)

def update_document(store: dict[str, Any], document_id: str, data: DocumentUpdate) -> Optional[dict]:
    record = store[_DOCUMENTS_COLLECTION].get(document_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # file_url and student_id are immutable after creation
    update_data.pop("file_url", None)
    update_data.pop("student_id", None)
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return record

def delete_document(store: dict[str, Any], document_id: str) -> bool:
    if document_id not in store[_DOCUMENTS_COLLECTION]:
        return False
    del store[_DOCUMENTS_COLLECTION][document_id]
    return True

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store[_STUDENTS_COLLECTION]:
        return  # Already seeded
    
    # Create sample students
    students_data = [
        {
            "first_name": "Alice",
            "last_name": "Johnson", 
            "email": "alice.johnson@email.com",
            "phone": "+1-555-0101",
            "date_of_birth": "2000-03-15",
            "address": "123 Maple Street, Springfield, IL 62701",
            "program": "Computer Science",
            "status": "active"
        },
        {
            "first_name": "Bob",
            "last_name": "Smith",
            "email": "bob.smith@email.com", 
            "phone": "+1-555-0102",
            "date_of_birth": "1999-11-22",
            "address": "456 Oak Avenue, Madison, WI 53703",
            "program": "Business Administration",
            "status": "pending"
        },
        {
            "first_name": "Carol",
            "last_name": "Davis",
            "email": "carol.davis@email.com",
            "phone": "+1-555-0103", 
            "date_of_birth": "2001-07-08",
            "address": "789 Pine Road, Austin, TX 78701",
            "program": "Engineering",
            "status": "active"
        },
        {
            "first_name": "David",
            "last_name": "Wilson",
            "email": "david.wilson@email.com",
            "phone": "+1-555-0104",
            "date_of_birth": "1998-12-03",
            "program": "Liberal Arts", 
            "status": "completed"
        }
    ]
    
    created_students = []
    for student_data in students_data:
        from src.schemas import StudentRequest
        student_req = StudentRequest(**student_data)
        student = create_student(store, student_req)
        created_students.append(student)
    
    # Create sample tasks
    now = datetime.utcnow()
    tasks_data = [
        {
            "student_id": created_students[0]["id"],
            "title": "Upload Official Transcript",
            "description": "Please upload your official high school transcript",
            "type": "document_upload",
            "due_date": now + timedelta(days=7),
            "status": "pending",
            "priority": "high"
        },
        {
            "student_id": created_students[0]["id"],
            "title": "Complete Enrollment Form",
            "description": "Fill out the complete enrollment application form",
            "type": "form_completion",
            "due_date": now + timedelta(days=14),
            "status": "in_progress", 
            "priority": "medium"
        },
        {
            "student_id": created_students[1]["id"],
            "title": "Schedule Advisor Meeting",
            "description": "Schedule initial meeting with your academic advisor",
            "type": "meeting",
            "due_date": now + timedelta(days=3),
            "status": "pending",
            "priority": "high"
        },
        {
            "student_id": created_students[2]["id"],
            "title": "ID Verification",
            "description": "Verify your identity with uploaded photo ID",
            "type": "verification", 
            "due_date": now + timedelta(days=21),
            "status": "completed",
            "priority": "medium"
        }
    ]
    
    for task_data in tasks_data:
        from src.schemas import TaskRequest
        task_req = TaskRequest(**task_data)
        create_task(store, task_req)
    
    # Create sample documents
    documents_data = [
        {
            "student_id": created_students[0]["id"],
            "name": "High School Transcript - Alice Johnson",
            "type": "transcript",
            "file_url": "https://storage.example.com/docs/transcript_alice_johnson.pdf",
            "file_size": 245760,
            "mime_type": "application/pdf",
            "status": "verified"
        },
        {
            "student_id": created_students[0]["id"],
            "name": "Photo ID - Alice Johnson",
            "type": "id_card", 
            "file_url": "https://storage.example.com/docs/id_alice_johnson.jpg",
            "file_size": 102400,
            "mime_type": "image/jpeg",
            "status": "processing"
        },
        {
            "student_id": created_students[1]["id"],
            "name": "Application Form - Bob Smith",
            "type": "application",
            "file_url": "https://storage.example.com/docs/application_bob_smith.pdf", 
            "file_size": 512000,
            "mime_type": "application/pdf",
            "status": "pending"
        },
        {
            "student_id": created_students[2]["id"],
            "name": "Profile Photo - Carol Davis",
            "type": "photo",
            "file_url": "https://storage.example.com/docs/photo_carol_davis.png",
            "file_size": 76800,
            "mime_type": "image/png", 
            "status": "verified"
        }
    ]
    
    for doc_data in documents_data:
        from src.schemas import DocumentRequest
        doc_req = DocumentRequest(**doc_data)
        upload_document(store, doc_req)