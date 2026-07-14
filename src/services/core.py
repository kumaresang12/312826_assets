import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from decimal import Decimal
from fastapi import UploadFile
from src.schemas import (
    CreateStudentRequest, UpdateStudentRequest,
    CreateHoldRequest, CreatePaymentRequest
)
from src.database import get_store

_STUDENTS_COLLECTION = "students"
_HOLDS_COLLECTION = "holds"
_PAYMENTS_COLLECTION = "payments"
_DOCUMENTS_COLLECTION = "documents"
_AUDIT_LOGS_COLLECTION = "audit_logs"

# Students
def _next_student_number(store: dict[str, Any]) -> str:
    count = len(store[_STUDENTS_COLLECTION])
    return f"STU-{count + 1:06d}"

def create_student(store: dict[str, Any], data: CreateStudentRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "student_number": _next_student_number(store),
        **data.model_dump(),
        "current_phase": "application",
        "status": "pending",
        "admission_decision": None,
        "enrollment_deposit_paid": False,
        "enrollment_deposit_amount": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_STUDENTS_COLLECTION][record_id] = record
    
    # Create audit log
    create_audit_log(store, "student", record_id, "created", "system", {"new": record})
    
    return record

def get_student(store: dict[str, Any], student_id: str) -> Optional[dict]:
    return store[_STUDENTS_COLLECTION].get(student_id)

def get_students(store: dict[str, Any], search: str = None, phase: str = None, status: str = None,
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_STUDENTS_COLLECTION].values())

    # Search by name or email
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in str(i.get("first_name", "")).lower() or
                 search_lower in str(i.get("last_name", "")).lower() or
                 search_lower in str(i.get("email", "")).lower()]

    # Filter by phase
    if phase:
        items = [i for i in items if i.get("current_phase") == phase]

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
        "students": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def update_student(store: dict[str, Any], student_id: str, data: UpdateStudentRequest) -> Optional[dict]:
    record = store[_STUDENTS_COLLECTION].get(student_id)
    if not record:
        return None
    
    old_record = record.copy()
    changes = {}
    
    for field, value in data.model_dump(exclude_unset=True).items():
        if value is not None:
            changes[field] = {"old": record.get(field), "new": value}
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    # Create audit log if there were changes
    if changes:
        create_audit_log(store, "student", student_id, "updated", "system", changes)
    
    return record

def advance_student_phase(store: dict[str, Any], student_id: str, target_phase: str, notes: str = None) -> Optional[dict]:
    record = store[_STUDENTS_COLLECTION].get(student_id)
    if not record:
        return None
    
    # Phase transition validation
    current_phase = record.get("current_phase")
    valid_transitions = {
        "application": ["financial"],
        "financial": ["orientation"],
        "orientation": ["provisioning"],
        "provisioning": ["completed"]
    }
    
    if target_phase not in valid_transitions.get(current_phase, []):
        return None
    
    old_phase = record["current_phase"]
    record["current_phase"] = target_phase
    record["updated_at"] = datetime.utcnow()
    
    # Create audit log
    changes = {
        "current_phase": {"old": old_phase, "new": target_phase},
        "notes": notes
    }
    create_audit_log(store, "student", student_id, "phase_advanced", "system", changes)
    
    return record

# Holds
def create_hold(store: dict[str, Any], data: CreateHoldRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Auto-set priority based on hold type
    priority_map = {
        "financial": 1,
        "academic": 2,
        "administrative": 3
    }
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "active",
        "priority": priority_map.get(data.hold_type, 3),
        "resolution_notes": None,
        "resolved_by": None,
        "resolved_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_HOLDS_COLLECTION][record_id] = record
    
    # Update student status to on_hold
    student = store[_STUDENTS_COLLECTION].get(data.student_id)
    if student:
        student["status"] = "on_hold"
        student["updated_at"] = now
    
    # Create audit log
    create_audit_log(store, "hold", record_id, "created", "system", {"new": record})
    
    return record

def get_hold(store: dict[str, Any], hold_id: str) -> Optional[dict]:
    return store[_HOLDS_COLLECTION].get(hold_id)

def get_holds(store: dict[str, Any], student_id: str = None, hold_type: str = None, status: str = None,
              page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_HOLDS_COLLECTION].values())

    # Filter by student
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]

    # Filter by hold type
    if hold_type:
        items = [i for i in items if i.get("hold_type") == hold_type]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Sort by priority asc, created_at desc
    items.sort(key=lambda i: (i.get("priority", 999), -(i.get("created_at") or datetime.min).timestamp()))

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "holds": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def update_hold_status(store: dict[str, Any], hold_id: str, status: str, resolution_notes: str = None) -> Optional[dict]:
    record = store[_HOLDS_COLLECTION].get(hold_id)
    if not record:
        return None
    
    old_status = record["status"]
    record["status"] = status
    record["updated_at"] = datetime.utcnow()
    
    if resolution_notes:
        record["resolution_notes"] = resolution_notes
    
    if status == "resolved":
        record["resolved_at"] = datetime.utcnow()
        record["resolved_by"] = "system"
        
        # Check if student has any other active holds
        student_id = record["student_id"]
        active_holds = [h for h in store[_HOLDS_COLLECTION].values() 
                       if h.get("student_id") == student_id and h.get("status") == "active" and h["id"] != hold_id]
        
        # If no more active holds, update student status
        if not active_holds:
            student = store[_STUDENTS_COLLECTION].get(student_id)
            if student and student.get("status") == "on_hold":
                student["status"] = "in_progress"
                student["updated_at"] = datetime.utcnow()
    
    # Create audit log
    changes = {
        "status": {"old": old_status, "new": status},
        "resolution_notes": resolution_notes
    }
    create_audit_log(store, "hold", hold_id, "status_updated", "system", changes)
    
    return record

# Payments
def _next_payment_number(store: dict[str, Any]) -> str:
    count = len(store[_PAYMENTS_COLLECTION])
    return f"PAY-{count + 1:06d}"

def create_payment(store: dict[str, Any], data: CreatePaymentRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "payment_number": _next_payment_number(store),
        **data.model_dump(),
        "status": "pending",
        "stripe_payment_id": None,
        "processed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_PAYMENTS_COLLECTION][record_id] = record
    
    # Simulate payment processing
    if data.payment_type == "enrollment_deposit":
        record["status"] = "completed"
        record["processed_at"] = now
        
        # Update student enrollment deposit info
        student = store[_STUDENTS_COLLECTION].get(data.student_id)
        if student:
            student["enrollment_deposit_paid"] = True
            student["enrollment_deposit_amount"] = data.amount
            student["updated_at"] = now
    
    # Create audit log
    create_audit_log(store, "payment", record_id, "created", "system", {"new": record})
    
    return record

def get_payment(store: dict[str, Any], payment_id: str) -> Optional[dict]:
    return store[_PAYMENTS_COLLECTION].get(payment_id)

def get_payments(store: dict[str, Any], student_id: str = None, status: str = None, payment_type: str = None,
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_PAYMENTS_COLLECTION].values())

    # Filter by student
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Filter by payment type
    if payment_type:
        items = [i for i in items if i.get("payment_type") == payment_type]

    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "payments": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

# Documents
def upload_document(store: dict[str, Any], file: UploadFile, student_id: str, document_type: str, description: str = None) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Simulate file upload
    file_size = 1024 * 50  # Simulate 50KB file
    mime_type = file.content_type or "application/octet-stream"
    s3_key = f"documents/{student_id}/{record_id}/{file.filename}"
    
    record = {
        "id": record_id,
        "student_id": student_id,
        "document_type": document_type,
        "filename": file.filename,
        "file_size": file_size,
        "mime_type": mime_type,
        "s3_key": s3_key,
        "status": "pending",
        "description": description,
        "verification_notes": None,
        "verified_by": None,
        "verified_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_DOCUMENTS_COLLECTION][record_id] = record
    
    # Create audit log
    create_audit_log(store, "document", record_id, "uploaded", "system", {"new": record})
    
    return record

def get_document(store: dict[str, Any], document_id: str) -> Optional[dict]:
    return store[_DOCUMENTS_COLLECTION].get(document_id)

def get_documents(store: dict[str, Any], student_id: str = None, document_type: str = None, status: str = None,
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_DOCUMENTS_COLLECTION].values())

    # Filter by student
    if student_id:
        items = [i for i in items if i.get("student_id") == student_id]

    # Filter by document type
    if document_type:
        items = [i for i in items if i.get("document_type") == document_type]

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
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def update_document_status(store: dict[str, Any], document_id: str, status: str, verification_notes: str = None) -> Optional[dict]:
    record = store[_DOCUMENTS_COLLECTION].get(document_id)
    if not record:
        return None
    
    old_status = record["status"]
    record["status"] = status
    record["updated_at"] = datetime.utcnow()
    
    if verification_notes:
        record["verification_notes"] = verification_notes
    
    if status == "verified":
        record["verified_at"] = datetime.utcnow()
        record["verified_by"] = "system"
    
    # Create audit log
    changes = {
        "status": {"old": old_status, "new": status},
        "verification_notes": verification_notes
    }
    create_audit_log(store, "document", document_id, "status_updated", "system", changes)
    
    return record

# Audit Logs
def create_audit_log(store: dict[str, Any], entity_type: str, entity_id: str, action: str, user_id: str, changes: dict = None) -> dict:
    record_id = str(uuid.uuid4())
    record = {
        "id": record_id,
        "entity_type": entity_type,
        "entity_id": entity_id,
        "action": action,
        "user_id": user_id,
        "changes": changes,
        "timestamp": datetime.utcnow(),
    }
    store[_AUDIT_LOGS_COLLECTION][record_id] = record
    return record

def get_audit_logs(store: dict[str, Any], student_id: str = None, action: str = None, entity_type: str = None,
                   start_date: date = None, end_date: date = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_AUDIT_LOGS_COLLECTION].values())

    # Filter by student (find logs for student or related entities)
    if student_id:
        items = [i for i in items if 
                 i.get("entity_id") == student_id or
                 (i.get("entity_type") in ["hold", "payment", "document"] and 
                  _get_entity_student_id(store, i.get("entity_type"), i.get("entity_id")) == student_id)]

    # Filter by action
    if action:
        items = [i for i in items if i.get("action") == action]

    # Filter by entity type
    if entity_type:
        items = [i for i in items if i.get("entity_type") == entity_type]

    # Filter by date range
    if start_date or end_date:
        items = [i for i in items if _date_in_range(i.get("timestamp"), start_date, end_date)]

    # Sort by timestamp desc
    items.sort(key=lambda i: i.get("timestamp") or datetime.min, reverse=True)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "audit_logs": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def _get_entity_student_id(store: dict[str, Any], entity_type: str, entity_id: str) -> Optional[str]:
    """Helper to get student_id from related entities"""
    collection_map = {
        "hold": _HOLDS_COLLECTION,
        "payment": _PAYMENTS_COLLECTION,
        "document": _DOCUMENTS_COLLECTION
    }
    
    collection = collection_map.get(entity_type)
    if not collection:
        return None
    
    entity = store[collection].get(entity_id)
    return entity.get("student_id") if entity else None

def _date_in_range(timestamp: datetime, start_date: date = None, end_date: date = None) -> bool:
    """Helper to check if timestamp falls within date range"""
    if not timestamp:
        return False
    
    log_date = timestamp.date()
    
    if start_date and log_date < start_date:
        return False
    
    if end_date and log_date > end_date:
        return False
    
    return True

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store[_STUDENTS_COLLECTION]:
        return  # Already seeded
    
    # Create sample students
    today = datetime.utcnow()
    
    students_data = [
        {
            "first_name": "Emily",
            "last_name": "Johnson",
            "email": "emily.johnson@email.com",
            "phone": "+1-555-0101",
            "date_of_birth": date(2000, 3, 15)
        },
        {
            "first_name": "Michael",
            "last_name": "Chen",
            "email": "michael.chen@email.com",
            "phone": "+1-555-0102",
            "date_of_birth": date(1999, 8, 22)
        },
        {
            "first_name": "Sarah",
            "last_name": "Williams",
            "email": "sarah.williams@email.com",
            "phone": "+1-555-0103",
            "date_of_birth": date(2001, 1, 8)
        },
        {
            "first_name": "David",
            "last_name": "Martinez",
            "email": "david.martinez@email.com",
            "phone": "+1-555-0104",
            "date_of_birth": date(2000, 11, 30)
        }
    ]
    
    created_students = []
    for student_data in students_data:
        student = create_student(store, CreateStudentRequest(**student_data))
        created_students.append(student)
    
    # Update some students to different phases
    update_student(store, created_students[1]["id"], UpdateStudentRequest(admission_decision="accepted"))
    advance_student_phase(store, created_students[1]["id"], "financial", "Accepted for enrollment")
    
    # Create sample holds
    create_hold(store, CreateHoldRequest(
        student_id=created_students[2]["id"],
        hold_type="financial",
        reason="Outstanding tuition payment required"
    ))
    
    # Create sample payments
    create_payment(store, CreatePaymentRequest(
        student_id=created_students[0]["id"],
        amount=Decimal("500.00"),
        payment_type="enrollment_deposit",
        payment_method="credit_card"
    ))
    
    create_payment(store, CreatePaymentRequest(
        student_id=created_students[1]["id"],
        amount=Decimal("2500.00"),
        payment_type="tuition",
        payment_method="bank_transfer"
    ))