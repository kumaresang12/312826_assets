import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import (
    PolicyholderCreate, PolicyholderUpdate,
    ClaimCreate, ClaimUpdate,
    AssessmentCreate, AssessmentUpdate,
    SettlementCreate, SettlementUpdate,
    DocumentCreate,
    UserCreate, UserUpdate
)

# Collection names
POLICYHOLDERS = "policyholders"
CLAIMS = "claims"
ASSESSMENTS = "assessments"
SETTLEMENTS = "settlements"
DOCUMENTS = "documents"
USERS = "users"

# Claim number counter
_claim_counter = 0


def _next_claim_number(store: dict[str, Any]) -> str:
    global _claim_counter
    _claim_counter = len(store[CLAIMS]) + 1
    return f"CLM-{_claim_counter:06d}"


# Policyholder functions
def create_policyholder(store: dict[str, Any], data: PolicyholderCreate) -> dict:
    # Check for duplicate email
    for ph in store[POLICYHOLDERS].values():
        if ph["email"].lower() == data.email.lower():
            return {"error": "Email already exists"}
        if ph["policy_number"] == data.policy_number:
            return {"error": "Policy number already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
        "updated_at": now,
    }
    store[POLICYHOLDERS][record_id] = record
    return record


def get_policyholders(store: dict[str, Any], search: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[POLICYHOLDERS].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in i.get("first_name", "").lower() or
                 search_lower in i.get("last_name", "").lower() or
                 search_lower in i.get("policy_number", "").lower()]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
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


def get_policyholder(store: dict[str, Any], policyholder_id: str) -> Optional[dict]:
    return store[POLICYHOLDERS].get(policyholder_id)


def update_policyholder(store: dict[str, Any], policyholder_id: str, data: PolicyholderUpdate) -> Optional[dict]:
    record = store[POLICYHOLDERS].get(policyholder_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check for email conflict
    if "email" in update_data:
        for ph in store[POLICYHOLDERS].values():
            if ph["id"] != policyholder_id and ph["email"].lower() == update_data["email"].lower():
                return {"error": "Email already exists"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_policyholder(store: dict[str, Any], policyholder_id: str) -> Optional[Any]:
    if policyholder_id not in store[POLICYHOLDERS]:
        return None
    
    # Check if policyholder has claims
    for claim in store[CLAIMS].values():
        if claim["policyholder_id"] == policyholder_id:
            return {"error": "Cannot delete policyholder with associated claims"}
    
    del store[POLICYHOLDERS][policyholder_id]
    return True


# Claim functions
def _get_policyholder_name(store: dict[str, Any], policyholder_id: str) -> Optional[str]:
    ph = store[POLICYHOLDERS].get(policyholder_id)
    if ph:
        return f"{ph['first_name']} {ph['last_name']}"
    return None


def _get_user_name(store: dict[str, Any], user_id: str) -> Optional[str]:
    user = store[USERS].get(user_id)
    if user:
        return f"{user['first_name']} {user['last_name']}"
    return None


def _enrich_claim(store: dict[str, Any], claim: dict) -> dict:
    claim["policyholder_name"] = _get_policyholder_name(store, claim["policyholder_id"])
    if claim.get("assigned_to_id"):
        claim["assigned_to_name"] = _get_user_name(store, claim["assigned_to_id"])
    else:
        claim["assigned_to_name"] = None
    return claim


def create_claim(store: dict[str, Any], data: ClaimCreate) -> dict:
    # Validate policyholder exists
    if data.policyholder_id not in store[POLICYHOLDERS]:
        return {"error": "Policyholder not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    claim_number = _next_claim_number(store)
    
    record = {
        "id": record_id,
        "claim_number": claim_number,
        "policyholder_id": data.policyholder_id,
        "claim_type": data.claim_type,
        "status": "submitted",
        "loss_date": data.loss_date,
        "loss_description": data.loss_description,
        "loss_amount": data.loss_amount,
        "loss_location": data.loss_location,
        "assigned_to_id": None,
        "notes": None,
        "created_at": now,
        "updated_at": now,
    }
    store[CLAIMS][record_id] = record
    return _enrich_claim(store, record)


def get_claims(store: dict[str, Any], search: str = None, status: str = None, 
               policyholder_id: str = None, assigned_to_id: str = None,
               claim_type: str = None, sort_by: str = "created_at", 
               order: str = "desc", page: int = 1, page_size: int = 20) -> dict:
    items = list(store[CLAIMS].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in i.get("claim_number", "").lower() or
                 search_lower in i.get("loss_description", "").lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if policyholder_id:
        items = [i for i in items if i.get("policyholder_id") == policyholder_id]
    
    if assigned_to_id:
        items = [i for i in items if i.get("assigned_to_id") == assigned_to_id]
    
    if claim_type:
        items = [i for i in items if i.get("claim_type") == claim_type]
    
    # Sort
    reverse = (order == "desc")
    if sort_by == "loss_amount":
        items.sort(key=lambda i: i.get(sort_by) or 0, reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_claim(store, dict(c)) for c in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_claim(store: dict[str, Any], claim_id: str) -> Optional[dict]:
    claim = store[CLAIMS].get(claim_id)
    if claim:
        return _enrich_claim(store, dict(claim))
    return None


def update_claim(store: dict[str, Any], claim_id: str, data: ClaimUpdate) -> Optional[dict]:
    record = store[CLAIMS].get(claim_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_claim(store, record)


def delete_claim(store: dict[str, Any], claim_id: str) -> Optional[Any]:
    claim = store[CLAIMS].get(claim_id)
    if not claim:
        return None
    
    if claim["status"] != "draft":
        return {"error": "Only draft claims can be deleted"}
    
    # Delete associated documents
    doc_ids_to_delete = [doc_id for doc_id, doc in store[DOCUMENTS].items() if doc["claim_id"] == claim_id]
    for doc_id in doc_ids_to_delete:
        del store[DOCUMENTS][doc_id]
    
    del store[CLAIMS][claim_id]
    return True


def assign_claim(store: dict[str, Any], claim_id: str, assigned_to_id: str) -> Optional[Any]:
    claim = store[CLAIMS].get(claim_id)
    if not claim:
        return None
    
    user = store[USERS].get(assigned_to_id)
    if not user:
        return {"error": "User not found"}
    
    if user["role"] not in ["claims_processor", "underwriter"]:
        return {"error": "User must be a claims processor or underwriter"}
    
    claim["assigned_to_id"] = assigned_to_id
    claim["status"] = "assigned"
    claim["updated_at"] = datetime.utcnow()
    return _enrich_claim(store, claim)


VALID_STATUS_TRANSITIONS = {
    "draft": ["submitted"],
    "submitted": ["assigned", "draft"],
    "assigned": ["in_review"],
    "in_review": ["pending_approval"],
    "pending_approval": ["approved", "denied"],
    "approved": ["settled"],
    "denied": ["closed"],
    "settled": ["closed"],
    "closed": []
}


def update_claim_status(store: dict[str, Any], claim_id: str, status: str, notes: str = None) -> Optional[Any]:
    claim = store[CLAIMS].get(claim_id)
    if not claim:
        return None
    
    current_status = claim["status"]
    if status not in VALID_STATUS_TRANSITIONS.get(current_status, []):
        return {"error": f"Invalid status transition from {current_status} to {status}"}
    
    claim["status"] = status
    if notes:
        claim["notes"] = notes
    claim["updated_at"] = datetime.utcnow()
    return _enrich_claim(store, claim)


# Assessment functions
def _get_claim_number(store: dict[str, Any], claim_id: str) -> Optional[str]:
    claim = store[CLAIMS].get(claim_id)
    if claim:
        return claim["claim_number"]
    return None


def _enrich_assessment(store: dict[str, Any], assessment: dict) -> dict:
    assessment["claim_number"] = _get_claim_number(store, assessment["claim_id"])
    return assessment


def create_assessment(store: dict[str, Any], data: AssessmentCreate) -> dict:
    # Validate claim exists
    if data.claim_id not in store[CLAIMS]:
        return {"error": "Claim not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "claim_id": data.claim_id,
        "status": "pending",
        "damage_description": data.damage_description,
        "estimated_repair_cost": data.estimated_repair_cost,
        "reserve_amount": data.reserve_amount,
        "liability_percentage": data.liability_percentage,
        "adjuster_notes": data.adjuster_notes,
        "approval_notes": None,
        "rejection_reason": None,
        "created_at": now,
        "updated_at": now,
    }
    store[ASSESSMENTS][record_id] = record
    return _enrich_assessment(store, record)


def get_assessments(store: dict[str, Any], claim_id: str = None, status: str = None,
                    page: int = 1, page_size: int = 20) -> dict:
    items = list(store[ASSESSMENTS].values())
    
    if claim_id:
        items = [i for i in items if i.get("claim_id") == claim_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_assessment(store, dict(a)) for a in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_assessment(store: dict[str, Any], assessment_id: str) -> Optional[dict]:
    assessment = store[ASSESSMENTS].get(assessment_id)
    if assessment:
        return _enrich_assessment(store, dict(assessment))
    return None


def update_assessment(store: dict[str, Any], assessment_id: str, data: AssessmentUpdate) -> Optional[Any]:
    record = store[ASSESSMENTS].get(assessment_id)
    if not record:
        return None
    
    if record["status"] not in ["pending", "in_progress"]:
        return {"error": "Can only update assessments in pending or in_progress status"}
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_assessment(store, record)


def delete_assessment(store: dict[str, Any], assessment_id: str) -> Optional[Any]:
    assessment = store[ASSESSMENTS].get(assessment_id)
    if not assessment:
        return None
    
    if assessment["status"] != "pending":
        return {"error": "Only pending assessments can be deleted"}
    
    del store[ASSESSMENTS][assessment_id]
    return True


def approve_assessment(store: dict[str, Any], assessment_id: str, approval_notes: str = None) -> Optional[Any]:
    assessment = store[ASSESSMENTS].get(assessment_id)
    if not assessment:
        return None
    
    if assessment["status"] != "completed":
        return {"error": "Can only approve completed assessments"}
    
    assessment["status"] = "approved"
    assessment["approval_notes"] = approval_notes
    assessment["updated_at"] = datetime.utcnow()
    
    # Update claim status to approved
    claim = store[CLAIMS].get(assessment["claim_id"])
    if claim:
        claim["status"] = "approved"
        claim["updated_at"] = datetime.utcnow()
    
    return _enrich_assessment(store, assessment)


def reject_assessment(store: dict[str, Any], assessment_id: str, rejection_reason: str) -> Optional[Any]:
    assessment = store[ASSESSMENTS].get(assessment_id)
    if not assessment:
        return None
    
    if assessment["status"] not in ["pending", "in_progress", "completed"]:
        return {"error": "Cannot reject assessment in current status"}
    
    assessment["status"] = "rejected"
    assessment["rejection_reason"] = rejection_reason
    assessment["updated_at"] = datetime.utcnow()
    
    # Update claim status to denied
    claim = store[CLAIMS].get(assessment["claim_id"])
    if claim:
        claim["status"] = "denied"
        claim["updated_at"] = datetime.utcnow()
    
    return _enrich_assessment(store, assessment)


# Settlement functions
def _enrich_settlement(store: dict[str, Any], settlement: dict) -> dict:
    settlement["claim_number"] = _get_claim_number(store, settlement["claim_id"])
    return settlement


def create_settlement(store: dict[str, Any], data: SettlementCreate) -> dict:
    # Validate claim exists
    claim = store[CLAIMS].get(data.claim_id)
    if not claim:
        return {"error": "Claim not found"}
    
    if claim["status"] != "approved":
        return {"error": "Can only create settlements for approved claims"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "claim_id": data.claim_id,
        "status": "pending",
        "settlement_amount": data.settlement_amount,
        "payee_name": data.payee_name,
        "payment_method": data.payment_method,
        "payment_reference": None,
        "payment_date": None,
        "approval_notes": None,
        "notes": data.notes,
        "created_at": now,
        "updated_at": now,
    }
    store[SETTLEMENTS][record_id] = record
    return _enrich_settlement(store, record)


def get_settlements(store: dict[str, Any], claim_id: str = None, status: str = None,
                    page: int = 1, page_size: int = 20) -> dict:
    items = list(store[SETTLEMENTS].values())
    
    if claim_id:
        items = [i for i in items if i.get("claim_id") == claim_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_settlement(store, dict(s)) for s in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_settlement(store: dict[str, Any], settlement_id: str) -> Optional[dict]:
    settlement = store[SETTLEMENTS].get(settlement_id)
    if settlement:
        return _enrich_settlement(store, dict(settlement))
    return None


def update_settlement(store: dict[str, Any], settlement_id: str, data: SettlementUpdate) -> Optional[Any]:
    record = store[SETTLEMENTS].get(settlement_id)
    if not record:
        return None
    
    if record["status"] != "pending":
        return {"error": "Can only update pending settlements"}
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_settlement(store, record)


def delete_settlement(store: dict[str, Any], settlement_id: str) -> Optional[Any]:
    settlement = store[SETTLEMENTS].get(settlement_id)
    if not settlement:
        return None
    
    if settlement["status"] != "pending":
        return {"error": "Only pending settlements can be deleted"}
    
    del store[SETTLEMENTS][settlement_id]
    return True


def approve_settlement(store: dict[str, Any], settlement_id: str, approval_notes: str = None) -> Optional[Any]:
    settlement = store[SETTLEMENTS].get(settlement_id)
    if not settlement:
        return None
    
    if settlement["status"] != "pending":
        return {"error": "Can only approve pending settlements"}
    
    settlement["status"] = "approved"
    settlement["approval_notes"] = approval_notes
    settlement["updated_at"] = datetime.utcnow()
    return _enrich_settlement(store, settlement)


def process_settlement_payment(store: dict[str, Any], settlement_id: str, 
                               payment_method: str, payment_reference: str = None) -> Optional[Any]:
    settlement = store[SETTLEMENTS].get(settlement_id)
    if not settlement:
        return None
    
    if settlement["status"] != "approved":
        return {"error": "Can only process payment for approved settlements"}
    
    settlement["status"] = "paid"
    settlement["payment_method"] = payment_method
    settlement["payment_reference"] = payment_reference
    settlement["payment_date"] = datetime.utcnow()
    settlement["updated_at"] = datetime.utcnow()
    
    # Update claim status to settled
    claim = store[CLAIMS].get(settlement["claim_id"])
    if claim:
        claim["status"] = "settled"
        claim["updated_at"] = datetime.utcnow()
    
    return _enrich_settlement(store, settlement)


# Document functions
def create_document(store: dict[str, Any], data: DocumentCreate) -> dict:
    # Validate claim exists
    if data.claim_id not in store[CLAIMS]:
        return {"error": "Claim not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "claim_id": data.claim_id,
        "file_name": data.file_name,
        "document_type": data.document_type,
        "file_url": data.file_url,
        "file_size": data.file_size,
        "description": data.description,
        "created_at": now,
    }
    store[DOCUMENTS][record_id] = record
    return record


def get_documents(store: dict[str, Any], claim_id: str = None, document_type: str = None,
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store[DOCUMENTS].values())
    
    if claim_id:
        items = [i for i in items if i.get("claim_id") == claim_id]
    
    if document_type:
        items = [i for i in items if i.get("document_type") == document_type]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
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


def get_document(store: dict[str, Any], document_id: str) -> Optional[dict]:
    return store[DOCUMENTS].get(document_id)


def delete_document(store: dict[str, Any], document_id: str) -> bool:
    if document_id not in store[DOCUMENTS]:
        return False
    del store[DOCUMENTS][document_id]
    return True


# User functions
def create_user(store: dict[str, Any], data: UserCreate) -> dict:
    # Check for duplicate email
    for user in store[USERS].values():
        if user["email"].lower() == data.email.lower():
            return {"error": "Email already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "email": data.email,
        "first_name": data.first_name,
        "last_name": data.last_name,
        "role": data.role,
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    store[USERS][record_id] = record
    return record


def get_users(store: dict[str, Any], search: str = None, role: str = None,
              is_active: bool = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store[USERS].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in i.get("email", "").lower() or
                 search_lower in i.get("first_name", "").lower() or
                 search_lower in i.get("last_name", "").lower()]
    
    if role:
        items = [i for i in items if i.get("role") == role]
    
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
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


def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    return store[USERS].get(user_id)


def update_user(store: dict[str, Any], user_id: str, data: UserUpdate) -> Optional[dict]:
    record = store[USERS].get(user_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_user(store: dict[str, Any], user_id: str) -> Optional[Any]:
    user = store[USERS].get(user_id)
    if not user:
        return None
    
    # Check if user has assigned claims
    for claim in store[CLAIMS].values():
        if claim.get("assigned_to_id") == user_id:
            return {"error": "Cannot delete user with assigned claims. Deactivate instead."}
    
    del store[USERS][user_id]
    return True


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    claims = list(store[CLAIMS].values())
    settlements = list(store[SETTLEMENTS].values())
    
    total_claims = len(claims)
    pending_claims = sum(1 for c in claims if c["status"] in ["submitted", "assigned", "in_review", "pending_approval"])
    approved_claims = sum(1 for c in claims if c["status"] == "approved")
    
    total_settlements = len(settlements)
    pending_settlements = sum(1 for s in settlements if s["status"] == "pending")
    total_paid_amount = sum(s["settlement_amount"] for s in settlements if s["status"] == "paid")
    
    # Claims by type
    claims_by_type = {}
    for claim in claims:
        ct = claim["claim_type"]
        claims_by_type[ct] = claims_by_type.get(ct, 0) + 1
    
    claims_by_type_list = [{"claim_type": k, "count": v} for k, v in claims_by_type.items()]
    
    # Claims by status
    claims_by_status = {}
    for claim in claims:
        st = claim["status"]
        claims_by_status[st] = claims_by_status.get(st, 0) + 1
    
    claims_by_status_list = [{"status": k, "count": v} for k, v in claims_by_status.items()]
    
    return {
        "total_claims": total_claims,
        "pending_claims": pending_claims,
        "approved_claims": approved_claims,
        "total_settlements": total_settlements,
        "pending_settlements": pending_settlements,
        "total_paid_amount": total_paid_amount,
        "claims_by_type": claims_by_type_list,
        "claims_by_status": claims_by_status_list
    }


# Seed data function
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store[POLICYHOLDERS]:
        return  # Already seeded
    
    # Create users
    user1 = create_user(store, UserCreate(
        email="john.processor@insurance.com",
        first_name="John",
        last_name="Processor",
        role="claims_processor"
    ))
    
    user2 = create_user(store, UserCreate(
        email="mary.underwriter@insurance.com",
        first_name="Mary",
        last_name="Underwriter",
        role="underwriter"
    ))
    
    user3 = create_user(store, UserCreate(
        email="bob.settlement@insurance.com",
        first_name="Bob",
        last_name="Settlement",
        role="settlement_specialist"
    ))
    
    user4 = create_user(store, UserCreate(
        email="alice.finance@insurance.com",
        first_name="Alice",
        last_name="Finance",
        role="finance"
    ))
    
    # Create policyholders
    ph1 = create_policyholder(store, PolicyholderCreate(
        first_name="Michael",
        last_name="Johnson",
        email="michael.johnson@email.com",
        phone="555-0101",
        policy_number="POL-2024-001",
        address="123 Main Street, Springfield, IL 62701"
    ))
    
    ph2 = create_policyholder(store, PolicyholderCreate(
        first_name="Sarah",
        last_name="Williams",
        email="sarah.williams@email.com",
        phone="555-0102",
        policy_number="POL-2024-002",
        address="456 Oak Avenue, Chicago, IL 60601"
    ))
    
    ph3 = create_policyholder(store, PolicyholderCreate(
        first_name="David",
        last_name="Brown",
        email="david.brown@email.com",
        phone="555-0103",
        policy_number="POL-2024-003",
        address="789 Pine Road, Boston, MA 02101"
    ))
    
    ph4 = create_policyholder(store, PolicyholderCreate(
        first_name="Emily",
        last_name="Davis",
        email="emily.davis@email.com",
        phone="555-0104",
        policy_number="POL-2024-004",
        address="321 Elm Street, Austin, TX 78701"
    ))
    
    # Create claims
    today = date.today()
    
    claim1 = create_claim(store, ClaimCreate(
        policyholder_id=ph1["id"],
        claim_type="auto",
        loss_date=today - timedelta(days=5),
        loss_description="Rear-end collision at traffic light intersection. Other driver admitted fault. Damage to front bumper and hood.",
        loss_amount=8500.00,
        loss_location="Main St & Oak Ave, Springfield, IL"
    ))
    
    claim2 = create_claim(store, ClaimCreate(
        policyholder_id=ph2["id"],
        claim_type="property",
        loss_date=today - timedelta(days=10),
        loss_description="Water damage to basement due to burst pipe during cold weather. Affected flooring, drywall, and stored items.",
        loss_amount=15000.00,
        loss_location="456 Oak Avenue, Chicago, IL"
    ))
    
    claim3 = create_claim(store, ClaimCreate(
        policyholder_id=ph3["id"],
        claim_type="liability",
        loss_date=today - timedelta(days=3),
        loss_description="Slip and fall incident on property. Visitor sustained minor injuries on icy walkway.",
        loss_amount=5000.00,
        loss_location="789 Pine Road, Boston, MA"
    ))
    
    claim4 = create_claim(store, ClaimCreate(
        policyholder_id=ph4["id"],
        claim_type="health",
        loss_date=today - timedelta(days=7),
        loss_description="Emergency room visit for broken arm after fall. Required X-rays and cast application.",
        loss_amount=3500.00,
        loss_location="Austin General Hospital, Austin, TX"
    ))
    
    # Assign some claims
    if isinstance(user1, dict) and "id" in user1:
        assign_claim(store, claim1["id"], user1["id"])
    
    if isinstance(user2, dict) and "id" in user2:
        assign_claim(store, claim2["id"], user2["id"])
    
    # Create assessments for assigned claims
    assessment1 = create_assessment(store, AssessmentCreate(
        claim_id=claim1["id"],
        damage_description="Front bumper severely damaged, hood dented. Paint scratches on fenders.",
        estimated_repair_cost=7800.00,
        reserve_amount=9000.00,
        liability_percentage=100,
        adjuster_notes="Clear liability on other party. Recommend full coverage."
    ))
    
    assessment2 = create_assessment(store, AssessmentCreate(
        claim_id=claim2["id"],
        damage_description="Basement flooring needs complete replacement. Drywall water damage on lower 2 feet of walls. Several stored boxes destroyed.",
        estimated_repair_cost=14200.00,
        reserve_amount=16000.00,
        liability_percentage=100,
        adjuster_notes="Covered under homeowner policy. No deductible applies for pipe burst."
    ))
    
    # Create documents
    create_document(store, DocumentCreate(
        claim_id=claim1["id"],
        file_name="accident_photo_1.jpg",
        document_type="photo",
        file_url="https://storage.example.com/claims/claim1/accident_photo_1.jpg",
        file_size=2500000,
        description="Front view of vehicle damage"
    ))
    
    create_document(store, DocumentCreate(
        claim_id=claim1["id"],
        file_name="police_report.pdf",
        document_type="police_report",
        file_url="https://storage.example.com/claims/claim1/police_report.pdf",
        file_size=150000,
        description="Official police report from accident scene"
    ))
    
    create_document(store, DocumentCreate(
        claim_id=claim2["id"],
        file_name="water_damage_1.jpg",
        document_type="photo",
        file_url="https://storage.example.com/claims/claim2/water_damage_1.jpg",
        file_size=3200000,
        description="Basement water damage overview"
    ))
    
    create_document(store, DocumentCreate(
        claim_id=claim2["id"],
        file_name="repair_estimate.pdf",
        document_type="invoice",
        file_url="https://storage.example.com/claims/claim2/repair_estimate.pdf",
        file_size=180000,
        description="Contractor repair estimate"
    ))
    
    create_document(store, DocumentCreate(
        claim_id=claim4["id"],
        file_name="medical_records.pdf",
        document_type="medical_record",
        file_url="https://storage.example.com/claims/claim4/medical_records.pdf",
        file_size=450000,
        description="Emergency room visit records"
    ))