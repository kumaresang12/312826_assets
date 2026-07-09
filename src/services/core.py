import uuid
import random
from datetime import datetime, timedelta
from typing import Any, Optional
from fastapi import HTTPException, UploadFile
from src.schemas import (
    CandidateCreate, CandidateUpdate,
    DocumentValidation,
    ApprovalApprove, ApprovalReject,
    AssetCreate, AssetUpdate, AssetAllocate
)
from src.database import get_store

# Candidate functions
_CANDIDATES_COLLECTION = "candidates"

def create_candidate(store: dict[str, Any], data: CandidateCreate) -> dict:
    # Check email uniqueness
    existing_candidates = list(store[_CANDIDATES_COLLECTION].values())
    if any(c.get("email") == data.email for c in existing_candidates):
        raise HTTPException(status_code=422, detail="Email already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "registered",
        "created_at": now,
        "updated_at": now,
    }
    store[_CANDIDATES_COLLECTION][record_id] = record
    
    # Auto-create approval workflows for new candidates
    _create_approval_workflows(store, record_id)
    
    return record

def get_candidate(store: dict[str, Any], candidate_id: str) -> Optional[dict]:
    return store[_CANDIDATES_COLLECTION].get(candidate_id)

def get_candidates(store: dict[str, Any], search: str = None, status: list[str] = None,
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_CANDIDATES_COLLECTION].values())
    
    # Search by name or email
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in str(i.get("first_name", "")).lower() or
                search_lower in str(i.get("last_name", "")).lower() or
                search_lower in str(i.get("email", "")).lower()]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") in status]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def update_candidate(store: dict[str, Any], candidate_id: str, data: CandidateUpdate) -> Optional[dict]:
    record = store[_CANDIDATES_COLLECTION].get(candidate_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return record

# Document functions
_DOCUMENTS_COLLECTION = "documents"

def upload_document(store: dict[str, Any], file: UploadFile, candidate_id: str, document_type: str) -> dict:
    # Verify candidate exists
    if candidate_id not in store[_CANDIDATES_COLLECTION]:
        raise HTTPException(status_code=404, detail="Candidate not found")
    
    # Validate document type
    valid_types = ["id_document", "resume", "diploma", "certificate"]
    if document_type not in valid_types:
        raise HTTPException(status_code=422, detail="Invalid document type")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    # Simulate OCR processing and confidence scoring
    confidence_score = random.uniform(0.3, 0.95)
    if confidence_score > 0.8:
        validation_status = "valid"
    elif confidence_score > 0.5:
        validation_status = "manual_review"
    else:
        validation_status = "invalid"
    
    record = {
        "id": record_id,
        "candidate_id": candidate_id,
        "document_type": document_type,
        "filename": file.filename or "unknown.pdf",
        "file_size": file.size or 0,
        "validation_status": validation_status,
        "confidence_score": round(confidence_score, 2),
        "validation_notes": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_DOCUMENTS_COLLECTION][record_id] = record
    
    return record

def get_document(store: dict[str, Any], document_id: str) -> Optional[dict]:
    return store[_DOCUMENTS_COLLECTION].get(document_id)

def get_documents(store: dict[str, Any], candidate_id: str = None, validation_status: list[str] = None,
                 page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_DOCUMENTS_COLLECTION].values())
    
    # Filter by candidate_id
    if candidate_id:
        items = [i for i in items if i.get("candidate_id") == candidate_id]
    
    # Filter by validation status
    if validation_status:
        items = [i for i in items if i.get("validation_status") in validation_status]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def validate_document(store: dict[str, Any], document_id: str, data: DocumentValidation) -> Optional[dict]:
    record = store[_DOCUMENTS_COLLECTION].get(document_id)
    if not record:
        return None
    
    record["validation_status"] = data.validation_status
    if data.notes:
        record["validation_notes"] = data.notes
    record["updated_at"] = datetime.utcnow()
    
    return record

# Approval functions
_APPROVALS_COLLECTION = "approvals"

def _create_approval_workflows(store: dict[str, Any], candidate_id: str) -> None:
    """Create standard approval workflows for a new candidate"""
    workflows = [
        {"workflow_type": "hr_screening", "priority": "high"},
        {"workflow_type": "background_check", "priority": "medium"},
        {"workflow_type": "final_approval", "priority": "medium"}
    ]
    
    for i, workflow in enumerate(workflows):
        record_id = str(uuid.uuid4())
        now = datetime.utcnow()
        due_days = {"hr_screening": 3, "background_check": 7, "final_approval": 2}.get(workflow["workflow_type"], 5)
        
        record = {
            "id": record_id,
            "candidate_id": candidate_id,
            "workflow_type": workflow["workflow_type"],
            "status": "pending",
            "assigned_to": None,
            "priority": workflow["priority"],
            "due_date": now + timedelta(days=due_days),
            "comments": None,
            "rejection_reason": None,
            "created_at": now,
            "updated_at": now,
        }
        store[_APPROVALS_COLLECTION][record_id] = record

def get_approvals(store: dict[str, Any], candidate_id: str = None, status: list[str] = None,
                 assigned_to: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_APPROVALS_COLLECTION].values())
    
    # Filter by candidate_id
    if candidate_id:
        items = [i for i in items if i.get("candidate_id") == candidate_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") in status]
    
    # Filter by assigned_to
    if assigned_to:
        items = [i for i in items if i.get("assigned_to") == assigned_to]
    
    # Sort by due_date asc (earliest first)
    items.sort(key=lambda i: i.get("due_date") or datetime.max)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def approve_workflow(store: dict[str, Any], approval_id: str, data: ApprovalApprove) -> Optional[dict]:
    record = store[_APPROVALS_COLLECTION].get(approval_id)
    if not record:
        return None
    
    if record["status"] != "pending":
        raise HTTPException(status_code=422, detail="Can only approve pending workflows")
    
    record["status"] = "approved"
    if data.comments:
        record["comments"] = data.comments
    record["updated_at"] = datetime.utcnow()
    
    return record

def reject_workflow(store: dict[str, Any], approval_id: str, data: ApprovalReject) -> Optional[dict]:
    record = store[_APPROVALS_COLLECTION].get(approval_id)
    if not record:
        return None
    
    if record["status"] != "pending":
        raise HTTPException(status_code=422, detail="Can only reject pending workflows")
    
    record["status"] = "rejected"
    record["rejection_reason"] = data.rejection_reason
    if data.comments:
        record["comments"] = data.comments
    record["updated_at"] = datetime.utcnow()
    
    return record

# Asset functions
_ASSETS_COLLECTION = "assets"

def create_asset(store: dict[str, Any], data: AssetCreate) -> dict:
    # Check serial number uniqueness
    existing_assets = list(store[_ASSETS_COLLECTION].values())
    if any(a.get("serial_number") == data.serial_number for a in existing_assets):
        raise HTTPException(status_code=422, detail="Serial number already exists")
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "available",
        "assigned_to": None,
        "allocation_date": None,
        "allocation_notes": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_ASSETS_COLLECTION][record_id] = record
    
    return record

def get_asset(store: dict[str, Any], asset_id: str) -> Optional[dict]:
    return store[_ASSETS_COLLECTION].get(asset_id)

def get_assets(store: dict[str, Any], asset_type: list[str] = None, status: list[str] = None,
              assigned_to: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[_ASSETS_COLLECTION].values())
    
    # Filter by asset_type
    if asset_type:
        items = [i for i in items if i.get("asset_type") in asset_type]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") in status]
    
    # Filter by assigned_to
    if assigned_to:
        items = [i for i in items if i.get("assigned_to") == assigned_to]
    
    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }

def update_asset(store: dict[str, Any], asset_id: str, data: AssetUpdate) -> Optional[dict]:
    record = store[_ASSETS_COLLECTION].get(asset_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return record

def allocate_asset(store: dict[str, Any], asset_id: str, data: AssetAllocate) -> Optional[dict]:
    record = store[_ASSETS_COLLECTION].get(asset_id)
    if not record:
        return None
    
    # Verify candidate exists
    if data.candidate_id not in store[_CANDIDATES_COLLECTION]:
        raise HTTPException(status_code=404, detail="Candidate not found")
    
    # Verify asset is available
    if record["status"] != "available":
        raise HTTPException(status_code=422, detail="Asset is not available for allocation")
    
    now = datetime.utcnow()
    record["status"] = "allocated"
    record["assigned_to"] = data.candidate_id
    record["allocation_date"] = now
    if data.notes:
        record["allocation_notes"] = data.notes
    record["updated_at"] = now
    
    return record

def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    # Seed candidates
    if store[_CANDIDATES_COLLECTION]:
        return  # Already seeded
    
    # Create sample candidates
    candidates_data = [
        {
            "first_name": "John",
            "last_name": "Smith",
            "email": "john.smith@company.com",
            "phone": "+1-555-0101",
            "position": "Software Engineer",
            "department": "Engineering",
            "start_date": (datetime.utcnow() + timedelta(days=14)).date(),
            "manager_email": "manager1@company.com"
        },
        {
            "first_name": "Sarah",
            "last_name": "Johnson",
            "email": "sarah.johnson@company.com",
            "phone": "+1-555-0102",
            "position": "Product Manager",
            "department": "Product",
            "start_date": (datetime.utcnow() + timedelta(days=21)).date(),
            "manager_email": "manager2@company.com"
        },
        {
            "first_name": "Michael",
            "last_name": "Chen",
            "email": "michael.chen@company.com",
            "phone": "+1-555-0103",
            "position": "Data Analyst",
            "department": "Analytics",
            "start_date": (datetime.utcnow() + timedelta(days=7)).date(),
            "manager_email": "manager3@company.com"
        },
        {
            "first_name": "Emily",
            "last_name": "Davis",
            "email": "emily.davis@company.com",
            "phone": "+1-555-0104",
            "position": "UX Designer",
            "department": "Design",
            "start_date": (datetime.utcnow() + timedelta(days=30)).date(),
            "manager_email": "manager4@company.com"
        }
    ]
    
    candidate_ids = []
    for candidate_data in candidates_data:
        record_id = str(uuid.uuid4())
        now = datetime.utcnow()
        record = {
            "id": record_id,
            **candidate_data,
            "status": "registered",
            "created_at": now,
            "updated_at": now,
        }
        store[_CANDIDATES_COLLECTION][record_id] = record
        candidate_ids.append(record_id)
        
        # Create approval workflows for each candidate
        _create_approval_workflows(store, record_id)
    
    # Seed some sample documents
    document_types = ["id_document", "resume", "diploma", "certificate"]
    for i, candidate_id in enumerate(candidate_ids[:2]):  # Only for first 2 candidates
        for doc_type in document_types[:2]:  # Only 2 document types each
            record_id = str(uuid.uuid4())
            now = datetime.utcnow() - timedelta(hours=random.randint(1, 48))
            confidence = random.uniform(0.7, 0.95)
            
            record = {
                "id": record_id,
                "candidate_id": candidate_id,
                "document_type": doc_type,
                "filename": f"{doc_type}_{i+1}.pdf",
                "file_size": random.randint(100000, 5000000),
                "validation_status": "valid" if confidence > 0.8 else "manual_review",
                "confidence_score": round(confidence, 2),
                "validation_notes": None,
                "created_at": now,
                "updated_at": now,
            }
            store[_DOCUMENTS_COLLECTION][record_id] = record
    
    # Seed sample assets
    assets_data = [
        {
            "name": "MacBook Pro 14-inch",
            "asset_type": "hardware",
            "serial_number": "MBP14-2023-001",
            "model": "MacBook Pro 14-inch",
            "manufacturer": "Apple",
            "purchase_date": (datetime.utcnow() - timedelta(days=90)).date(),
            "purchase_cost": 2499.00,
            "location": "IT Storage Room A"
        },
        {
            "name": "Dell XPS 13",
            "asset_type": "hardware", 
            "serial_number": "DELL-XPS13-002",
            "model": "XPS 13",
            "manufacturer": "Dell",
            "purchase_date": (datetime.utcnow() - timedelta(days=60)).date(),
            "purchase_cost": 1299.00,
            "location": "IT Storage Room A"
        },
        {
            "name": "Adobe Creative Suite License",
            "asset_type": "software",
            "serial_number": "ADOBE-CS-003",
            "model": "Creative Cloud",
            "manufacturer": "Adobe",
            "purchase_date": (datetime.utcnow() - timedelta(days=30)).date(),
            "purchase_cost": 599.00,
            "location": "Digital License Pool"
        },
        {
            "name": "Office Desk - Standing",
            "asset_type": "physical",
            "serial_number": "DESK-STAND-004",
            "model": "Height Adjustable Desk",
            "manufacturer": "Steelcase",
            "purchase_date": (datetime.utcnow() - timedelta(days=120)).date(),
            "purchase_cost": 899.00,
            "location": "Floor 3 - West Wing"
        }
    ]
    
    for asset_data in assets_data:
        record_id = str(uuid.uuid4())
        now = datetime.utcnow() - timedelta(hours=random.randint(24, 240))
        record = {
            "id": record_id,
            **asset_data,
            "status": "available",
            "assigned_to": None,
            "allocation_date": None,
            "allocation_notes": None,
            "created_at": now,
            "updated_at": now,
        }
        store[_ASSETS_COLLECTION][record_id] = record