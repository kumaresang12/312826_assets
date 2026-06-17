import uuid
from datetime import datetime, date
from typing import Any, Optional, Union

from src.schemas import (
    StudentCreate, StudentUpdate,
    DocumentCreate, DocumentUpdate, DocumentReview,
    TaskCreate, TaskUpdate,
    NotificationCreate, NotificationUpdate,
)
from src.database import get_store


def _next_student_number(store: dict[str, Any]) -> str:
    count = len(store["students"])
    return f"STU-{count + 1:06d}"


def _calculate_progress(store: dict[str, Any], student_id: str) -> int:
    tasks = [t for t in store["tasks"].values() if t["student_id"] == student_id]
    documents = [d for d in store["documents"].values() if d["student_id"] == student_id]
    
    completed_tasks = sum(1 for t in tasks if t["status"] == "completed")
    approved_documents = sum(1 for d in documents if d["status"] == "approved")
    
    total_items = len(tasks) + len(documents)
    if total_items == 0:
        return 0
    
    return int((completed_tasks + approved_documents) / total_items * 100)


def _update_student_progress(store: dict[str, Any], student_id: str) -> None:
    if student_id in store["students"]:
        progress = _calculate_progress(store, student_id)
        store["students"][student_id]["progress_percentage"] = progress
        store["students"][student_id]["updated_at"] = datetime.utcnow()


def _compute_is_overdue(task: dict) -> bool:
    if task["status"] == "completed":
        return False
    if task["due_date"] is None:
        return False
    due = task["due_date"]
    if isinstance(due, str):
        due = date.fromisoformat(due)
    return due < date.today()


def _get_student_name(store: dict[str, Any], student_id: str) -> str:
    student = store["students"].get(student_id)
    return student["full_name"] if student else "Unknown"


# Student Functions
def create_student(store: dict[str, Any], data: StudentCreate) -> Optional[dict]:
    # Check email uniqueness
    for student in store["students"].values():
        if student["email"].lower() == data.email.lower():
            return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "student_number": _next_student_number(store),
        "email": data.email,
        "full_name": data.full_name,
        "phone_number": data.phone_number,
        "date_of_birth": data.date_of_birth,
        "address": data.address,
        "program": data.program,
        "enrollment_term": data.enrollment_term,
        "status": "pending",
        "progress_percentage": 0,
        "created_at": now,
        "updated_at": now,
    }
    store["students"][record_id] = record
    return record


def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    return store["students"].get(student_id)


def get_students(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["students"].values())
    
    # Search by name or email
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("full_name", "").lower()
            or search_lower in i.get("email", "").lower()
        ]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = order == "desc"
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return "" if isinstance(item.get("created_at"), datetime) else 0
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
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
        "total_pages": total_pages,
    }


def update_student(store: dict[str, Any], student_id: str, data: StudentUpdate) -> Optional[dict]:
    record = store["students"].get(student_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_student(store: dict[str, Any], student_id: str) -> bool:
    if student_id not in store["students"]:
        return False
    
    # Cascade delete documents
    docs_to_delete = [d_id for d_id, d in store["documents"].items() if d["student_id"] == student_id]
    for d_id in docs_to_delete:
        del store["documents"][d_id]
    
    # Cascade delete tasks
    tasks_to_delete = [t_id for t_id, t in store["tasks"].items() if t["student_id"] == student_id]
    for t_id in tasks_to_delete:
        # Unset depends_on_task_id for tasks that depend on this one
        for task in store["tasks"].values():
            if task.get("depends_on_task_id") == t_id:
                task["depends_on_task_id"] = None
        del store["tasks"][t_id]
    
    # Cascade delete notifications
    notifs_to_delete = [n_id for n_id, n in store["notifications"].items() if n["student_id"] == student_id]
    for n_id in notifs_to_delete:
        del store["notifications"][n_id]
    
    del store["students"][student_id]
    return True


# Document Functions
def create_document(store: dict[str, Any], data: DocumentCreate) -> Optional[dict]:
    # Validate student exists
    if data.student_id not in store["students"]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "student_id": data.student_id,
        "student_name": _get_student_name(store, data.student_id),
        "document_type": data.document_type,
        "file_name": data.file_name,
        "file_url": data.file_url,
        "file_size_bytes": data.file_size_bytes,
        "mime_type": data.mime_type,
        "status": "pending",
        "notes": data.notes,
        "reviewer_notes": None,
        "reviewed_at": None,
        "version": 1,
        "created_at": now,
        "updated_at": now,
    }
    store["documents"][record_id] = record
    _update_student_progress(store, data.student_id)
    return record


def get_document(store: dict[str, Any], document_id: str) -> Optional[dict]:
    doc = store["documents"].get(document_id)
    if doc:
        doc["student_name"] = _get_student_name(store, doc["student_id"])
    return doc


def get_documents(
    store: dict[str, Any],
    student_id: str = None,
    document_type: str = None,
    status: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["documents"].values())
    
    # Add student_name to each document
    for item in items:
        item["student_name"] = _get_student_name(store, item["student_id"])
    
    # Filter by student_id
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    
    # Filter by document_type
    if document_type:
        items = [i for i in items if i.get("document_type") == document_type]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort
    reverse = order == "desc"
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return ""
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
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
        "total_pages": total_pages,
    }


def update_document(store: dict[str, Any], document_id: str, data: DocumentUpdate) -> Optional[dict]:
    record = store["documents"].get(document_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        if field not in ["file_url", "file_name", "status"]:  # immutable/review-only fields
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    record["student_name"] = _get_student_name(store, record["student_id"])
    return record


def delete_document(store: dict[str, Any], document_id: str) -> bool:
    doc = store["documents"].get(document_id)
    if not doc:
        return False
    
    student_id = doc["student_id"]
    del store["documents"][document_id]
    _update_student_progress(store, student_id)
    return True


def review_document(store: dict[str, Any], document_id: str, data: DocumentReview) -> Optional[dict]:
    record = store["documents"].get(document_id)
    if not record:
        return None
    
    now = datetime.utcnow()
    record["status"] = data.decision
    record["reviewer_notes"] = data.reviewer_notes
    record["reviewed_at"] = now
    record["updated_at"] = now
    record["student_name"] = _get_student_name(store, record["student_id"])
    
    # Create notification for student
    notification_type = "approval" if data.decision == "approved" else "rejection"
    title = f"Document {data.decision.capitalize()}"
    message = f"Your {record['document_type'].replace('_', ' ')} has been {data.decision}."
    if data.reviewer_notes:
        message += f" Notes: {data.reviewer_notes}"
    
    create_notification(store, NotificationCreate(
        student_id=record["student_id"],
        notification_type=notification_type,
        title=title,
        message=message,
    ))
    
    _update_student_progress(store, record["student_id"])
    return record


# Task Functions
def create_task(store: dict[str, Any], data: TaskCreate) -> Union[Optional[dict], str]:
    # Validate student exists
    if data.student_id not in store["students"]:
        return None
    
    # Validate dependency task if provided
    if data.depends_on_task_id:
        dep_task = store["tasks"].get(data.depends_on_task_id)
        if not dep_task or dep_task["student_id"] != data.student_id:
            return "dependency_not_found"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "student_id": data.student_id,
        "student_name": _get_student_name(store, data.student_id),
        "title": data.title,
        "description": data.description,
        "category": data.category,
        "status": "not_started",
        "due_date": data.due_date,
        "is_overdue": False,
        "depends_on_task_id": data.depends_on_task_id,
        "completed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    record["is_overdue"] = _compute_is_overdue(record)
    store["tasks"][record_id] = record
    _update_student_progress(store, data.student_id)
    return record


def get_task(store: dict[str, Any], task_id: str) -> Optional[dict]:
    task = store["tasks"].get(task_id)
    if task:
        task["student_name"] = _get_student_name(store, task["student_id"])
        task["is_overdue"] = _compute_is_overdue(task)
    return task


def get_tasks(
    store: dict[str, Any],
    student_id: str = None,
    status: str = None,
    category: str = None,
    is_overdue: bool = None,
    sort_by: str = "due_date",
    order: str = "asc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["tasks"].values())
    
    # Add computed fields
    for item in items:
        item["student_name"] = _get_student_name(store, item["student_id"])
        item["is_overdue"] = _compute_is_overdue(item)
    
    # Filter by student_id
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by category
    if category:
        items = [i for i in items if i.get("category") == category]
    
    # Filter by is_overdue
    if is_overdue is not None:
        items = [i for i in items if i.get("is_overdue") == is_overdue]
    
    # Sort
    reverse = order == "desc"
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            if sort_by == "due_date":
                return date.max if not reverse else date.min
            return ""
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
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
        "total_pages": total_pages,
    }


def update_task(store: dict[str, Any], task_id: str, data: TaskUpdate) -> Union[Optional[dict], str]:
    record = store["tasks"].get(task_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate new dependency if provided
    if "depends_on_task_id" in update_data and update_data["depends_on_task_id"]:
        dep_task = store["tasks"].get(update_data["depends_on_task_id"])
        if not dep_task or dep_task["student_id"] != record["student_id"]:
            return "dependency_not_found"
    
    # Check if trying to progress task with uncompleted dependency
    new_status = update_data.get("status")
    if new_status in ["in_progress", "completed"] and record.get("depends_on_task_id"):
        dep_task = store["tasks"].get(record["depends_on_task_id"])
        if dep_task and dep_task["status"] != "completed":
            return "dependency_not_completed"
    
    for field, value in update_data.items():
        record[field] = value
    
    # Set completed_at if status changes to completed
    if new_status == "completed" and record.get("completed_at") is None:
        record["completed_at"] = datetime.utcnow()
        # Unblock dependent tasks
        for task in store["tasks"].values():
            if task.get("depends_on_task_id") == task_id and task["status"] == "blocked":
                task["status"] = "not_started"
                task["updated_at"] = datetime.utcnow()
    
    record["updated_at"] = datetime.utcnow()
    record["student_name"] = _get_student_name(store, record["student_id"])
    record["is_overdue"] = _compute_is_overdue(record)
    
    _update_student_progress(store, record["student_id"])
    return record


def delete_task(store: dict[str, Any], task_id: str) -> bool:
    task = store["tasks"].get(task_id)
    if not task:
        return False
    
    student_id = task["student_id"]
    
    # Unset depends_on_task_id for tasks that depend on this one
    for other_task in store["tasks"].values():
        if other_task.get("depends_on_task_id") == task_id:
            other_task["depends_on_task_id"] = None
            other_task["updated_at"] = datetime.utcnow()
    
    del store["tasks"][task_id]
    _update_student_progress(store, student_id)
    return True


# Notification Functions
def create_notification(store: dict[str, Any], data: NotificationCreate) -> Optional[dict]:
    # Validate student exists
    if data.student_id not in store["students"]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "student_id": data.student_id,
        "notification_type": data.notification_type,
        "title": data.title,
        "message": data.message,
        "is_read": False,
        "created_at": now,
        "updated_at": now,
    }
    store["notifications"][record_id] = record
    return record


def get_notification(store: dict[str, Any], notification_id: str) -> Optional[dict]:
    return store["notifications"].get(notification_id)


def get_notifications(
    store: dict[str, Any],
    student_id: str = None,
    is_read: bool = None,
    notification_type: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["notifications"].values())
    
    # Filter by student_id
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    
    # Filter by is_read
    if is_read is not None:
        items = [i for i in items if i.get("is_read") == is_read]
    
    # Filter by notification_type
    if notification_type:
        items = [i for i in items if i.get("notification_type") == notification_type]
    
    # Sort
    reverse = order == "desc"
    
    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            return ""
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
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
        "total_pages": total_pages,
    }


def update_notification(store: dict[str, Any], notification_id: str, data: NotificationUpdate) -> Optional[dict]:
    record = store["notifications"].get(notification_id)
    if not record:
        return None
    
    if data.is_read is not None:
        record["is_read"] = data.is_read
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_notification(store: dict[str, Any], notification_id: str) -> bool:
    if notification_id not in store["notifications"]:
        return False
    del store["notifications"][notification_id]
    return True


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    students = list(store["students"].values())
    documents = list(store["documents"].values())
    tasks = list(store["tasks"].values())
    
    total_students = len(students)
    students_pending = sum(1 for s in students if s["status"] == "pending")
    students_in_progress = sum(1 for s in students if s["status"] == "in_progress")
    students_completed = sum(1 for s in students if s["status"] == "completed")
    students_blocked = sum(1 for s in students if s["status"] == "blocked")
    
    documents_pending_review = sum(1 for d in documents if d["status"] == "pending")
    documents_approved = sum(1 for d in documents if d["status"] == "approved")
    documents_rejected = sum(1 for d in documents if d["status"] == "rejected")
    
    tasks_overdue = sum(1 for t in tasks if _compute_is_overdue(t))
    
    avg_progress = 0.0
    if total_students > 0:
        avg_progress = sum(s["progress_percentage"] for s in students) / total_students
    
    return {
        "total_students": total_students,
        "students_pending": students_pending,
        "students_in_progress": students_in_progress,
        "students_completed": students_completed,
        "students_blocked": students_blocked,
        "documents_pending_review": documents_pending_review,
        "documents_approved": documents_approved,
        "documents_rejected": documents_rejected,
        "tasks_overdue": tasks_overdue,
        "average_progress_percentage": round(avg_progress, 2),
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store["students"]:
        return
    
    from datetime import timedelta
    
    # Create sample students
    student1 = create_student(store, StudentCreate(
        email="john.smith@university.edu",
        full_name="John Smith",
        phone_number="+1-555-0101",
        date_of_birth=date(2002, 3, 15),
        address="123 Campus Drive, College Town, ST 12345",
        program="Computer Science",
        enrollment_term="Fall 2024",
    ))
    
    student2 = create_student(store, StudentCreate(
        email="emily.johnson@university.edu",
        full_name="Emily Johnson",
        phone_number="+1-555-0102",
        date_of_birth=date(2001, 7, 22),
        address="456 University Ave, College Town, ST 12345",
        program="Business Administration",
        enrollment_term="Fall 2024",
    ))
    
    student3 = create_student(store, StudentCreate(
        email="michael.williams@university.edu",
        full_name="Michael Williams",
        phone_number="+1-555-0103",
        date_of_birth=date(2003, 1, 8),
        address="789 Scholar Lane, College Town, ST 12345",
        program="Engineering",
        enrollment_term="Spring 2025",
    ))
    
    student4 = create_student(store, StudentCreate(
        email="sarah.davis@university.edu",
        full_name="Sarah Davis",
        phone_number="+1-555-0104",
        date_of_birth=date(2002, 11, 30),
        address="321 Academic Blvd, College Town, ST 12345",
        program="Biology",
        enrollment_term="Fall 2024",
    ))
    
    # Update student statuses
    update_student(store, student2["id"], StudentUpdate(status="in_progress"))
    update_student(store, student4["id"], StudentUpdate(status="completed"))
    
    # Create sample documents
    create_document(store, DocumentCreate(
        student_id=student1["id"],
        document_type="government_id",
        file_name="john_smith_id.pdf",
        file_url="https://storage.example.com/docs/john_smith_id.pdf",
        file_size_bytes=1024000,
        mime_type="application/pdf",
        notes="Driver's license scan",
    ))
    
    create_document(store, DocumentCreate(
        student_id=student1["id"],
        document_type="transcript",
        file_name="john_smith_transcript.pdf",
        file_url="https://storage.example.com/docs/john_smith_transcript.pdf",
        file_size_bytes=2048000,
        mime_type="application/pdf",
    ))
    
    doc3 = create_document(store, DocumentCreate(
        student_id=student2["id"],
        document_type="government_id",
        file_name="emily_johnson_id.pdf",
        file_url="https://storage.example.com/docs/emily_johnson_id.pdf",
        file_size_bytes=950000,
        mime_type="application/pdf",
    ))
    
    # Review a document
    review_document(store, doc3["id"], DocumentReview(
        decision="approved",
        reviewer_notes="Identity verified successfully",
    ))
    
    create_document(store, DocumentCreate(
        student_id=student3["id"],
        document_type="vaccination_record",
        file_name="michael_williams_vax.pdf",
        file_url="https://storage.example.com/docs/michael_williams_vax.pdf",
        file_size_bytes=512000,
        mime_type="application/pdf",
    ))
    
    # Create sample tasks
    today = date.today()
    
    task1 = create_task(store, TaskCreate(
        student_id=student1["id"],
        title="Complete Enrollment Form",
        description="Fill out and submit the online enrollment form",
        category="administrative",
        due_date=today + timedelta(days=7),
    ))
    
    create_task(store, TaskCreate(
        student_id=student1["id"],
        title="Submit Transcripts",
        description="Upload official transcripts from previous institution",
        category="academic",
        due_date=today + timedelta(days=14),
        depends_on_task_id=task1["id"],
    ))
    
    create_task(store, TaskCreate(
        student_id=student1["id"],
        title="Pay Enrollment Deposit",
        description="Submit $500 enrollment deposit to secure your spot",
        category="financial",
        due_date=today + timedelta(days=10),
    ))
    
    task4 = create_task(store, TaskCreate(
        student_id=student2["id"],
        title="Health Insurance Verification",
        description="Submit proof of health insurance or enroll in student plan",
        category="compliance",
        due_date=today - timedelta(days=3),  # Overdue
    ))
    
    create_task(store, TaskCreate(
        student_id=student2["id"],
        title="Orientation Registration",
        description="Register for new student orientation session",
        category="administrative",
        due_date=today + timedelta(days=5),
    ))
    
    # Update task to in_progress
    update_task(store, task4["id"], TaskUpdate(status="in_progress"))
    
    create_task(store, TaskCreate(
        student_id=student3["id"],
        title="Housing Application",
        description="Complete on-campus housing application",
        category="administrative",
        due_date=today + timedelta(days=21),
    ))
    
    # Create sample notifications
    create_notification(store, NotificationCreate(
        student_id=student1["id"],
        notification_type="reminder",
        title="Enrollment Form Reminder",
        message="Don't forget to complete your enrollment form by the deadline.",
    ))
    
    create_notification(store, NotificationCreate(
        student_id=student2["id"],
        notification_type="deadline",
        title="Health Insurance Deadline Passed",
        message="Your health insurance verification deadline has passed. Please submit immediately.",
    ))
    
    create_notification(store, NotificationCreate(
        student_id=student3["id"],
        notification_type="system",
        title="Welcome to Student Portal",
        message="Welcome! Start your onboarding journey by completing your required documents and tasks.",
    ))
    
    # Update progress for all students
    for student_id in [student1["id"], student2["id"], student3["id"], student4["id"]]:
        _update_student_progress(store, student_id)