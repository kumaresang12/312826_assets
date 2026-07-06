import uuid
import hashlib
from datetime import datetime, date, timedelta
from typing import Any, Optional
from decimal import Decimal
from fastapi import HTTPException, UploadFile
from src.schemas import (
    CreateUserRequest, UpdateUserRequest,
    UpdateDocumentRequest,
    CreateCourseRequest, UpdateCourseRequest,
    CreateEnrollmentRequest, UpdateEnrollmentRequest,
    CreatePaymentRequest, UpdatePaymentRequest
)
from src.database import get_store

# User functions
_USERS_COLLECTION = "users"

def create_user(store: dict[str, Any], data: CreateUserRequest) -> dict:
    # Check if email already exists
    existing_users = list(store[_USERS_COLLECTION].values())
    if any(user.get("email") == data.email for user in existing_users):
        raise HTTPException(status_code=400, detail="Email already exists")
    
    # Validate guardian_id if provided
    if data.guardian_id:
        guardian = store[_USERS_COLLECTION].get(data.guardian_id)
        if not guardian:
            raise HTTPException(status_code=404, detail="Guardian not found")
        if guardian.get("role") != "guardian":
            raise HTTPException(status_code=400, detail="Referenced user is not a guardian")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Hash password
    password_hash = hashlib.sha256(data.password.encode()).hexdigest()
    
    record = {
        "id": record_id,
        "email": data.email,
        "password_hash": password_hash,
        "first_name": data.first_name,
        "last_name": data.last_name,
        "phone": data.phone,
        "role": data.role,
        "status": data.status,
        "date_of_birth": data.date_of_birth.isoformat() if data.date_of_birth else None,
        "address": data.address,
        "emergency_contact": data.emergency_contact,
        "guardian_id": data.guardian_id,
        "created_at": now,
        "updated_at": now,
    }
    store[_USERS_COLLECTION][record_id] = record
    
    # Remove password_hash from response
    response_record = {k: v for k, v in record.items() if k != "password_hash"}
    if response_record["date_of_birth"]:
        response_record["date_of_birth"] = datetime.fromisoformat(response_record["date_of_birth"]).date()
    
    return response_record

def get_users(store: dict[str, Any], role: str = None, status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_USERS_COLLECTION].values())
    
    # Filter by role
    if role:
        items = [i for i in items if i.get("role") == role]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    # Remove password_hash and format dates
    clean_items = []
    for item in paginated:
        clean_item = {k: v for k, v in item.items() if k != "password_hash"}
        if clean_item.get("date_of_birth"):
            clean_item["date_of_birth"] = datetime.fromisoformat(clean_item["date_of_birth"]).date()
        clean_items.append(clean_item)
    
    return {
        "users": clean_items,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    user = store[_USERS_COLLECTION].get(user_id)
    if not user:
        return None
    
    # Remove password_hash and format date
    clean_user = {k: v for k, v in user.items() if k != "password_hash"}
    if clean_user.get("date_of_birth"):
        clean_user["date_of_birth"] = datetime.fromisoformat(clean_user["date_of_birth"]).date()
    
    return clean_user

def update_user(store: dict[str, Any], user_id: str, data: UpdateUserRequest) -> Optional[dict]:
    user = store[_USERS_COLLECTION].get(user_id)
    if not user:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        if field == "date_of_birth" and value:
            user[field] = value.isoformat()
        else:
            user[field] = value
    
    user["updated_at"] = datetime.utcnow()
    
    # Remove password_hash and format date for response
    clean_user = {k: v for k, v in user.items() if k != "password_hash"}
    if clean_user.get("date_of_birth"):
        clean_user["date_of_birth"] = datetime.fromisoformat(clean_user["date_of_birth"]).date()
    
    return clean_user

def delete_user(store: dict[str, Any], user_id: str) -> bool:
    if user_id not in store[_USERS_COLLECTION]:
        return False
    del store[_USERS_COLLECTION][user_id]
    return True

# Document functions
_DOCUMENTS_COLLECTION = "documents"

def create_document(store: dict[str, Any], user_id: str, document_type: str, expiry_date: Optional[str], file: UploadFile) -> dict:
    # Validate user exists
    if user_id not in store[_USERS_COLLECTION]:
        raise HTTPException(status_code=404, detail="User not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Simulate file upload - generate file URL
    file_url = f"/documents/{record_id}/{file.filename}"
    
    record = {
        "id": record_id,
        "user_id": user_id,
        "document_type": document_type,
        "file_name": file.filename,
        "file_size": file.size or 0,
        "file_url": file_url,
        "status": "pending",
        "verification_notes": None,
        "expiry_date": expiry_date if expiry_date else None,
        "verified_by": None,
        "verified_at": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_DOCUMENTS_COLLECTION][record_id] = record
    
    # Format dates for response
    response_record = record.copy()
    if response_record.get("expiry_date"):
        response_record["expiry_date"] = datetime.fromisoformat(response_record["expiry_date"]).date()
    
    return response_record

def get_documents(store: dict[str, Any], user_id: str = None, status: str = None, document_type: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_DOCUMENTS_COLLECTION].values())
    
    # Filter by user_id
    if user_id:
        items = [i for i in items if i.get("user_id") == user_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by document_type
    if document_type:
        items = [i for i in items if i.get("document_type") == document_type]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    # Format dates
    clean_items = []
    for item in paginated:
        clean_item = item.copy()
        if clean_item.get("expiry_date"):
            clean_item["expiry_date"] = datetime.fromisoformat(clean_item["expiry_date"]).date()
        clean_items.append(clean_item)
    
    return {
        "documents": clean_items,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_document(store: dict[str, Any], document_id: str) -> Optional[dict]:
    document = store[_DOCUMENTS_COLLECTION].get(document_id)
    if not document:
        return None
    
    clean_document = document.copy()
    if clean_document.get("expiry_date"):
        clean_document["expiry_date"] = datetime.fromisoformat(clean_document["expiry_date"]).date()
    
    return clean_document

def update_document(store: dict[str, Any], document_id: str, data: UpdateDocumentRequest) -> Optional[dict]:
    document = store[_DOCUMENTS_COLLECTION].get(document_id)
    if not document:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        if field == "expiry_date" and value:
            document[field] = value.isoformat()
        else:
            document[field] = value
    
    # Auto-set verified_at when status changes to verified
    if data.status == "verified":
        document["verified_at"] = datetime.utcnow()
    
    document["updated_at"] = datetime.utcnow()
    
    # Format dates for response
    clean_document = document.copy()
    if clean_document.get("expiry_date"):
        clean_document["expiry_date"] = datetime.fromisoformat(clean_document["expiry_date"]).date()
    
    return clean_document

def delete_document(store: dict[str, Any], document_id: str) -> bool:
    if document_id not in store[_DOCUMENTS_COLLECTION]:
        return False
    del store[_DOCUMENTS_COLLECTION][document_id]
    return True

# Course functions
_COURSES_COLLECTION = "courses"

def create_course(store: dict[str, Any], data: CreateCourseRequest) -> dict:
    # Check if code already exists
    existing_courses = list(store[_COURSES_COLLECTION].values())
    if any(course.get("code") == data.code for course in existing_courses):
        raise HTTPException(status_code=400, detail="Course code already exists")
    
    # Validate prerequisite courses exist
    if data.prerequisites:
        for prereq_id in data.prerequisites:
            if prereq_id not in store[_COURSES_COLLECTION]:
                raise HTTPException(status_code=422, detail=f"Prerequisite course {prereq_id} not found")
    
    # Validate date range
    if data.end_date <= data.start_date:
        raise HTTPException(status_code=400, detail="End date must be after start date")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "code": data.code,
        "name": data.name,
        "description": data.description,
        "category": data.category,
        "level": data.level,
        "credits": data.credits,
        "fee": float(data.fee),
        "max_capacity": data.max_capacity,
        "current_enrollment": 0,
        "start_date": data.start_date.isoformat(),
        "end_date": data.end_date.isoformat(),
        "prerequisites": data.prerequisites,
        "instructor": data.instructor,
        "schedule": data.schedule,
        "is_active": data.is_active,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_COURSES_COLLECTION][record_id] = record
    
    # Format dates for response
    response_record = record.copy()
    response_record["start_date"] = datetime.fromisoformat(response_record["start_date"]).date()
    response_record["end_date"] = datetime.fromisoformat(response_record["end_date"]).date()
    response_record["fee"] = Decimal(str(response_record["fee"]))
    
    return response_record

def get_courses(store: dict[str, Any], category: str = None, level: str = None, available_only: bool = False, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_COURSES_COLLECTION].values())
    
    # Filter by category
    if category:
        items = [i for i in items if i.get("category") == category]
    
    # Filter by level
    if level:
        items = [i for i in items if i.get("level") == level]
    
    # Filter by availability
    if available_only:
        items = [i for i in items if i.get("current_enrollment", 0) < i.get("max_capacity", 0) and i.get("is_active", True)]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    # Format dates and decimals
    clean_items = []
    for item in paginated:
        clean_item = item.copy()
        clean_item["start_date"] = datetime.fromisoformat(clean_item["start_date"]).date()
        clean_item["end_date"] = datetime.fromisoformat(clean_item["end_date"]).date()
        clean_item["fee"] = Decimal(str(clean_item["fee"]))
        clean_items.append(clean_item)
    
    return {
        "courses": clean_items,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_course(store: dict[str, Any], course_id: str) -> Optional[dict]:
    course = store[_COURSES_COLLECTION].get(course_id)
    if not course:
        return None
    
    clean_course = course.copy()
    clean_course["start_date"] = datetime.fromisoformat(clean_course["start_date"]).date()
    clean_course["end_date"] = datetime.fromisoformat(clean_course["end_date"]).date()
    clean_course["fee"] = Decimal(str(clean_course["fee"]))
    
    return clean_course

def update_course(store: dict[str, Any], course_id: str, data: UpdateCourseRequest) -> Optional[dict]:
    course = store[_COURSES_COLLECTION].get(course_id)
    if not course:
        return None
    
    # Validate prerequisites if provided
    if hasattr(data, 'prerequisites') and data.prerequisites is not None:
        for prereq_id in data.prerequisites:
            if prereq_id not in store[_COURSES_COLLECTION]:
                raise HTTPException(status_code=422, detail=f"Prerequisite course {prereq_id} not found")
    
    for field, value in data.model_dump(exclude_unset=True).items():
        if field in ["start_date", "end_date"] and value:
            course[field] = value.isoformat()
        elif field == "fee" and value is not None:
            course[field] = float(value)
        else:
            course[field] = value
    
    # Validate date range if dates were updated
    if "start_date" in course and "end_date" in course:
        start_date = datetime.fromisoformat(course["start_date"]).date()
        end_date = datetime.fromisoformat(course["end_date"]).date()
        if end_date <= start_date:
            raise HTTPException(status_code=400, detail="End date must be after start date")
    
    course["updated_at"] = datetime.utcnow()
    
    # Format dates and decimals for response
    clean_course = course.copy()
    clean_course["start_date"] = datetime.fromisoformat(clean_course["start_date"]).date()
    clean_course["end_date"] = datetime.fromisoformat(clean_course["end_date"]).date()
    clean_course["fee"] = Decimal(str(clean_course["fee"]))
    
    return clean_course

def delete_course(store: dict[str, Any], course_id: str) -> bool:
    if course_id not in store[_COURSES_COLLECTION]:
        return False
    
    # Check if course has active enrollments
    enrollments = list(store.get("enrollments", {}).values())
    active_enrollments = [e for e in enrollments if e.get("course_id") == course_id and e.get("status") in ["approved", "enrolled"]]
    if active_enrollments:
        raise HTTPException(status_code=400, detail="Cannot delete course with active enrollments")
    
    # Set is_active to false instead of deleting
    store[_COURSES_COLLECTION][course_id]["is_active"] = False
    store[_COURSES_COLLECTION][course_id]["updated_at"] = datetime.utcnow()
    return True

# Enrollment functions
_ENROLLMENTS_COLLECTION = "enrollments"

def _next_enrollment_number(store: dict[str, Any]) -> str:
    today = date.today()
    count = len(store[_ENROLLMENTS_COLLECTION])
    return f"ENR-{today.strftime('%Y%m%d')}-{count + 1:03d}"

def create_enrollment(store: dict[str, Any], data: CreateEnrollmentRequest) -> dict:
    # Validate user exists
    if data.user_id not in store[_USERS_COLLECTION]:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Validate course exists
    course = store[_COURSES_COLLECTION].get(data.course_id)
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")
    
    # Check course capacity
    if course.get("current_enrollment", 0) >= course.get("max_capacity", 0):
        raise HTTPException(status_code=400, detail="Course is at full capacity")
    
    # Check for existing enrollment
    existing_enrollments = list(store[_ENROLLMENTS_COLLECTION].values())
    existing = any(e.get("user_id") == data.user_id and e.get("course_id") == data.course_id 
                  and e.get("status") in ["pending", "approved", "enrolled"] for e in existing_enrollments)
    if existing:
        raise HTTPException(status_code=400, detail="User already enrolled in this course")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    enrollment_number = _next_enrollment_number(store)
    
    record = {
        "id": record_id,
        "user_id": data.user_id,
        "course_id": data.course_id,
        "enrollment_number": enrollment_number,
        "status": "pending",
        "enrollment_date": date.today().isoformat(),
        "completion_date": None,
        "grade": None,
        "notes": data.notes,
        "approved_by": None,
        "approved_at": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_ENROLLMENTS_COLLECTION][record_id] = record
    
    # Format dates for response
    response_record = record.copy()
    response_record["enrollment_date"] = datetime.fromisoformat(response_record["enrollment_date"]).date()
    
    return response_record

def get_enrollments(store: dict[str, Any], user_id: str = None, course_id: str = None, status: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_ENROLLMENTS_COLLECTION].values())
    
    # Filter by user_id
    if user_id:
        items = [i for i in items if i.get("user_id") == user_id]
    
    # Filter by course_id
    if course_id:
        items = [i for i in items if i.get("course_id") == course_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    # Format dates
    clean_items = []
    for item in paginated:
        clean_item = item.copy()
        clean_item["enrollment_date"] = datetime.fromisoformat(clean_item["enrollment_date"]).date()
        if clean_item.get("completion_date"):
            clean_item["completion_date"] = datetime.fromisoformat(clean_item["completion_date"]).date()
        clean_items.append(clean_item)
    
    return {
        "enrollments": clean_items,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_enrollment(store: dict[str, Any], enrollment_id: str) -> Optional[dict]:
    enrollment = store[_ENROLLMENTS_COLLECTION].get(enrollment_id)
    if not enrollment:
        return None
    
    clean_enrollment = enrollment.copy()
    clean_enrollment["enrollment_date"] = datetime.fromisoformat(clean_enrollment["enrollment_date"]).date()
    if clean_enrollment.get("completion_date"):
        clean_enrollment["completion_date"] = datetime.fromisoformat(clean_enrollment["completion_date"]).date()
    
    return clean_enrollment

def update_enrollment(store: dict[str, Any], enrollment_id: str, data: UpdateEnrollmentRequest) -> Optional[dict]:
    enrollment = store[_ENROLLMENTS_COLLECTION].get(enrollment_id)
    if not enrollment:
        return None
    
    old_status = enrollment.get("status")
    
    for field, value in data.model_dump(exclude_unset=True).items():
        if field == "completion_date" and value:
            enrollment[field] = value.isoformat()
        else:
            enrollment[field] = value
    
    # Auto-set approved_at when status changes to approved
    if data.status == "approved" and old_status != "approved":
        enrollment["approved_at"] = datetime.utcnow()
        # Update course current_enrollment
        course = store[_COURSES_COLLECTION].get(enrollment["course_id"])
        if course:
            course["current_enrollment"] = course.get("current_enrollment", 0) + 1
    
    # Decrease current_enrollment if status changes from enrolled to rejected/completed
    if old_status in ["approved", "enrolled"] and data.status in ["rejected", "completed"]:
        course = store[_COURSES_COLLECTION].get(enrollment["course_id"])
        if course and course.get("current_enrollment", 0) > 0:
            course["current_enrollment"] = course.get("current_enrollment", 0) - 1
    
    enrollment["updated_at"] = datetime.utcnow()
    
    # Format dates for response
    clean_enrollment = enrollment.copy()
    clean_enrollment["enrollment_date"] = datetime.fromisoformat(clean_enrollment["enrollment_date"]).date()
    if clean_enrollment.get("completion_date"):
        clean_enrollment["completion_date"] = datetime.fromisoformat(clean_enrollment["completion_date"]).date()
    
    return clean_enrollment

def delete_enrollment(store: dict[str, Any], enrollment_id: str) -> bool:
    enrollment = store[_ENROLLMENTS_COLLECTION].get(enrollment_id)
    if not enrollment:
        return False
    
    # Decrease course current_enrollment if enrollment was active
    if enrollment.get("status") in ["approved", "enrolled"]:
        course = store[_COURSES_COLLECTION].get(enrollment["course_id"])
        if course and course.get("current_enrollment", 0) > 0:
            course["current_enrollment"] = course.get("current_enrollment", 0) - 1
    
    del store[_ENROLLMENTS_COLLECTION][enrollment_id]
    return True

# Payment functions
_PAYMENTS_COLLECTION = "payments"

def _next_payment_number(store: dict[str, Any]) -> str:
    today = date.today()
    count = len(store[_PAYMENTS_COLLECTION])
    return f"PAY-{today.strftime('%Y%m%d')}-{count + 1:03d}"

def create_payment(store: dict[str, Any], data: CreatePaymentRequest) -> dict:
    # Validate user exists
    if data.user_id not in store[_USERS_COLLECTION]:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Validate enrollment if provided
    if data.enrollment_id and data.enrollment_id not in store[_ENROLLMENTS_COLLECTION]:
        raise HTTPException(status_code=404, detail="Enrollment not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    payment_number = _next_payment_number(store)
    
    record = {
        "id": record_id,
        "user_id": data.user_id,
        "enrollment_id": data.enrollment_id,
        "payment_number": payment_number,
        "payment_type": data.payment_type,
        "amount": float(data.amount),
        "currency": data.currency,
        "status": "pending",
        "payment_method": data.payment_method,
        "stripe_payment_intent_id": None,
        "transaction_fee": None,
        "due_date": data.due_date.isoformat(),
        "paid_at": None,
        "failure_reason": None,
        "refund_amount": None,
        "refunded_at": None,
        "created_at": now,
        "updated_at": now,
    }
    
    store[_PAYMENTS_COLLECTION][record_id] = record
    
    # Format dates and decimals for response
    response_record = record.copy()
    response_record["amount"] = Decimal(str(response_record["amount"]))
    response_record["due_date"] = datetime.fromisoformat(response_record["due_date"]).date()
    
    return response_record

def get_payments(store: dict[str, Any], user_id: str = None, status: str = None, payment_type: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_PAYMENTS_COLLECTION].values())
    
    # Filter by user_id
    if user_id:
        items = [i for i in items if i.get("user_id") == user_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by payment_type
    if payment_type:
        items = [i for i in items if i.get("payment_type") == payment_type]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    # Format dates and decimals
    clean_items = []
    for item in paginated:
        clean_item = item.copy()
        clean_item["amount"] = Decimal(str(clean_item["amount"]))
        clean_item["due_date"] = datetime.fromisoformat(clean_item["due_date"]).date()
        if clean_item.get("transaction_fee") is not None:
            clean_item["transaction_fee"] = Decimal(str(clean_item["transaction_fee"]))
        if clean_item.get("refund_amount") is not None:
            clean_item["refund_amount"] = Decimal(str(clean_item["refund_amount"]))
        clean_items.append(clean_item)
    
    return {
        "payments": clean_items,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def get_payment(store: dict[str, Any], payment_id: str) -> Optional[dict]:
    payment = store[_PAYMENTS_COLLECTION].get(payment_id)
    if not payment:
        return None
    
    clean_payment = payment.copy()
    clean_payment["amount"] = Decimal(str(clean_payment["amount"]))
    clean_payment["due_date"] = datetime.fromisoformat(clean_payment["due_date"]).date()
    if clean_payment.get("transaction_fee") is not None:
        clean_payment["transaction_fee"] = Decimal(str(clean_payment["transaction_fee"]))
    if clean_payment.get("refund_amount") is not None:
        clean_payment["refund_amount"] = Decimal(str(clean_payment["refund_amount"]))
    
    return clean_payment

def update_payment(store: dict[str, Any], payment_id: str, data: UpdatePaymentRequest) -> Optional[dict]:
    payment = store[_PAYMENTS_COLLECTION].get(payment_id)
    if not payment:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        if field in ["transaction_fee", "refund_amount"] and value is not None:
            payment[field] = float(value)
        else:
            payment[field] = value
    
    # Auto-set paid_at when status changes to completed
    if data.status == "completed":
        payment["paid_at"] = datetime.utcnow()
    
    # Auto-set refunded_at when status changes to refunded
    if data.status == "refunded":
        payment["refunded_at"] = datetime.utcnow()
    
    payment["updated_at"] = datetime.utcnow()
    
    # Format dates and decimals for response
    clean_payment = payment.copy()
    clean_payment["amount"] = Decimal(str(clean_payment["amount"]))
    clean_payment["due_date"] = datetime.fromisoformat(clean_payment["due_date"]).date()
    if clean_payment.get("transaction_fee") is not None:
        clean_payment["transaction_fee"] = Decimal(str(clean_payment["transaction_fee"]))
    if clean_payment.get("refund_amount") is not None:
        clean_payment["refund_amount"] = Decimal(str(clean_payment["refund_amount"]))
    
    return clean_payment

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed users
    if not store[_USERS_COLLECTION]:
        # Create admin user
        admin_data = CreateUserRequest(
            email="admin@university.edu",
            password="admin123",
            first_name="System",
            last_name="Administrator",
            phone="+1-555-0001",
            role="admin"
        )
        create_user(store, admin_data)
        
        # Create guardian user
        guardian_data = CreateUserRequest(
            email="jane.smith@email.com",
            password="guardian123",
            first_name="Jane",
            last_name="Smith",
            phone="+1-555-0002",
            role="guardian",
            address="123 Main Street, Anytown, ST 12345"
        )
        guardian_user = create_user(store, guardian_data)
        
        # Create student users
        student1_data = CreateUserRequest(
            email="john.doe@email.com",
            password="student123",
            first_name="John",
            last_name="Doe",
            phone="+1-555-0003",
            role="student",
            date_of_birth=date(2005, 8, 15),
            guardian_id=guardian_user["id"],
            address="123 Main Street, Anytown, ST 12345",
            emergency_contact="Jane Smith - +1-555-0002"
        )
        create_user(store, student1_data)
        
        student2_data = CreateUserRequest(
            email="sarah.wilson@email.com",
            password="student123",
            first_name="Sarah",
            last_name="Wilson",
            phone="+1-555-0004",
            role="student",
            date_of_birth=date(2006, 3, 22),
            address="456 Oak Avenue, Somewhere, ST 54321",
            emergency_contact="Michael Wilson - +1-555-0005"
        )
        create_user(store, student2_data)
    
    # Seed courses
    if not store[_COURSES_COLLECTION]:
        courses_data = [
            CreateCourseRequest(
                code="MATH101",
                name="Introduction to Algebra",
                description="Basic algebraic concepts and problem-solving techniques",
                category="mathematics",
                level="beginner",
                credits=3,
                fee=Decimal("299.99"),
                max_capacity=25,
                start_date=date.today() + timedelta(days=30),
                end_date=date.today() + timedelta(days=120),
                instructor="Dr. Emily Johnson",
                schedule="Mon/Wed/Fri 9:00-10:00 AM"
            ),
            CreateCourseRequest(
                code="SCI201",
                name="General Chemistry",
                description="Introduction to chemical principles and laboratory techniques",
                category="science",
                level="intermediate",
                credits=4,
                fee=Decimal("399.99"),
                max_capacity=20,
                start_date=date.today() + timedelta(days=45),
                end_date=date.today() + timedelta(days=135),
                instructor="Prof. Michael Chen",
                schedule="Tue/Thu 2:00-4:00 PM"
            ),
            CreateCourseRequest(
                code="ENG101",
                name="English Composition",
                description="Academic writing and communication skills",
                category="language",
                level="beginner",
                credits=3,
                fee=Decimal("249.99"),
                max_capacity=30,
                start_date=date.today() + timedelta(days=15),
                end_date=date.today() + timedelta(days=105),
                instructor="Dr. Patricia Davis",
                schedule="Mon/Wed 11:00 AM-12:30 PM"
            )
        ]
        
        for course_data in courses_data:
            create_course(store, course_data)
    
    # Seed documents (after users exist)
    if not store[_DOCUMENTS_COLLECTION] and store[_USERS_COLLECTION]:
        users = list(store[_USERS_COLLECTION].values())
        student_users = [u for u in users if u.get("role") == "student"]
        
        if student_users:
            from fastapi import UploadFile
            import io
            
            # Create mock file upload
            mock_file = UploadFile(
                filename="transcript.pdf",
                file=io.BytesIO(b"mock file content"),
                size=1024
            )
            
            create_document(
                store,
                student_users[0]["id"],
                "transcript",
                (date.today() + timedelta(days=365)).isoformat(),
                mock_file
            )
    
    # Seed enrollments (after users and courses exist)
    if not store[_ENROLLMENTS_COLLECTION] and store[_USERS_COLLECTION] and store[_COURSES_COLLECTION]:
        users = list(store[_USERS_COLLECTION].values())
        courses = list(store[_COURSES_COLLECTION].values())
        student_users = [u for u in users if u.get("role") == "student"]
        
        if student_users and courses:
            enrollment_data = CreateEnrollmentRequest(
                user_id=student_users[0]["id"],
                course_id=courses[0]["id"],
                notes="Excited to start learning algebra!"
            )
            create_enrollment(store, enrollment_data)
    
    # Seed payments (after users exist)
    if not store[_PAYMENTS_COLLECTION] and store[_USERS_COLLECTION]:
        users = list(store[_USERS_COLLECTION].values())
        student_users = [u for u in users if u.get("role") == "student"]
        
        if student_users:
            payment_data = CreatePaymentRequest(
                user_id=student_users[0]["id"],
                payment_type="application_fee",
                amount=Decimal("50.00"),
                payment_method="credit_card",
                due_date=date.today() + timedelta(days=7)
            )
            create_payment(store, payment_data)