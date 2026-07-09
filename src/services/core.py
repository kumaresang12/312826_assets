import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, List
from src.schemas import (
    StudentRequest, StudentUpdate, ChecklistItemUpdate,
    DocumentRequest, DocumentUpdate, IntegrationRequest
)
from src.database import get_store

# Collection names
STUDENTS_COLLECTION = "students"
CHECKLIST_ITEMS_COLLECTION = "checklist_items"
DOCUMENTS_COLLECTION = "documents"
INTEGRATIONS_COLLECTION = "integrations"

# Student functions
def create_student(store: dict[str, Any], data: StudentRequest) -> dict:
    # Check email uniqueness
    for student in store[STUDENTS_COLLECTION].values():
        if student["email"].lower() == data.email.lower():
            raise ValueError("Email already exists")
    
    # Check student_id_number uniqueness if provided
    if data.student_id_number:
        for student in store[STUDENTS_COLLECTION].values():
            if student.get("student_id_number") == data.student_id_number:
                raise ValueError("Student ID number already exists")
    
    student_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": student_id,
        **data.model_dump(),
        "status": "pending",
        "progress_percentage": 0,
        "created_at": now,
        "updated_at": now,
    }
    store[STUDENTS_COLLECTION][student_id] = record
    
    # Create default checklist items
    _create_default_checklist_items(store, student_id)
    
    return record

def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    student = store[STUDENTS_COLLECTION].get(student_id)
    if student:
        # Calculate progress percentage
        student = dict(student)  # Copy to avoid modifying stored record
        student["progress_percentage"] = _calculate_progress(store, student_id)
    return student

def get_students(store: dict[str, Any], search: str = None, status: str = None, 
                enrollment_term: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[STUDENTS_COLLECTION].values())
    
    # Search by email, first_name, last_name
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in i.get("email", "").lower() or
            search_lower in i.get("first_name", "").lower() or
            search_lower in i.get("last_name", "").lower()
        )]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by enrollment_term
    if enrollment_term:
        items = [i for i in items if i.get("enrollment_term") == enrollment_term]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Calculate progress for each student
    for item in items:
        item["progress_percentage"] = _calculate_progress(store, item["id"])
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "students": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def update_student(store: dict[str, Any], student_id: str, data: StudentRequest) -> Optional[dict]:
    record = store[STUDENTS_COLLECTION].get(student_id)
    if not record:
        return None
    
    # Check email uniqueness
    for sid, student in store[STUDENTS_COLLECTION].items():
        if sid != student_id and student["email"].lower() == data.email.lower():
            raise ValueError("Email already exists")
    
    # Check student_id_number uniqueness if provided
    if data.student_id_number:
        for sid, student in store[STUDENTS_COLLECTION].items():
            if sid != student_id and student.get("student_id_number") == data.student_id_number:
                raise ValueError("Student ID number already exists")
    
    # Update fields
    for field, value in data.model_dump().items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Recalculate progress
    record["progress_percentage"] = _calculate_progress(store, student_id)
    
    return record

# Checklist functions
def get_student_checklist(store: dict[str, Any], student_id: str) -> List[dict]:
    items = [item for item in store[CHECKLIST_ITEMS_COLLECTION].values() 
             if item["student_id"] == student_id]
    return sorted(items, key=lambda x: x.get("order_index", 0))

def update_checklist_item(store: dict[str, Any], student_id: str, item_id: str, 
                         data: ChecklistItemUpdate) -> Optional[dict]:
    item = store[CHECKLIST_ITEMS_COLLECTION].get(item_id)
    if not item or item["student_id"] != student_id:
        return None
    
    # Update fields
    for field, value in data.model_dump(exclude_unset=True).items():
        item[field] = value
    
    # Set completed_at when status becomes completed
    if data.status == "completed":
        item["completed_at"] = datetime.utcnow()
    elif data.status != "completed" and item.get("completed_at"):
        item["completed_at"] = None
    
    item["updated_at"] = datetime.utcnow()
    
    # Update student progress
    student = store[STUDENTS_COLLECTION].get(student_id)
    if student:
        student["progress_percentage"] = _calculate_progress(store, student_id)
        student["updated_at"] = datetime.utcnow()
        
        # Update student status based on progress
        progress = student["progress_percentage"]
        if progress == 0:
            student["status"] = "pending"
        elif progress == 100:
            student["status"] = "completed"
        else:
            student["status"] = "in_progress"
    
    return item

# Document functions
def create_document(store: dict[str, Any], data: DocumentRequest) -> dict:
    # Verify student exists
    if not store[STUDENTS_COLLECTION].get(data.student_id):
        raise ValueError("Student not found")
    
    document_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": document_id,
        **data.model_dump(),
        "status": "uploaded",
        "review_notes": None,
        "uploaded_at": now,
        "reviewed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[DOCUMENTS_COLLECTION][document_id] = record
    return record

def get_document(store: dict[str, Any], document_id: str) -> Optional[dict]:
    return store[DOCUMENTS_COLLECTION].get(document_id)

def get_documents(store: dict[str, Any], student_id: str = None, document_type: str = None,
                 status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[DOCUMENTS_COLLECTION].values())
    
    # Filter by student_id
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]
    
    # Filter by document_type
    if document_type:
        items = [i for i in items if i.get("document_type") == document_type]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by uploaded_at desc
    items.sort(key=lambda i: i.get("uploaded_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "documents": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def update_document(store: dict[str, Any], document_id: str, data: DocumentUpdate) -> Optional[dict]:
    record = store[DOCUMENTS_COLLECTION].get(document_id)
    if not record:
        return None
    
    old_status = record.get("status")
    
    # Update fields
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    
    # Set reviewed_at when status changes from uploaded
    new_status = record.get("status")
    if old_status == "uploaded" and new_status != "uploaded":
        record["reviewed_at"] = datetime.utcnow()
    
    record["updated_at"] = datetime.utcnow()
    return record

def delete_document(store: dict[str, Any], document_id: str) -> bool:
    if document_id not in store[DOCUMENTS_COLLECTION]:
        return False
    del store[DOCUMENTS_COLLECTION][document_id]
    return True

# Integration functions
def create_integration(store: dict[str, Any], data: IntegrationRequest) -> dict:
    integration_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": integration_id,
        **data.model_dump(exclude={"api_key"}),  # Don't store API key in response
        "status": "active" if data.enabled else "inactive",
        "last_sync_at": None,
        "error_message": None,
        "created_at": now,
        "updated_at": now,
    }
    store[INTEGRATIONS_COLLECTION][integration_id] = record
    return record

def get_integration(store: dict[str, Any], integration_id: str) -> Optional[dict]:
    return store[INTEGRATIONS_COLLECTION].get(integration_id)

def get_integrations(store: dict[str, Any], system_type: str = None, 
                    status: str = None) -> List[dict]:
    items = list(store[INTEGRATIONS_COLLECTION].values())
    
    # Filter by system_type
    if system_type:
        items = [i for i in items if i.get("system_type") == system_type]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    return items

def update_integration(store: dict[str, Any], integration_id: str, 
                      data: IntegrationRequest) -> Optional[dict]:
    record = store[INTEGRATIONS_COLLECTION].get(integration_id)
    if not record:
        return None
    
    # Update fields (exclude api_key from response)
    for field, value in data.model_dump(exclude={"api_key"}).items():
        record[field] = value
    
    # Update status based on enabled flag
    record["status"] = "active" if data.enabled else "inactive"
    record["updated_at"] = datetime.utcnow()
    
    return record

def delete_integration(store: dict[str, Any], integration_id: str) -> bool:
    if integration_id not in store[INTEGRATIONS_COLLECTION]:
        return False
    del store[INTEGRATIONS_COLLECTION][integration_id]
    return True

def sync_integration(store: dict[str, Any], integration_id: str, body: dict = None) -> Optional[dict]:
    integration = store[INTEGRATIONS_COLLECTION].get(integration_id)
    if not integration:
        return None
    
    # Update last sync time
    sync_id = str(uuid.uuid4())
    integration["last_sync_at"] = datetime.utcnow()
    integration["updated_at"] = datetime.utcnow()
    
    return {
        "message": "Sync triggered successfully",
        "sync_id": sync_id
    }

# Dashboard functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    students = list(store[STUDENTS_COLLECTION].values())
    documents = list(store[DOCUMENTS_COLLECTION].values())
    integrations = list(store[INTEGRATIONS_COLLECTION].values())
    
    # Calculate student stats
    total_students = len(students)
    pending_students = sum(1 for s in students if s.get("status") == "pending")
    completed_students = sum(1 for s in students if s.get("status") == "completed")
    
    # Calculate document stats
    pending_documents = sum(1 for d in documents if d.get("status") == "pending_review")
    
    # Calculate integration stats
    active_integrations = sum(1 for i in integrations if i.get("status") == "active")
    
    # Calculate recent registrations (last 7 days)
    seven_days_ago = datetime.utcnow() - timedelta(days=7)
    recent_registrations = sum(1 for s in students 
                             if s.get("created_at") and s["created_at"] >= seven_days_ago)
    
    return {
        "total_students": total_students,
        "pending_students": pending_students,
        "completed_students": completed_students,
        "pending_documents": pending_documents,
        "active_integrations": active_integrations,
        "recent_registrations": recent_registrations
    }

# Helper functions
def _calculate_progress(store: dict[str, Any], student_id: str) -> int:
    checklist_items = [item for item in store[CHECKLIST_ITEMS_COLLECTION].values()
                      if item["student_id"] == student_id]
    
    if not checklist_items:
        return 0
    
    completed_items = sum(1 for item in checklist_items if item.get("status") == "completed")
    return int((completed_items / len(checklist_items)) * 100)

def _create_default_checklist_items(store: dict[str, Any], student_id: str):
    """Create default checklist items for a new student"""
    default_items = [
        {
            "title": "Submit Application",
            "description": "Complete and submit your application for admission",
            "category": "registration",
            "required": True,
            "order_index": 1,
            "due_date": date.today() + timedelta(days=30)
        },
        {
            "title": "Upload Transcripts",
            "description": "Upload official transcripts from previous institutions",
            "category": "documents",
            "required": True,
            "order_index": 2,
            "due_date": date.today() + timedelta(days=30)
        },
        {
            "title": "Submit Photo ID",
            "description": "Upload a clear photo of your government-issued ID",
            "category": "documents",
            "required": True,
            "order_index": 3,
            "due_date": date.today() + timedelta(days=30)
        },
        {
            "title": "Complete Course Registration",
            "description": "Register for your first semester courses",
            "category": "academic",
            "required": True,
            "order_index": 4,
            "due_date": date.today() + timedelta(days=45)
        },
        {
            "title": "Submit Financial Aid Documents",
            "description": "Complete FAFSA and submit required financial documents",
            "category": "financial",
            "required": False,
            "order_index": 5,
            "due_date": date.today() + timedelta(days=60)
        },
        {
            "title": "Apply for Housing",
            "description": "Submit housing application and preferences",
            "category": "housing",
            "required": False,
            "order_index": 6,
            "due_date": date.today() + timedelta(days=60)
        }
    ]
    
    for item_data in default_items:
        item_id = str(uuid.uuid4())
        now = datetime.utcnow()
        
        item = {
            "id": item_id,
            "student_id": student_id,
            **item_data,
            "status": "pending",
            "notes": None,
            "completed_at": None,
            "created_at": now,
            "updated_at": now
        }
        store[CHECKLIST_ITEMS_COLLECTION][item_id] = item

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store[STUDENTS_COLLECTION]:
        return  # Already seeded
    
    # Create sample students
    students_data = [
        {
            "email": "john.smith@email.com",
            "first_name": "John",
            "last_name": "Smith",
            "phone": "+1-555-0101",
            "enrollment_term": "Fall 2024",
            "program": "Computer Science",
            "student_id_number": "CS2024001"
        },
        {
            "email": "sarah.johnson@email.com",
            "first_name": "Sarah",
            "last_name": "Johnson",
            "phone": "+1-555-0102",
            "enrollment_term": "Fall 2024",
            "program": "Business Administration",
            "student_id_number": "BA2024001"
        },
        {
            "email": "mike.chen@email.com",
            "first_name": "Mike",
            "last_name": "Chen",
            "phone": "+1-555-0103",
            "enrollment_term": "Spring 2024",
            "program": "Engineering",
            "student_id_number": "EN2024001"
        },
        {
            "email": "emma.davis@email.com",
            "first_name": "Emma",
            "last_name": "Davis",
            "phone": "+1-555-0104",
            "enrollment_term": "Fall 2024",
            "program": "Psychology",
            "student_id_number": "PS2024001"
        }
    ]
    
    created_students = []
    for student_data in students_data:
        from src.schemas import StudentRequest
        student_req = StudentRequest(**student_data)
        student = create_student(store, student_req)
        created_students.append(student)
    
    # Create sample documents
    if created_students:
        documents_data = [
            {
                "student_id": created_students[0]["id"],
                "document_type": "transcript",
                "file_name": "john_smith_transcript.pdf",
                "file_url": "https://storage.example.com/docs/john_smith_transcript.pdf",
                "file_size": 524288,
                "description": "Official transcript from previous university"
            },
            {
                "student_id": created_students[0]["id"],
                "document_type": "id_document",
                "file_name": "john_smith_id.jpg",
                "file_url": "https://storage.example.com/docs/john_smith_id.jpg",
                "file_size": 204800,
                "description": "Driver's license copy"
            },
            {
                "student_id": created_students[1]["id"],
                "document_type": "transcript",
                "file_name": "sarah_johnson_transcript.pdf",
                "file_url": "https://storage.example.com/docs/sarah_johnson_transcript.pdf",
                "file_size": 445632,
                "description": "High school transcript"
            }
        ]
        
        for doc_data in documents_data:
            from src.schemas import DocumentRequest
            doc_req = DocumentRequest(**doc_data)
            create_document(store, doc_req)
    
    # Create sample integrations
    integrations_data = [
        {
            "name": "PowerSchool SIS",
            "system_type": "sis",
            "endpoint_url": "https://api.powerschool.com/v1",
            "api_key": "ps_api_key_123",
            "configuration": {"sync_interval": 3600, "department": "registrar"},
            "enabled": True
        },
        {
            "name": "Canvas LMS",
            "system_type": "lms",
            "endpoint_url": "https://canvas.university.edu/api/v1",
            "api_key": "canvas_api_key_456",
            "configuration": {"auto_enroll": True, "course_prefix": "FALL2024"},
            "enabled": True
        },
        {
            "name": "University Email System",
            "system_type": "email",
            "endpoint_url": "https://mail.university.edu/api",
            "api_key": "mail_api_key_789",
            "configuration": {"domain": "university.edu", "template_set": "onboarding"},
            "enabled": False
        },
        {
            "name": "Library Management",
            "system_type": "library",
            "endpoint_url": "https://library.university.edu/api/v2",
            "configuration": {"auto_create_accounts": True},
            "enabled": True
        }
    ]
    
    for integration_data in integrations_data:
        from src.schemas import IntegrationRequest
        integration_req = IntegrationRequest(**integration_data)
        create_integration(store, integration_req)