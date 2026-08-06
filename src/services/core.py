import uuid
from datetime import datetime, timedelta
from decimal import Decimal
from typing import Any, Optional
from fastapi import HTTPException, UploadFile
from src.schemas import (
    BorrowerRequest, ApplicationRequest, LoanOfficerRequest
)
from src.database import get_store

_BORROWERS = "borrowers"
_APPLICATIONS = "applications"
_DOCUMENTS = "documents"
_LOAN_OFFICERS = "loan_officers"

# Borrower Functions
def create_borrower(store: dict[str, Any], data: BorrowerRequest) -> dict:
    # Check email uniqueness
    for borrower in store[_BORROWERS].values():
        if borrower["email"] == data.email:
            raise HTTPException(status_code=422, detail="Email already exists")
    
    # Check SSN uniqueness
    for borrower in store[_BORROWERS].values():
        if borrower["ssn"] == data.ssn:
            raise HTTPException(status_code=422, detail="SSN already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    store[_BORROWERS][record_id] = record
    return record

def get_borrowers(store: dict[str, Any], search: str = None, status: str = None,
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_BORROWERS].values())
    
    # Search by name or email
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
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "data": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def get_borrower(store: dict[str, Any], borrower_id: str) -> Optional[dict]:
    return store[_BORROWERS].get(borrower_id)

def update_borrower(store: dict[str, Any], borrower_id: str, data: BorrowerRequest) -> Optional[dict]:
    record = store[_BORROWERS].get(borrower_id)
    if not record:
        return None
    
    # Check email uniqueness (exclude current record)
    new_email = data.email
    for bid, borrower in store[_BORROWERS].items():
        if bid != borrower_id and borrower["email"] == new_email:
            raise HTTPException(status_code=422, detail="Email already exists")
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

# Application Functions
def _next_application_number(store: dict[str, Any]) -> str:
    count = len(store[_APPLICATIONS])
    return f"APP-{count + 1:06d}"

def create_application(store: dict[str, Any], data: ApplicationRequest) -> dict:
    # Verify borrower exists
    if data.borrower_id not in store[_BORROWERS]:
        raise HTTPException(status_code=404, detail="Borrower not found")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "application_number": _next_application_number(store),
        **data.model_dump(),
        "status": "draft",
        "assigned_officer_id": None,
        "approval_tier": None,
        "interest_rate": None,
        "monthly_payment": None,
        "created_at": now,
        "updated_at": now,
        "submitted_at": None,
    }
    store[_APPLICATIONS][record_id] = record
    return record

def get_applications(store: dict[str, Any], borrower_id: str = None, loan_type: str = None,
                     status: str = None, officer_id: str = None, sort_by: str = "created_at",
                     order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_APPLICATIONS].values())
    
    # Filters
    if borrower_id:
        items = [i for i in items if i.get("borrower_id") == borrower_id]
    
    if loan_type:
        items = [i for i in items if i.get("loan_type") == loan_type]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if officer_id:
        items = [i for i in items if i.get("assigned_officer_id") == officer_id]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "amount":
        items.sort(key=lambda i: float(i.get("amount") or 0), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "data": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def get_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    return store[_APPLICATIONS].get(application_id)

def update_application(store: dict[str, Any], application_id: str, data: ApplicationRequest) -> Optional[dict]:
    record = store[_APPLICATIONS].get(application_id)
    if not record:
        return None
    
    # Verify new borrower exists if borrower_id is being changed
    if data.borrower_id != record["borrower_id"]:
        if data.borrower_id not in store[_BORROWERS]:
            raise HTTPException(status_code=404, detail="Borrower not found")
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record

def _auto_assign_officer(store: dict[str, Any], application: dict) -> None:
    """Auto-assign application to least loaded officer with appropriate tier"""
    officers = [o for o in store[_LOAN_OFFICERS].values() 
                if o["status"] == "active" and 
                (not o.get("max_loan_amount") or float(application["amount"]) <= float(o["max_loan_amount"]))]
    
    if not officers:
        return
    
    # Calculate active cases for each officer
    for officer in officers:
        active_cases = len([a for a in store[_APPLICATIONS].values() 
                           if a.get("assigned_officer_id") == officer["id"] and 
                           a["status"] in ["submitted", "under_review"]])
        officer["_active_cases"] = active_cases
    
    # Assign to officer with least active cases
    officers.sort(key=lambda o: o["_active_cases"])
    application["assigned_officer_id"] = officers[0]["id"]

def update_application_status(store: dict[str, Any], application_id: str, 
                              status: str, notes: str = None) -> Optional[dict]:
    record = store[_APPLICATIONS].get(application_id)
    if not record:
        return None
    
    old_status = record["status"]
    record["status"] = status
    record["updated_at"] = datetime.utcnow()
    
    # Set submitted_at when status becomes submitted
    if status == "submitted" and old_status != "submitted":
        record["submitted_at"] = datetime.utcnow()
        _auto_assign_officer(store, record)
    
    return record

# Document Functions
async def upload_document(store: dict[str, Any], file: UploadFile, 
                          application_id: str, document_type: str, 
                          description: str = "") -> dict:
    # Verify application exists
    if application_id not in store[_APPLICATIONS]:
        raise HTTPException(status_code=404, detail="Application not found")
    
    # Validate file
    if file.size and file.size > 10 * 1024 * 1024:  # 10MB limit
        raise HTTPException(status_code=422, detail="File size too large")
    
    allowed_types = ["application/pdf", "image/jpeg", "image/png"]
    if file.content_type not in allowed_types:
        raise HTTPException(status_code=422, detail="Invalid file type")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    s3_key = f"documents/{application_id}/{record_id}_{file.filename}"
    
    record = {
        "id": record_id,
        "application_id": application_id,
        "document_type": document_type,
        "filename": file.filename,
        "file_size": file.size or 0,
        "mime_type": file.content_type,
        "description": description,
        "verification_status": "pending",
        "verification_notes": None,
        "verified_by": None,
        "verified_at": None,
        "s3_key": s3_key,
        "download_url": f"https://documents.example.com/{s3_key}",
        "created_at": now,
        "updated_at": now,
    }
    store[_DOCUMENTS][record_id] = record
    return record

def get_documents(store: dict[str, Any], application_id: str = None,
                  document_type: str = None, verification_status: str = None,
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_DOCUMENTS].values())
    
    # Filters
    if application_id:
        items = [i for i in items if i.get("application_id") == application_id]
    
    if document_type:
        items = [i for i in items if i.get("document_type") == document_type]
    
    if verification_status:
        items = [i for i in items if i.get("verification_status") == verification_status]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "data": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def get_document(store: dict[str, Any], document_id: str) -> Optional[dict]:
    return store[_DOCUMENTS].get(document_id)

def delete_document(store: dict[str, Any], document_id: str) -> bool:
    if document_id not in store[_DOCUMENTS]:
        return False
    del store[_DOCUMENTS][document_id]
    return True

def verify_document(store: dict[str, Any], document_id: str, 
                    verification_status: str, notes: str = None) -> Optional[dict]:
    record = store[_DOCUMENTS].get(document_id)
    if not record:
        return None
    
    record["verification_status"] = verification_status
    record["verification_notes"] = notes
    record["verified_at"] = datetime.utcnow()
    record["updated_at"] = datetime.utcnow()
    # In a real system, would set verified_by to current user ID
    record["verified_by"] = "system"
    
    return record

# Loan Officer Functions
def _next_employee_id(store: dict[str, Any]) -> str:
    count = len(store[_LOAN_OFFICERS])
    return f"EMP-{count + 1:06d}"

def create_loan_officer(store: dict[str, Any], data: LoanOfficerRequest) -> dict:
    # Check email uniqueness
    for officer in store[_LOAN_OFFICERS].values():
        if officer["email"] == data.email:
            raise HTTPException(status_code=422, detail="Email already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "employee_id": _next_employee_id(store),
        **data.model_dump(),
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    store[_LOAN_OFFICERS][record_id] = record
    return _compute_officer_stats(store, record)

def _compute_officer_stats(store: dict[str, Any], officer: dict) -> dict:
    """Add computed fields to loan officer record"""
    officer_id = officer["id"]
    
    # Active cases
    active_cases = len([a for a in store[_APPLICATIONS].values() 
                       if a.get("assigned_officer_id") == officer_id and 
                       a["status"] in ["submitted", "under_review"]])
    
    # Total approved amount
    approved_apps = [a for a in store[_APPLICATIONS].values() 
                     if a.get("assigned_officer_id") == officer_id and 
                     a["status"] == "approved"]
    total_approved = sum(float(a["amount"]) for a in approved_apps)
    
    officer["active_cases"] = active_cases
    officer["total_approved"] = Decimal(str(total_approved))
    return officer

def get_loan_officers(store: dict[str, Any], status: str = None,
                      tier_level: int = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_LOAN_OFFICERS].values())
    
    # Filters
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if tier_level:
        items = [i for i in items if i.get("tier_level") == tier_level]
    
    # Compute stats for each officer
    items = [_compute_officer_stats(store, dict(item)) for item in items]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "data": paginated,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_items": total,
            "total_pages": (total + page_size - 1) // page_size
        }
    }

def get_loan_officer(store: dict[str, Any], officer_id: str) -> Optional[dict]:
    officer = store[_LOAN_OFFICERS].get(officer_id)
    if not officer:
        return None
    return _compute_officer_stats(store, dict(officer))

def update_loan_officer(store: dict[str, Any], officer_id: str, data: LoanOfficerRequest) -> Optional[dict]:
    record = store[_LOAN_OFFICERS].get(officer_id)
    if not record:
        return None
    
    # Check email uniqueness (exclude current record)
    new_email = data.email
    for oid, officer in store[_LOAN_OFFICERS].items():
        if oid != officer_id and officer["email"] == new_email:
            raise HTTPException(status_code=422, detail="Email already exists")
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _compute_officer_stats(store, record)

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[_BORROWERS]:
        return  # Already seeded
    
    today = datetime.utcnow().date()
    
    # Create sample borrowers
    borrowers = [
        {
            "first_name": "John", "last_name": "Smith", "email": "john.smith@email.com",
            "phone": "(555) 123-4567", "ssn": "123-45-6789", "date_of_birth": today - timedelta(days=365*35),
            "address": "123 Main St", "city": "Denver", "state": "CO", "zip_code": "80202",
            "annual_income": Decimal("75000"), "employment_status": "employed",
            "employer_name": "Tech Corp", "job_title": "Software Developer", "years_employed": Decimal("5.5")
        },
        {
            "first_name": "Sarah", "last_name": "Johnson", "email": "sarah.johnson@email.com",
            "phone": "(555) 234-5678", "ssn": "234-56-7890", "date_of_birth": today - timedelta(days=365*28),
            "address": "456 Oak Ave", "city": "Austin", "state": "TX", "zip_code": "73301",
            "annual_income": Decimal("92000"), "employment_status": "employed",
            "employer_name": "Finance Inc", "job_title": "Financial Analyst", "years_employed": Decimal("3.2")
        },
        {
            "first_name": "Michael", "last_name": "Brown", "email": "michael.brown@email.com",
            "phone": "(555) 345-6789", "ssn": "345-67-8901", "date_of_birth": today - timedelta(days=365*42),
            "address": "789 Pine St", "city": "Seattle", "state": "WA", "zip_code": "98101",
            "annual_income": Decimal("110000"), "employment_status": "self_employed",
            "employer_name": "Brown Consulting", "job_title": "Business Consultant", "years_employed": Decimal("8.0")
        }
    ]
    
    borrower_ids = []
    for b_data in borrowers:
        b_id = str(uuid.uuid4())
        now = datetime.utcnow()
        record = {
            "id": b_id,
            **b_data,
            "status": "active",
            "created_at": now,
            "updated_at": now,
        }
        store[_BORROWERS][b_id] = record
        borrower_ids.append(b_id)
    
    # Create sample loan officers
    officers = [
        {
            "first_name": "Amanda", "last_name": "Wilson", "email": "amanda.wilson@bank.com",
            "phone": "(555) 111-2222", "tier_level": 2, "max_loan_amount": Decimal("100000"),
            "specializations": ["personal", "auto"], "license_number": "LO123456"
        },
        {
            "first_name": "Robert", "last_name": "Davis", "email": "robert.davis@bank.com",
            "phone": "(555) 333-4444", "tier_level": 3, "max_loan_amount": Decimal("250000"),
            "specializations": ["heloc", "business"], "license_number": "LO234567"
        },
        {
            "first_name": "Lisa", "last_name": "Garcia", "email": "lisa.garcia@bank.com",
            "phone": "(555) 555-6666", "tier_level": 1, "max_loan_amount": Decimal("50000"),
            "specializations": ["personal", "student"], "license_number": "LO345678"
        }
    ]
    
    officer_ids = []
    for i, o_data in enumerate(officers):
        o_id = str(uuid.uuid4())
        now = datetime.utcnow()
        record = {
            "id": o_id,
            "employee_id": f"EMP-{i+1:06d}",
            **o_data,
            "status": "active",
            "created_at": now,
            "updated_at": now,
        }
        store[_LOAN_OFFICERS][o_id] = record
        officer_ids.append(o_id)
    
    # Create sample applications
    applications = [
        {
            "borrower_id": borrower_ids[0], "loan_type": "personal", "amount": Decimal("25000"),
            "term_months": 60, "purpose": "Debt consolidation"
        },
        {
            "borrower_id": borrower_ids[1], "loan_type": "auto", "amount": Decimal("35000"),
            "term_months": 72, "purpose": "Vehicle purchase",
            "vehicle_year": 2023, "vehicle_make": "Honda", "vehicle_model": "Accord",
            "vehicle_vin": "1HGCV1F30JA012345"
        },
        {
            "borrower_id": borrower_ids[2], "loan_type": "business", "amount": Decimal("80000"),
            "term_months": 84, "purpose": "Business expansion",
            "business_name": "Brown Consulting LLC", "business_type": "Professional Services"
        }
    ]
    
    for i, a_data in enumerate(applications):
        a_id = str(uuid.uuid4())
        now = datetime.utcnow()
        status = ["draft", "submitted", "under_review"][i]
        record = {
            "id": a_id,
            "application_number": f"APP-{i+1:06d}",
            **a_data,
            "status": status,
            "assigned_officer_id": officer_ids[0] if status != "draft" else None,
            "approval_tier": None,
            "interest_rate": None,
            "monthly_payment": None,
            "created_at": now - timedelta(days=i+1),
            "updated_at": now,
            "submitted_at": now - timedelta(hours=i*2) if status != "draft" else None,
        }
        store[_APPLICATIONS][a_id] = record