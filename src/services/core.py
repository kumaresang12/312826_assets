import uuid
import hashlib
from datetime import datetime, timedelta
from typing import Any, Optional
from fastapi import UploadFile
from src.schemas import (
    UserRegistrationRequest, UserUpdateRequest, LoginResponse, UserResponse,
    ApplicationCreateRequest, ApplicationUpdateRequest, ApplicationListResponse
)
from src.database import get_store

_USERS_COLLECTION = "users"
_APPLICATIONS_COLLECTION = "applications"
_DOCUMENTS_COLLECTION = "documents"

# User functions
def create_user(store: dict[str, Any], data: UserRegistrationRequest) -> dict:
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
        "date_of_birth": data.date_of_birth,
        "address": None,
        "role": "applicant",
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    store[_USERS_COLLECTION][record_id] = record
    return record

def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    return store[_USERS_COLLECTION].get(user_id)

def update_user(store: dict[str, Any], user_id: str, data: UserUpdateRequest) -> Optional[dict]:
    record = store[_USERS_COLLECTION].get(user_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def authenticate_user(store: dict[str, Any], email: str, password: str) -> Optional[dict]:
    password_hash = hashlib.sha256(password.encode()).hexdigest()
    
    for user in store[_USERS_COLLECTION].values():
        if user["email"] == email and user["password_hash"] == password_hash:
            # Generate mock JWT token
            token = f"mock_jwt_token_{user['id']}"
            return {
                "access_token": token,
                "token_type": "Bearer",
                "expires_in": 3600,
                "user": user
            }
    return None

# Application functions
def _next_application_number(store: dict[str, Any]) -> str:
    count = len(store[_APPLICATIONS_COLLECTION])
    return f"APP-{count + 1:04d}"

def create_application(store: dict[str, Any], user_id: str, data: ApplicationCreateRequest) -> dict:
    # Verify user exists
    if user_id not in store[_USERS_COLLECTION]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "application_number": _next_application_number(store),
        "user_id": user_id,
        "loan_type": data.loan_type,
        "amount": data.amount,
        "purpose": data.purpose,
        "tenure_months": data.tenure_months,
        "monthly_income": data.monthly_income,
        "employment_type": data.employment_type,
        "company_name": data.company_name,
        "status": "draft",
        "submitted_at": None,
        "reviewed_at": None,
        "reviewed_by": None,
        "rejection_reason": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_APPLICATIONS_COLLECTION][record_id] = record
    return record

def get_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    return store[_APPLICATIONS_COLLECTION].get(application_id)

def get_applications(store: dict[str, Any], status: str = None, loan_type: str = None, 
                    search: str = None, sort_by: str = "created_at", order: str = "desc",
                    page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_APPLICATIONS_COLLECTION].values())
    
    # Filters
    if status:
        items = [i for i in items if i.get("status") == status]
    if loan_type:
        items = [i for i in items if i.get("loan_type") == loan_type]
    if search:
        search_lower = search.lower()
        items = [i for i in items if (
            search_lower in str(i.get("application_number", "")).lower() or
            search_lower in str(i.get("purpose", "")).lower()
        )]
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size
    }

def update_application(store: dict[str, Any], application_id: str, data: ApplicationUpdateRequest) -> Optional[dict]:
    record = store[_APPLICATIONS_COLLECTION].get(application_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def delete_application(store: dict[str, Any], application_id: str) -> bool:
    if application_id not in store[_APPLICATIONS_COLLECTION]:
        return False
    
    # Delete associated documents
    docs_to_delete = [doc_id for doc_id, doc in store[_DOCUMENTS_COLLECTION].items() 
                     if doc["application_id"] == application_id]
    for doc_id in docs_to_delete:
        del store[_DOCUMENTS_COLLECTION][doc_id]
    
    # Delete application
    del store[_APPLICATIONS_COLLECTION][application_id]
    return True

def submit_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    record = store[_APPLICATIONS_COLLECTION].get(application_id)
    if not record:
        return None
    
    if record["status"] != "draft":
        return {"error": "Application can only be submitted from draft status"}
    
    record["status"] = "submitted"
    record["submitted_at"] = datetime.utcnow()
    record["updated_at"] = datetime.utcnow()
    return record

# Document functions
def get_documents(store: dict[str, Any], application_id: str = None, document_type: str = None, 
                 status: str = None) -> dict:
    items = list(store[_DOCUMENTS_COLLECTION].values())
    
    # Filters
    if application_id:
        items = [i for i in items if i.get("application_id") == application_id]
    if document_type:
        items = [i for i in items if i.get("document_type") == document_type]
    if status:
        items = [i for i in items if i.get("status") == status]
    
    return {"items": items}

def upload_document(store: dict[str, Any], file: UploadFile, application_id: str, 
                   document_type: str, description: str = None) -> dict:
    # Verify application exists
    if application_id not in store[_APPLICATIONS_COLLECTION]:
        return None
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Generate unique filename
    filename = f"{record_id}_{file.filename}"
    
    record = {
        "id": record_id,
        "application_id": application_id,
        "document_type": document_type,
        "filename": filename,
        "original_filename": file.filename,
        "file_size": file.size or 0,
        "mime_type": file.content_type or "application/octet-stream",
        "description": description,
        "status": "uploaded",
        "verification_notes": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_DOCUMENTS_COLLECTION][record_id] = record
    return record

def get_document(store: dict[str, Any], document_id: str) -> Optional[dict]:
    return store[_DOCUMENTS_COLLECTION].get(document_id)

def delete_document(store: dict[str, Any], document_id: str) -> bool:
    if document_id not in store[_DOCUMENTS_COLLECTION]:
        return False
    del store[_DOCUMENTS_COLLECTION][document_id]
    return True

def generate_download_url(store: dict[str, Any], document_id: str) -> Optional[dict]:
    document = store[_DOCUMENTS_COLLECTION].get(document_id)
    if not document:
        return None
    
    # Generate mock pre-signed URL
    expires_at = datetime.utcnow() + timedelta(minutes=15)
    download_url = f"https://mock-s3-bucket.s3.amazonaws.com/{document['filename']}?expires={int(expires_at.timestamp())}"
    
    return {
        "download_url": download_url,
        "expires_at": expires_at
    }

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed users
    if not store[_USERS_COLLECTION]:
        # Create sample users
        sample_users = [
            {
                "email": "john.doe@example.com",
                "password": "password123",
                "first_name": "John",
                "last_name": "Doe",
                "phone": "+1-555-0101",
                "date_of_birth": "1985-06-15"
            },
            {
                "email": "jane.smith@example.com", 
                "password": "password123",
                "first_name": "Jane",
                "last_name": "Smith",
                "phone": "+1-555-0102",
                "date_of_birth": "1990-03-20"
            },
            {
                "email": "loan.officer@bank.com",
                "password": "password123", 
                "first_name": "Michael",
                "last_name": "Johnson",
                "phone": "+1-555-0103",
                "role": "loan_officer"
            }
        ]
        
        user_ids = []
        for user_data in sample_users:
            from src.schemas import UserRegistrationRequest
            user_req = UserRegistrationRequest(**user_data)
            user = create_user(store, user_req)
            user_ids.append(user["id"])
    
    # Seed applications
    if not store[_APPLICATIONS_COLLECTION]:
        users = list(store[_USERS_COLLECTION].values())
        if users:
            sample_applications = [
                {
                    "loan_type": "personal",
                    "amount": 50000.00,
                    "purpose": "Home renovation and improvement",
                    "tenure_months": 24,
                    "monthly_income": 75000.00,
                    "employment_type": "salaried",
                    "company_name": "Tech Corp Inc"
                },
                {
                    "loan_type": "home",
                    "amount": 450000.00,
                    "purpose": "Purchase of primary residence",
                    "tenure_months": 360,
                    "monthly_income": 95000.00,
                    "employment_type": "salaried",
                    "company_name": "Finance Solutions LLC"
                },
                {
                    "loan_type": "auto",
                    "amount": 35000.00,
                    "purpose": "Purchase of new vehicle",
                    "tenure_months": 60,
                    "monthly_income": 65000.00,
                    "employment_type": "self_employed"
                }
            ]
            
            for i, app_data in enumerate(sample_applications):
                from src.schemas import ApplicationCreateRequest
                app_req = ApplicationCreateRequest(**app_data)
                user_id = users[i % len(users)]["id"]
                create_application(store, user_id, app_req)
    
    # Seed documents
    if not store[_DOCUMENTS_COLLECTION]:
        applications = list(store[_APPLICATIONS_COLLECTION].values())
        if applications:
            sample_docs = [
                {
                    "document_type": "identity_proof",
                    "filename": "drivers_license.pdf",
                    "file_size": 245760,
                    "mime_type": "application/pdf"
                },
                {
                    "document_type": "income_proof",
                    "filename": "salary_slip.pdf", 
                    "file_size": 189440,
                    "mime_type": "application/pdf"
                },
                {
                    "document_type": "bank_statement",
                    "filename": "bank_statement_3months.pdf",
                    "file_size": 312320,
                    "mime_type": "application/pdf"
                }
            ]
            
            for i, doc_data in enumerate(sample_docs):
                app_id = applications[i % len(applications)]["id"]
                record_id = str(uuid.uuid4())
                now = datetime.utcnow()
                
                record = {
                    "id": record_id,
                    "application_id": app_id,
                    "document_type": doc_data["document_type"],
                    "filename": f"{record_id}_{doc_data['filename']}",
                    "original_filename": doc_data["filename"],
                    "file_size": doc_data["file_size"],
                    "mime_type": doc_data["mime_type"],
                    "description": f"Sample {doc_data['document_type'].replace('_', ' ')} document",
                    "status": "uploaded",
                    "verification_notes": None,
                    "created_at": now,
                    "updated_at": now,
                }
                store[_DOCUMENTS_COLLECTION][record_id] = record