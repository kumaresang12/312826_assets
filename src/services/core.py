import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import (
    PolicyholderCreate, PolicyholderUpdate,
    ClaimCreate, ClaimUpdate, ClaimStatusUpdate,
    DocumentCreate, DocumentUpdate, DocumentVerification,
    PaymentCreate
)


# Counter storage for sequential IDs
_counters: dict[str, int] = {
    "policyholder": 0,
    "claim": 0,
    "payment": 0,
}


def _next_policy_number(store: dict[str, Any]) -> str:
    _counters["policyholder"] += 1
    return f"POL-{_counters['policyholder']:06d}"


def _next_claim_number(store: dict[str, Any]) -> str:
    _counters["claim"] += 1
    return f"CLM-{_counters['claim']:06d}"


def _next_payment_reference(store: dict[str, Any]) -> str:
    _counters["payment"] += 1
    return f"PAY-{_counters['payment']:06d}"


# Policyholder functions
def create_policyholder(store: dict[str, Any], data: PolicyholderCreate) -> dict:
    # Check email uniqueness
    for ph in store["policyholders"].values():
        if ph["email"].lower() == data.email.lower():
            return {"error": "Email already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "full_name": data.full_name,
        "email": data.email,
        "phone": data.phone,
        "address": data.address,
        "date_of_birth": data.date_of_birth,
        "policy_number": _next_policy_number(store),
        "status": data.status,
        "created_at": now,
        "updated_at": now,
    }
    store["policyholders"][record_id] = record
    return record


def get_policyholder(store: dict[str, Any], policyholder_id: str) -> Optional[dict]:
    return store["policyholders"].get(policyholder_id)


def get_policyholders(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["policyholders"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in i.get("full_name", "").lower() or 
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
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_policyholder(store: dict[str, Any], policyholder_id: str, data: PolicyholderUpdate) -> Optional[dict]:
    record = store["policyholders"].get(policyholder_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check email uniqueness if being changed
    if "email" in update_data and update_data["email"].lower() != record["email"].lower():
        for ph in store["policyholders"].values():
            if ph["id"] != policyholder_id and ph["email"].lower() == update_data["email"].lower():
                return {"error": "Email already exists"}
    
    for field, value in update_data.items():
        if field != "policy_number":  # policy_number is immutable
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_policyholder(store: dict[str, Any], policyholder_id: str) -> Optional[bool]:
    if policyholder_id not in store["policyholders"]:
        return None
    
    # Check for existing claims
    for claim in store["claims"].values():
        if claim["policyholder_id"] == policyholder_id:
            return False
    
    del store["policyholders"][policyholder_id]
    return True


# Claim functions
def create_claim(store: dict[str, Any], data: ClaimCreate) -> dict:
    # Verify policyholder exists
    if data.policyholder_id not in store["policyholders"]:
        return {"error": "Policyholder not found", "code": 404}
    
    policyholder = store["policyholders"][data.policyholder_id]
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "claim_number": _next_claim_number(store),
        "policyholder_id": data.policyholder_id,
        "policyholder_name": policyholder["full_name"],
        "claim_type": data.claim_type,
        "description": data.description,
        "incident_date": data.incident_date,
        "amount": data.amount,
        "approved_amount": None,
        "status": "submitted",
        "reviewer_notes": None,
        "submitted_at": now,
        "created_at": now,
        "updated_at": now,
    }
    store["claims"][record_id] = record
    return record


def get_claim(store: dict[str, Any], claim_id: str) -> Optional[dict]:
    claim = store["claims"].get(claim_id)
    if claim:
        # Update policyholder_name from current data
        policyholder = store["policyholders"].get(claim["policyholder_id"])
        if policyholder:
            claim["policyholder_name"] = policyholder["full_name"]
    return claim


def get_claims(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    policyholder_id: str = None,
    claim_type: str = None,
    sort_by: str = "submitted_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["claims"].values())
    
    # Update policyholder names
    for item in items:
        policyholder = store["policyholders"].get(item["policyholder_id"])
        if policyholder:
            item["policyholder_name"] = policyholder["full_name"]
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in i.get("claim_number", "").lower() or 
                 search_lower in i.get("description", "").lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if policyholder_id:
        items = [i for i in items if i.get("policyholder_id") == policyholder_id]
    
    if claim_type:
        items = [i for i in items if i.get("claim_type") == claim_type]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_claim(store: dict[str, Any], claim_id: str, data: ClaimUpdate) -> Optional[dict]:
    record = store["claims"].get(claim_id)
    if not record:
        return None
    
    # Only allow updates if status is submitted or under_review
    if record["status"] not in ["submitted", "under_review"]:
        return {"error": "Can only update claims with status 'submitted' or 'under_review'"}
    
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        if field not in ["claim_number", "policyholder_id"]:  # immutable fields
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    
    # Update policyholder_name
    policyholder = store["policyholders"].get(record["policyholder_id"])
    if policyholder:
        record["policyholder_name"] = policyholder["full_name"]
    
    return record


def delete_claim(store: dict[str, Any], claim_id: str) -> Optional[bool]:
    if claim_id not in store["claims"]:
        return None
    
    claim = store["claims"][claim_id]
    if claim["status"] != "submitted":
        return False
    
    # Cascade delete documents
    docs_to_delete = [doc_id for doc_id, doc in store["documents"].items() if doc["claim_id"] == claim_id]
    for doc_id in docs_to_delete:
        del store["documents"][doc_id]
    
    del store["claims"][claim_id]
    return True


def update_claim_status(store: dict[str, Any], claim_id: str, data: ClaimStatusUpdate) -> Optional[dict]:
    record = store["claims"].get(claim_id)
    if not record:
        return None
    
    # If approving, require approved_amount
    if data.status == "approved":
        if data.approved_amount is None:
            return {"error": "approved_amount is required when approving a claim"}
        if data.approved_amount > record["amount"]:
            return {"error": "approved_amount cannot exceed the claim amount"}
    
    record["status"] = data.status
    if data.approved_amount is not None:
        record["approved_amount"] = data.approved_amount
    if data.reviewer_notes is not None:
        record["reviewer_notes"] = data.reviewer_notes
    
    record["updated_at"] = datetime.utcnow()
    
    # Update policyholder_name
    policyholder = store["policyholders"].get(record["policyholder_id"])
    if policyholder:
        record["policyholder_name"] = policyholder["full_name"]
    
    return record


# Document functions
def create_document(store: dict[str, Any], data: DocumentCreate) -> dict:
    # Verify claim exists
    if data.claim_id not in store["claims"]:
        return {"error": "Claim not found", "code": 404}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "claim_id": data.claim_id,
        "file_name": data.file_name,
        "file_url": data.file_url,
        "file_size": data.file_size,
        "document_type": data.document_type,
        "verification_status": "pending",
        "verification_notes": None,
        "created_at": now,
        "updated_at": now,
    }
    store["documents"][record_id] = record
    return record


def get_document(store: dict[str, Any], document_id: str) -> Optional[dict]:
    return store["documents"].get(document_id)


def get_documents(
    store: dict[str, Any],
    claim_id: str = None,
    document_type: str = None,
    verification_status: str = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["documents"].values())
    
    if claim_id:
        items = [i for i in items if i.get("claim_id") == claim_id]
    
    if document_type:
        items = [i for i in items if i.get("document_type") == document_type]
    
    if verification_status:
        items = [i for i in items if i.get("verification_status") == verification_status]
    
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def update_document(store: dict[str, Any], document_id: str, data: DocumentUpdate) -> Optional[dict]:
    record = store["documents"].get(document_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        if field in ["file_name", "document_type"]:
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_document(store: dict[str, Any], document_id: str) -> bool:
    if document_id not in store["documents"]:
        return False
    del store["documents"][document_id]
    return True


def verify_document(store: dict[str, Any], document_id: str, data: DocumentVerification) -> Optional[dict]:
    record = store["documents"].get(document_id)
    if not record:
        return None
    
    # Only pending documents can be verified
    if record["verification_status"] != "pending":
        return {"error": "Only documents with status 'pending' can be verified"}
    
    record["verification_status"] = data.verification_status
    if data.verification_notes is not None:
        record["verification_notes"] = data.verification_notes
    
    record["updated_at"] = datetime.utcnow()
    return record


# Payment functions
def create_payment(store: dict[str, Any], data: PaymentCreate) -> dict:
    # Verify claim exists
    if data.claim_id not in store["claims"]:
        return {"error": "Claim not found", "code": 404}
    
    claim = store["claims"][data.claim_id]
    
    # Verify claim status is approved
    if claim["status"] != "approved":
        return {"error": "Payments can only be created for claims with status 'approved'", "code": 422}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "payment_reference": _next_payment_reference(store),
        "claim_id": data.claim_id,
        "claim_number": claim["claim_number"],
        "amount": data.amount,
        "payment_method": data.payment_method,
        "status": "pending",
        "processed_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["payments"][record_id] = record
    return record


def get_payment(store: dict[str, Any], payment_id: str) -> Optional[dict]:
    payment = store["payments"].get(payment_id)
    if payment:
        # Update claim_number from current data
        claim = store["claims"].get(payment["claim_id"])
        if claim:
            payment["claim_number"] = claim["claim_number"]
    return payment


def get_payments(
    store: dict[str, Any],
    claim_id: str = None,
    status: str = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["payments"].values())
    
    # Update claim_numbers
    for item in items:
        claim = store["claims"].get(item["claim_id"])
        if claim:
            item["claim_number"] = claim["claim_number"]
    
    if claim_id:
        items = [i for i in items if i.get("claim_id") == claim_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


# Dashboard functions
def get_dashboard_summary(store: dict[str, Any]) -> dict:
    policyholders = list(store["policyholders"].values())
    claims = list(store["claims"].values())
    payments = list(store["payments"].values())
    
    total_claimed_amount = sum(c.get("amount", 0) for c in claims)
    total_approved_amount = sum(c.get("approved_amount", 0) or 0 for c in claims if c.get("status") in ["approved", "paid"])
    total_paid_amount = sum(p.get("amount", 0) for p in payments if p.get("status") == "completed")
    pending_payments = sum(1 for p in payments if p.get("status") == "pending")
    
    return {
        "total_policyholders": len(policyholders),
        "total_claims": len(claims),
        "claims_submitted": sum(1 for c in claims if c.get("status") == "submitted"),
        "claims_under_review": sum(1 for c in claims if c.get("status") == "under_review"),
        "claims_approved": sum(1 for c in claims if c.get("status") == "approved"),
        "claims_rejected": sum(1 for c in claims if c.get("status") == "rejected"),
        "claims_paid": sum(1 for c in claims if c.get("status") == "paid"),
        "total_claimed_amount": total_claimed_amount,
        "total_approved_amount": total_approved_amount,
        "total_paid_amount": total_paid_amount,
        "pending_payments": pending_payments,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    
    store = get_store()
    
    if store["policyholders"]:
        return  # Already seeded
    
    # Create policyholders
    from src.schemas import PolicyholderCreate, ClaimCreate, DocumentCreate
    
    ph1 = create_policyholder(store, PolicyholderCreate(
        full_name="John Smith",
        email="john.smith@email.com",
        phone="+1-555-0101",
        address="123 Main Street, New York, NY 10001",
        date_of_birth=date(1985, 3, 15),
        status="active"
    ))
    
    ph2 = create_policyholder(store, PolicyholderCreate(
        full_name="Sarah Johnson",
        email="sarah.johnson@email.com",
        phone="+1-555-0102",
        address="456 Oak Avenue, Los Angeles, CA 90001",
        date_of_birth=date(1990, 7, 22),
        status="active"
    ))
    
    ph3 = create_policyholder(store, PolicyholderCreate(
        full_name="Michael Brown",
        email="michael.brown@email.com",
        phone="+1-555-0103",
        address="789 Pine Road, Chicago, IL 60601",
        date_of_birth=date(1978, 11, 8),
        status="active"
    ))
    
    ph4 = create_policyholder(store, PolicyholderCreate(
        full_name="Emily Davis",
        email="emily.davis@email.com",
        phone="+1-555-0104",
        address="321 Elm Street, Houston, TX 77001",
        date_of_birth=date(1992, 5, 30),
        status="pending_verification"
    ))
    
    # Create claims
    today = date.today()
    
    claim1 = create_claim(store, ClaimCreate(
        policyholder_id=ph1["id"],
        claim_type="medical",
        description="Emergency room visit for acute appendicitis requiring surgery",
        incident_date=today - timedelta(days=14),
        amount=15000.00
    ))
    
    claim2 = create_claim(store, ClaimCreate(
        policyholder_id=ph2["id"],
        claim_type="auto",
        description="Rear-end collision at traffic light, bumper and trunk damage",
        incident_date=today - timedelta(days=7),
        amount=4500.00
    ))
    
    claim3 = create_claim(store, ClaimCreate(
        policyholder_id=ph1["id"],
        claim_type="property",
        description="Water damage from burst pipe in basement",
        incident_date=today - timedelta(days=21),
        amount=8500.00
    ))
    
    claim4 = create_claim(store, ClaimCreate(
        policyholder_id=ph3["id"],
        claim_type="liability",
        description="Slip and fall on property resulting in visitor injury",
        incident_date=today - timedelta(days=30),
        amount=25000.00
    ))
    
    # Update some claim statuses
    from src.schemas import ClaimStatusUpdate
    
    update_claim_status(store, claim3["id"], ClaimStatusUpdate(
        status="approved",
        approved_amount=7500.00,
        reviewer_notes="Approved after inspection confirmed water damage extent"
    ))
    
    update_claim_status(store, claim4["id"], ClaimStatusUpdate(
        status="under_review",
        reviewer_notes="Awaiting additional documentation from claimant"
    ))
    
    # Create documents
    doc1 = create_document(store, DocumentCreate(
        claim_id=claim1["id"],
        file_name="hospital_bill.pdf",
        file_url="https://storage.example.com/docs/hospital_bill.pdf",
        file_size=245678,
        document_type="medical_record"
    ))
    
    doc2 = create_document(store, DocumentCreate(
        claim_id=claim2["id"],
        file_name="accident_photos.zip",
        file_url="https://storage.example.com/docs/accident_photos.zip",
        file_size=5234567,
        document_type="photo"
    ))
    
    doc3 = create_document(store, DocumentCreate(
        claim_id=claim2["id"],
        file_name="police_report_2024.pdf",
        file_url="https://storage.example.com/docs/police_report_2024.pdf",
        file_size=123456,
        document_type="police_report"
    ))
    
    doc4 = create_document(store, DocumentCreate(
        claim_id=claim3["id"],
        file_name="repair_invoice.pdf",
        file_url="https://storage.example.com/docs/repair_invoice.pdf",
        file_size=89012,
        document_type="invoice"
    ))
    
    # Verify some documents
    verify_document(store, doc4["id"], DocumentVerification(
        verification_status="verified",
        verification_notes="Invoice verified with contractor"
    ))
    
    # Create a payment for the approved claim
    from src.schemas import PaymentCreate
    
    payment1 = create_payment(store, PaymentCreate(
        claim_id=claim3["id"],
        amount=7500.00,
        payment_method="bank_transfer"
    ))