import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    PolicyholderCreate, PolicyholderUpdate,
    ClaimCreate, ClaimUpdate,
    DocumentCreate,
    ApprovalCreate, ApprovalUpdate
)
from src.database import get_store

_POLICYHOLDERS = "policyholders"
_CLAIMS = "claims"
_DOCUMENTS = "documents"
_APPROVALS = "approvals"

_claim_counter = 0


def _next_claim_number(store: dict[str, Any]) -> str:
    global _claim_counter
    _claim_counter += 1
    return f"CLM-{_claim_counter:06d}"


# Policyholder Functions
def create_policyholder(store: dict[str, Any], data: PolicyholderCreate) -> dict:
    # Check email uniqueness
    for ph in store[_POLICYHOLDERS].values():
        if ph["email"].lower() == data.email.lower():
            return {"error": "Email already exists"}
        if ph["policy_number"] == data.policy_number:
            return {"error": "Policy number already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    store[_POLICYHOLDERS][record_id] = record
    return record


def get_policyholder(store: dict[str, Any], policyholder_id: str) -> Optional[dict]:
    return store[_POLICYHOLDERS].get(policyholder_id)


def get_policyholders(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_POLICYHOLDERS].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in i.get("first_name", "").lower() or
                 search_lower in i.get("last_name", "").lower() or
                 search_lower in i.get("email", "").lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def update_policyholder(store: dict[str, Any], policyholder_id: str, data: PolicyholderUpdate) -> Optional[dict]:
    record = store[_POLICYHOLDERS].get(policyholder_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check email uniqueness if changing
    if "email" in update_data:
        for ph_id, ph in store[_POLICYHOLDERS].items():
            if ph_id != policyholder_id and ph["email"].lower() == update_data["email"].lower():
                return {"error": "Email already exists"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_policyholder(store: dict[str, Any], policyholder_id: str) -> Any:
    if policyholder_id not in store[_POLICYHOLDERS]:
        return None
    
    # Check for active claims
    for claim in store[_CLAIMS].values():
        if claim.get("policyholder_id") == policyholder_id:
            return {"error": "Cannot delete policyholder with existing claims"}
    
    del store[_POLICYHOLDERS][policyholder_id]
    return True


# Claim Functions
def create_claim(store: dict[str, Any], data: ClaimCreate) -> dict:
    # Validate policyholder exists
    if data.policyholder_id not in store[_POLICYHOLDERS]:
        return {"error": "Policyholder not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    policyholder = store[_POLICYHOLDERS][data.policyholder_id]
    policyholder_name = f"{policyholder['first_name']} {policyholder['last_name']}"
    
    record = {
        "id": record_id,
        "claim_number": _next_claim_number(store),
        **data.model_dump(),
        "status": "draft",
        "policyholder_name": policyholder_name,
        "created_at": now,
        "updated_at": now,
    }
    store[_CLAIMS][record_id] = record
    return record


def get_claim(store: dict[str, Any], claim_id: str) -> Optional[dict]:
    claim = store[_CLAIMS].get(claim_id)
    if claim:
        # Add policyholder name
        policyholder = store[_POLICYHOLDERS].get(claim.get("policyholder_id"))
        if policyholder:
            claim["policyholder_name"] = f"{policyholder['first_name']} {policyholder['last_name']}"
    return claim


def get_claims(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    policyholder_id: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_CLAIMS].values())
    
    # Enrich with policyholder names
    for item in items:
        policyholder = store[_POLICYHOLDERS].get(item.get("policyholder_id"))
        if policyholder:
            item["policyholder_name"] = f"{policyholder['first_name']} {policyholder['last_name']}"
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in i.get("claim_number", "").lower() or
                 search_lower in i.get("description", "").lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if policyholder_id:
        items = [i for i in items if i.get("policyholder_id") == policyholder_id]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def update_claim(store: dict[str, Any], claim_id: str, data: ClaimUpdate) -> Optional[dict]:
    record = store[_CLAIMS].get(claim_id)
    if not record:
        return None
    
    if record.get("status") != "draft":
        return {"error": "Can only update claims in draft status"}
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_claim(store: dict[str, Any], claim_id: str) -> Any:
    record = store[_CLAIMS].get(claim_id)
    if not record:
        return None
    
    if record.get("status") != "draft":
        return {"error": "Can only delete claims in draft status"}
    
    # Cascade delete documents
    docs_to_delete = [doc_id for doc_id, doc in store[_DOCUMENTS].items() if doc.get("claim_id") == claim_id]
    for doc_id in docs_to_delete:
        del store[_DOCUMENTS][doc_id]
    
    # Cascade delete approvals
    approvals_to_delete = [app_id for app_id, app in store[_APPROVALS].items() if app.get("claim_id") == claim_id]
    for app_id in approvals_to_delete:
        del store[_APPROVALS][app_id]
    
    del store[_CLAIMS][claim_id]
    return True


def submit_claim(store: dict[str, Any], claim_id: str) -> Any:
    record = store[_CLAIMS].get(claim_id)
    if not record:
        return None
    
    if record.get("status") != "draft":
        return {"error": "Can only submit claims in draft status"}
    
    # Check at least one document exists
    docs = [d for d in store[_DOCUMENTS].values() if d.get("claim_id") == claim_id]
    if not docs:
        return {"error": "At least one document must be attached before submitting"}
    
    record["status"] = "submitted"
    record["updated_at"] = datetime.utcnow()
    return record


# Document Functions
def create_document(store: dict[str, Any], data: DocumentCreate) -> dict:
    # Validate claim exists
    if data.claim_id not in store[_CLAIMS]:
        return {"error": "Claim not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "file_size_bytes": 0,
        "created_at": now,
    }
    store[_DOCUMENTS][record_id] = record
    return record


def get_document(store: dict[str, Any], document_id: str) -> Optional[dict]:
    return store[_DOCUMENTS].get(document_id)


def get_documents(
    store: dict[str, Any],
    claim_id: str = None,
    document_type: str = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_DOCUMENTS].values())
    
    if claim_id:
        items = [i for i in items if i.get("claim_id") == claim_id]
    
    if document_type:
        items = [i for i in items if i.get("document_type") == document_type]
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def delete_document(store: dict[str, Any], document_id: str) -> bool:
    if document_id not in store[_DOCUMENTS]:
        return False
    del store[_DOCUMENTS][document_id]
    return True


# Approval Functions
def _get_required_approval_levels(amount: float) -> list[str]:
    if amount <= 1000:
        return ["junior"]
    elif amount <= 10000:
        return ["junior", "senior"]
    else:
        return ["junior", "senior", "manager"]


def create_approval(store: dict[str, Any], data: ApprovalCreate) -> dict:
    # Validate claim exists
    claim = store[_CLAIMS].get(data.claim_id)
    if not claim:
        return {"error": "Claim not found"}
    
    if claim.get("status") not in ["submitted", "under_review"]:
        return {"error": "Can only create approvals for submitted or under_review claims"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "claim_number": claim.get("claim_number"),
        "status": "pending",
        "comments": None,
        "decided_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_APPROVALS][record_id] = record
    
    # Update claim status to under_review
    claim["status"] = "under_review"
    claim["updated_at"] = now
    
    return record


def get_approval(store: dict[str, Any], approval_id: str) -> Optional[dict]:
    approval = store[_APPROVALS].get(approval_id)
    if approval:
        claim = store[_CLAIMS].get(approval.get("claim_id"))
        if claim:
            approval["claim_number"] = claim.get("claim_number")
    return approval


def get_approvals(
    store: dict[str, Any],
    claim_id: str = None,
    status: str = None,
    approver_level: str = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_APPROVALS].values())
    
    # Enrich with claim numbers
    for item in items:
        claim = store[_CLAIMS].get(item.get("claim_id"))
        if claim:
            item["claim_number"] = claim.get("claim_number")
    
    if claim_id:
        items = [i for i in items if i.get("claim_id") == claim_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if approver_level:
        items = [i for i in items if i.get("approver_level") == approver_level]
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def update_approval(store: dict[str, Any], approval_id: str, data: ApprovalUpdate) -> Optional[dict]:
    record = store[_APPROVALS].get(approval_id)
    if not record:
        return None
    
    now = datetime.utcnow()
    update_data = data.model_dump(exclude_unset=True)
    
    old_status = record.get("status")
    new_status = update_data.get("status")
    
    for field, value in update_data.items():
        record[field] = value
    
    # Set decided_at when status changes from pending
    if old_status == "pending" and new_status in ["approved", "rejected"]:
        record["decided_at"] = now
    
    record["updated_at"] = now
    
    # Check if claim status should be updated based on all approvals
    claim = store[_CLAIMS].get(record.get("claim_id"))
    if claim:
        claim_approvals = [a for a in store[_APPROVALS].values() if a.get("claim_id") == claim["id"]]
        required_levels = _get_required_approval_levels(claim.get("amount", 0))
        
        # Check if any approval is rejected
        if any(a.get("status") == "rejected" for a in claim_approvals):
            claim["status"] = "rejected"
            claim["updated_at"] = now
        else:
            # Check if all required levels are approved
            approved_levels = {a.get("approver_level") for a in claim_approvals if a.get("status") == "approved"}
            if all(level in approved_levels for level in required_levels):
                claim["status"] = "approved"
                claim["updated_at"] = now
    
    return record


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    claims = list(store[_CLAIMS].values())
    policyholders = list(store[_POLICYHOLDERS].values())
    approvals = list(store[_APPROVALS].values())
    
    total_claims = len(claims)
    pending_claims = len([c for c in claims if c.get("status") in ["draft", "submitted", "under_review"]])
    approved_claims = len([c for c in claims if c.get("status") == "approved"])
    rejected_claims = len([c for c in claims if c.get("status") == "rejected"])
    total_policyholders = len(policyholders)
    total_amount_claimed = sum(c.get("amount", 0) for c in claims)
    total_amount_approved = sum(c.get("amount", 0) for c in claims if c.get("status") in ["approved", "paid"])
    pending_approvals = len([a for a in approvals if a.get("status") == "pending"])
    
    return {
        "total_claims": total_claims,
        "pending_claims": pending_claims,
        "approved_claims": approved_claims,
        "rejected_claims": rejected_claims,
        "total_policyholders": total_policyholders,
        "total_amount_claimed": total_amount_claimed,
        "total_amount_approved": total_amount_approved,
        "pending_approvals": pending_approvals
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store[_POLICYHOLDERS]:
        return
    
    global _claim_counter
    _claim_counter = 0
    
    # Create policyholders
    ph1 = create_policyholder(store, PolicyholderCreate(
        first_name="John",
        last_name="Smith",
        email="john.smith@email.com",
        phone="+1-555-0101",
        policy_number="POL-2024-001",
        address="123 Main Street, New York, NY 10001"
    ))
    
    ph2 = create_policyholder(store, PolicyholderCreate(
        first_name="Sarah",
        last_name="Johnson",
        email="sarah.johnson@email.com",
        phone="+1-555-0102",
        policy_number="POL-2024-002",
        address="456 Oak Avenue, Los Angeles, CA 90001"
    ))
    
    ph3 = create_policyholder(store, PolicyholderCreate(
        first_name="Michael",
        last_name="Williams",
        email="michael.williams@email.com",
        phone="+1-555-0103",
        policy_number="POL-2024-003",
        address="789 Pine Road, Chicago, IL 60601"
    ))
    
    ph4 = create_policyholder(store, PolicyholderCreate(
        first_name="Emily",
        last_name="Brown",
        email="emily.brown@email.com",
        phone="+1-555-0104",
        policy_number="POL-2024-004",
        address="321 Elm Street, Houston, TX 77001"
    ))
    
    # Create claims
    claim1 = create_claim(store, ClaimCreate(
        policyholder_id=ph1["id"],
        claim_type="health",
        incident_date=date.today() - timedelta(days=10),
        description="Emergency room visit for chest pain symptoms. Required ECG, blood tests, and overnight observation.",
        amount=2500.00
    ))
    
    claim2 = create_claim(store, ClaimCreate(
        policyholder_id=ph2["id"],
        claim_type="auto",
        incident_date=date.today() - timedelta(days=5),
        description="Rear-end collision at intersection. Bumper and taillight damage requiring repair.",
        amount=1800.00
    ))
    
    claim3 = create_claim(store, ClaimCreate(
        policyholder_id=ph3["id"],
        claim_type="property",
        incident_date=date.today() - timedelta(days=15),
        description="Water damage from burst pipe in basement. Flooring and drywall need replacement.",
        amount=8500.00
    ))
    
    claim4 = create_claim(store, ClaimCreate(
        policyholder_id=ph4["id"],
        claim_type="health",
        incident_date=date.today() - timedelta(days=3),
        description="Routine dental procedure including cleaning and cavity filling.",
        amount=450.00
    ))
    
    claim5 = create_claim(store, ClaimCreate(
        policyholder_id=ph1["id"],
        claim_type="auto",
        incident_date=date.today() - timedelta(days=20),
        description="Windshield crack from road debris. Full windshield replacement required.",
        amount=650.00
    ))
    
    # Create documents for claims
    create_document(store, DocumentCreate(
        claim_id=claim1["id"],
        file_name="hospital_bill.pdf",
        file_url="https://storage.example.com/docs/hospital_bill.pdf",
        document_type="invoice",
        description="Hospital billing statement"
    ))
    
    create_document(store, DocumentCreate(
        claim_id=claim1["id"],
        file_name="medical_report.pdf",
        file_url="https://storage.example.com/docs/medical_report.pdf",
        document_type="medical_report",
        description="Physician's medical report"
    ))
    
    create_document(store, DocumentCreate(
        claim_id=claim2["id"],
        file_name="accident_photo1.jpg",
        file_url="https://storage.example.com/docs/accident_photo1.jpg",
        document_type="photo",
        description="Photo of vehicle damage"
    ))
    
    create_document(store, DocumentCreate(
        claim_id=claim2["id"],
        file_name="repair_estimate.pdf",
        file_url="https://storage.example.com/docs/repair_estimate.pdf",
        document_type="invoice",
        description="Auto body shop repair estimate"
    ))
    
    create_document(store, DocumentCreate(
        claim_id=claim3["id"],
        file_name="water_damage_photos.zip",
        file_url="https://storage.example.com/docs/water_damage_photos.zip",
        document_type="photo",
        description="Multiple photos of water damage"
    ))
    
    create_document(store, DocumentCreate(
        claim_id=claim3["id"],
        file_name="contractor_quote.pdf",
        file_url="https://storage.example.com/docs/contractor_quote.pdf",
        document_type="invoice",
        description="Contractor repair quote"
    ))
    
    create_document(store, DocumentCreate(
        claim_id=claim4["id"],
        file_name="dental_receipt.pdf",
        file_url="https://storage.example.com/docs/dental_receipt.pdf",
        document_type="receipt",
        description="Dental office receipt"
    ))
    
    create_document(store, DocumentCreate(
        claim_id=claim5["id"],
        file_name="windshield_invoice.pdf",
        file_url="https://storage.example.com/docs/windshield_invoice.pdf",
        document_type="invoice",
        description="Glass repair shop invoice"
    ))
    
    # Submit some claims
    submit_claim(store, claim1["id"])
    submit_claim(store, claim2["id"])
    submit_claim(store, claim3["id"])
    
    # Create approvals for submitted claims
    approval1 = create_approval(store, ApprovalCreate(
        claim_id=claim1["id"],
        approver_name="Jennifer Davis",
        approver_level="junior"
    ))
    
    approval2 = create_approval(store, ApprovalCreate(
        claim_id=claim1["id"],
        approver_name="Robert Martinez",
        approver_level="senior"
    ))
    
    approval3 = create_approval(store, ApprovalCreate(
        claim_id=claim2["id"],
        approver_name="Jennifer Davis",
        approver_level="junior"
    ))
    
    approval4 = create_approval(store, ApprovalCreate(
        claim_id=claim3["id"],
        approver_name="Jennifer Davis",
        approver_level="junior"
    ))
    
    approval5 = create_approval(store, ApprovalCreate(
        claim_id=claim3["id"],
        approver_name="Robert Martinez",
        approver_level="senior"
    ))
    
    # Approve some approvals
    update_approval(store, approval1["id"], ApprovalUpdate(
        status="approved",
        comments="Documentation verified, claim approved"
    ))
    
    update_approval(store, approval3["id"], ApprovalUpdate(
        status="approved",
        comments="Repair estimate is reasonable, approved"
    ))