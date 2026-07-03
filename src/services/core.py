import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import (
    StudentCreate, StudentUpdate, TaskCreate, TaskUpdate,
    DocumentCreate, DocumentUpdate, NotificationCreate, NotificationUpdate
)
from src.database import get_store

# Student functions
_STUDENTS_COLLECTION = "students"

def _next_student_id(store: dict[str, Any]) -> str:
    count = len(store[_STUDENTS_COLLECTION])
    return f"STU-{count + 1:06d}"

def _calculate_progress_percentage(store: dict[str, Any], student_id: str) -> int:
    """Calculate student progress based on completed tasks."""
    tasks = [t for t in store["tasks"].values() if t.get("student_id") == student_id]
    if not tasks:
        return 0
    completed = len([t for t in tasks if t.get("status") == "completed"])
    return int((completed / len(tasks)) * 100)

def create_student(store: dict[str, Any], data: StudentCreate) -> dict:
    # Check email uniqueness
    for student in store[_STUDENTS_COLLECTION].values():
        if student.get("email") == data.email:
            from fastapi import HTTPException
            raise HTTPException(status_code=422, detail="Email already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "student_id": _next_student_id(store),
        "status": "pending",
        "progress_percentage": 0,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_STUDENTS_COLLECTION][record_id] = record
    return record

def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    student = store[_STUDENTS_COLLECTION].get(student_id)
    if student:
        # Update progress percentage
        student["progress_percentage"] = _calculate_progress_percentage(store, student_id)
    return student

def update_student(store: dict[str, Any], student_id: str, data: StudentUpdate) -> Optional[dict]:
    record = store[_STUDENTS_COLLECTION].get(student_id)
    if not record:
        return None
    
    # Email is immutable after creation - skip if provided
    update_data = data.model_dump(exclude_unset=True)
    if "email" in update_data:
        del update_data["email"]
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    record["progress_percentage"] = _calculate_progress_percentage(store, student_id)
    return record

def get_students(store: dict[str, Any], search: str = None, status: str = None,
                program: str = None, sort_by: str = "created_at", order: str = "desc",
                page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_STUDENTS_COLLECTION].values())
    
    # Update progress for all students
    for item in items:
        item["progress_percentage"] = _calculate_progress_percentage(store, item["id"])
    
    # Search in first_name, last_name, email
    if search:
        search_lower = search.lower()
        items = [
            i for i in items 
            if (search_lower in str(i.get("first_name", "")).lower() or
                search_lower in str(i.get("last_name", "")).lower() or
                search_lower in str(i.get("email", "")).lower())
        ]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by program
    if program:
        items = [i for i in items if i.get("program") == program]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "name":
        items.sort(key=lambda i: f"{i.get('first_name', '')} {i.get('last_name', '')}", reverse=reverse)
    else:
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
        "pages": (total + page_size - 1) // page_size if total > 0 else 1
    }

# Task functions
_TASKS_COLLECTION = "tasks"

def _is_task_overdue(task: dict) -> bool:
    """Check if task is overdue based on due_date and status."""
    if task.get("status") == "completed":
        return False
    due_date_str = task.get("due_date")
    if not due_date_str:
        return False
    try:
        if isinstance(due_date_str, str):
            due_date = datetime.strptime(due_date_str, "%Y-%m-%d").date()
        else:
            due_date = due_date_str
        return due_date < date.today()
    except (ValueError, TypeError):
        return False

def create_task(store: dict[str, Any], data: TaskCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "status": "pending",
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    record["is_overdue"] = _is_task_overdue(record)
    store[_TASKS_COLLECTION][record_id] = record
    return record

def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store[_TASKS_COLLECTION].get(task_id)
    if task:
        task["is_overdue"] = _is_task_overdue(task)
    return task

def update_task(store: dict[str, Any], task_id: str, data: TaskUpdate) -> Optional[dict]:
    record = store[_TASKS_COLLECTION].get(task_id)
    if not record:
        return None
    
    old_status = record.get("status")
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    record["is_overdue"] = _is_task_overdue(record)
    
    # If status changed, recalculate student progress
    new_status = record.get("status")
    if old_status != new_status:
        student_id = record.get("student_id")
        if student_id and student_id in store[_STUDENTS_COLLECTION]:
            store[_STUDENTS_COLLECTION][student_id]["progress_percentage"] = _calculate_progress_percentage(store, student_id)
    
    return record

def delete_task(store: dict[str, Any], task_id: str) -> bool:
    if task_id not in store[_TASKS_COLLECTION]:
        return False
    
    # Get student_id before deleting
    task = store[_TASKS_COLLECTION][task_id]
    student_id = task.get("student_id")
    
    del store[_TASKS_COLLECTION][task_id]
    
    # Recalculate student progress
    if student_id and student_id in store[_STUDENTS_COLLECTION]:
        store[_STUDENTS_COLLECTION][student_id]["progress_percentage"] = _calculate_progress_percentage(store, student_id)
    
    return True

def get_tasks(store: dict[str, Any], student_id: str = None, status: str = None,
              category: str = None, sort_by: str = "due_date", order: str = "asc",
              page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_TASKS_COLLECTION].values())
    
    # Update is_overdue for all tasks
    for item in items:
        item["is_overdue"] = _is_task_overdue(item)
    
    # Filter by student_id
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by category
    if category:
        items = [i for i in items if i.get("category") == category]
    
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
        "pages": (total + page_size - 1) // page_size if total > 0 else 1
    }

# Document functions
_DOCUMENTS_COLLECTION = "documents"

def create_document(store: dict[str, Any], data: DocumentCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "status": "pending",
        "uploaded_at": now,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_DOCUMENTS_COLLECTION][record_id] = record
    return record

def get_document(store: dict[str, Any], document_id: str) -> Optional[dict]:
    return store[_DOCUMENTS_COLLECTION].get(document_id)

def update_document(store: dict[str, Any], document_id: str, data: DocumentUpdate) -> Optional[dict]:
    record = store[_DOCUMENTS_COLLECTION].get(document_id)
    if not record:
        return None
    
    old_status = record.get("status")
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Set verified_at when status changes to verified
    new_status = record.get("status")
    if old_status != "verified" and new_status == "verified":
        record["verified_at"] = datetime.utcnow()
    
    return record

def delete_document(store: dict[str, Any], document_id: str) -> bool:
    if document_id not in store[_DOCUMENTS_COLLECTION]:
        return False
    del store[_DOCUMENTS_COLLECTION][document_id]
    return True

def get_documents(store: dict[str, Any], student_id: str = None, status: str = None,
                  document_type: str = None, sort_by: str = "uploaded_at", order: str = "desc",
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_DOCUMENTS_COLLECTION].values())
    
    # Filter by student_id
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by document_type
    if document_type:
        items = [i for i in items if i.get("document_type") == document_type]
    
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
        "pages": (total + page_size - 1) // page_size if total > 0 else 1
    }

# Notification functions
_NOTIFICATIONS_COLLECTION = "notifications"

def create_notification(store: dict[str, Any], data: NotificationCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "status": "unread",
        "sent_at": now,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[_NOTIFICATIONS_COLLECTION][record_id] = record
    return record

def update_notification(store: dict[str, Any], notification_id: str, data: NotificationUpdate) -> Optional[dict]:
    record = store[_NOTIFICATIONS_COLLECTION].get(notification_id)
    if not record:
        return None
    
    old_status = record.get("status")
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Set read_at when status changes to read
    new_status = record.get("status")
    if old_status != "read" and new_status == "read":
        record["read_at"] = datetime.utcnow()
    
    return record

def get_notifications(store: dict[str, Any], student_id: str = None, status: str = None,
                      channel: str = None, sort_by: str = "created_at", order: str = "desc",
                      page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_NOTIFICATIONS_COLLECTION].values())
    
    # Filter by student_id
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by channel
    if channel:
        items = [i for i in items if i.get("channel") == channel]
    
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
        "pages": (total + page_size - 1) // page_size if total > 0 else 1
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed students
    if not store[_STUDENTS_COLLECTION]:
        students_data = [
            StudentCreate(
                first_name="Emma",
                last_name="Johnson",
                email="emma.johnson@email.com",
                phone="+1-555-0101",
                program="Computer Science",
                preferred_language="en"
            ),
            StudentCreate(
                first_name="Carlos",
                last_name="Rodriguez",
                email="carlos.rodriguez@email.com",
                phone="+1-555-0102",
                program="Business Administration",
                preferred_language="es"
            ),
            StudentCreate(
                first_name="Aisha",
                last_name="Patel",
                email="aisha.patel@email.com",
                phone="+1-555-0103",
                program="Data Science",
                preferred_language="en"
            ),
            StudentCreate(
                first_name="Li",
                last_name="Zhang",
                email="li.zhang@email.com",
                phone="+1-555-0104",
                program="Engineering",
                preferred_language="zh"
            )
        ]
        
        student_ids = []
        for student_data in students_data:
            student = create_student(store, student_data)
            student_ids.append(student["id"])
    else:
        student_ids = list(store[_STUDENTS_COLLECTION].keys())
    
    # Seed tasks
    if not store[_TASKS_COLLECTION] and student_ids:
        today = date.today()
        tasks_data = [
            TaskCreate(
                student_id=student_ids[0],
                title="Submit Application Documents",
                description="Upload required transcripts and certificates",
                category="documents",
                priority="high",
                due_date=today + timedelta(days=7)
            ),
            TaskCreate(
                student_id=student_ids[0],
                title="Complete Enrollment Form",
                description="Fill out all required enrollment information",
                category="enrollment",
                priority="medium",
                due_date=today + timedelta(days=14)
            ),
            TaskCreate(
                student_id=student_ids[1],
                title="Financial Aid Application",
                description="Submit FAFSA and supporting documents",
                category="financial_aid",
                priority="high",
                due_date=today + timedelta(days=10)
            ),
            TaskCreate(
                student_id=student_ids[1],
                title="Attend Virtual Orientation",
                description="Join the online orientation session",
                category="orientation",
                priority="medium",
                due_date=today + timedelta(days=21)
            ),
            TaskCreate(
                student_id=student_ids[2],
                title="Medical Records Submission",
                description="Provide immunization records and health forms",
                category="documents",
                priority="low",
                due_date=today + timedelta(days=30)
            )
        ]
        
        for task_data in tasks_data:
            create_task(store, task_data)
    
    # Seed documents
    if not store[_DOCUMENTS_COLLECTION] and student_ids:
        documents_data = [
            DocumentCreate(
                student_id=student_ids[0],
                name="High School Transcript",
                description="Official transcript from Jefferson High School",
                document_type="transcript",
                file_url="https://example.com/docs/transcript_emma.pdf",
                file_size=1024576
            ),
            DocumentCreate(
                student_id=student_ids[0],
                name="Driver's License",
                description="Government issued photo ID",
                document_type="id_document",
                file_url="https://example.com/docs/id_emma.pdf",
                file_size=512000
            ),
            DocumentCreate(
                student_id=student_ids[1],
                name="Bank Statements",
                description="Last 3 months of bank statements for financial aid",
                document_type="financial",
                file_url="https://example.com/docs/bank_carlos.pdf",
                file_size=2048000
            ),
            DocumentCreate(
                student_id=student_ids[2],
                name="Immunization Records",
                description="Complete vaccination history",
                document_type="medical",
                file_url="https://example.com/docs/medical_aisha.pdf",
                file_size=768000
            )
        ]
        
        for doc_data in documents_data:
            create_document(store, doc_data)
    
    # Seed notifications
    if not store[_NOTIFICATIONS_COLLECTION] and student_ids:
        notifications_data = [
            NotificationCreate(
                student_id=student_ids[0],
                title="Welcome to University!",
                message="Welcome Emma! Your application has been received. Please check your task list for next steps.",
                channel="email",
                priority="medium"
            ),
            NotificationCreate(
                student_id=student_ids[0],
                title="Document Upload Reminder",
                message="Don't forget to upload your transcripts by the deadline.",
                channel="in_app",
                priority="high"
            ),
            NotificationCreate(
                student_id=student_ids[1],
                title="Financial Aid Deadline Approaching",
                message="Your financial aid application is due in 5 days. Please submit all required documents.",
                channel="sms",
                priority="high"
            ),
            NotificationCreate(
                student_id=student_ids[2],
                title="Orientation Schedule Available",
                message="Your orientation schedule is now available. Click here to view details.",
                channel="push",
                priority="low"
            )
        ]
        
        for notif_data in notifications_data:
            create_notification(store, notif_data)