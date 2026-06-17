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


# Policyholder functions
def create_policyholder(store: dict[str, Any], data: PolicyholderCreate) -> dict:
    # Check email uniqueness
    for ph in store["policyholders"].values():
        if ph["email"].lower() == data.email.lower():
            return {"error": "Email already exists"}
    # Check policy_number uniqueness
    for ph in store["policyholders"].values():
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
    store["policyholders"][record_id] = record
    return record


def get_policyholders(store: dict[str, Any], search: str = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["policyholders"].values())
    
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
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def get_policyholder(store: dict[str, Any], policyholder_id: str) -> Optional[dict]:
    return store["policyholders"].get(policyholder_id)


def update_policyholder(store: dict[str, Any], policyholder_id: str, data: PolicyholderUpdate) -> Optional[dict]:
    record = store["policyholders"].get(policyholder_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check email uniqueness if changed
    if "email" in update_data and update_data["email"].lower() != record["email"].lower():
        for ph in store["policyholders"].values():
            if ph["id"] != policyholder_id and ph["email"].lower() == update_data["email"].lower():
                return {"error": "Email already exists"}
    
    for field, value in update_data.items():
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
def _next_claim_number(store: dict[str, Any]) -> str:
    count = len(store["claims"])
    return f"CLM-{count + 1:06d}"


def _enrich_claim(store: dict[str, Any], claim: dict) -> dict:
    enriched = claim.copy()
    
    # Add policyholder info
    policyholder = store["policyholders"].get(claim.get("policyholder_id"))
    if policyholder:
        enriched["policyholder_name"] = f"{policyholder['first_name']} {policyholder['last_name']}"
        enriched["policy_number"] = policyholder["policy_number"]
    else:
        enriched["policyholder_name"] = None
        enriched["policy_number"] = None
    
    # Add assigned user info
    if claim.get("assigned_to_id"):
        user = store["users"].get(claim["assigned_to_id"])
        if user:
            enriched["assigned_to_name"] = f"{user['first_name']} {user['last_name']}"
        else:
            enriched["assigned_to_name"] = None
    else:
        enriched["assigned_to_name"] = None
    
    return enriched


def create_claim(store: dict[str, Any], data: ClaimCreate) -> dict:
    # Validate policyholder exists
    if data.policyholder_id not in store["policyholders"]:
        return {"error": "Policyholder not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "claim_number": _next_claim_number(store),
        **data.model_dump(),
        "status": "draft",
        "assigned_to_id": None,
        "created_at": now,
        "updated_at": now,
    }
    store["claims"][record_id] = record
    return _enrich_claim(store, record)


def get_claims(store: dict[str, Any], search: str = None, status: str = None,
               policyholder_id: str = None, assigned_to_id: str = None,
               sort_by: str = "created_at", order: str = "desc",
               page: int = 1, page_size: int = 20) -> dict:
    items = list(store["claims"].values())
    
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
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_claim(store, c) for c in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def get_claim(store: dict[str, Any], claim_id: str) -> Optional[dict]:
    claim = store["claims"].get(claim_id)
    if not claim:
        return None
    return _enrich_claim(store, claim)


def update_claim(store: dict[str, Any], claim_id: str, data: ClaimUpdate) -> Optional[dict]:
    record = store["claims"].get(claim_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_claim(store, record)


def delete_claim(store: dict[str, Any], claim_id: str) -> bool:
    if claim_id not in store["claims"]:
        return False
    
    # Cascade delete assessments
    assessment_ids = [a["id"] for a in store["assessments"].values() if a["claim_id"] == claim_id]
    for aid in assessment_ids:
        del store["assessments"][aid]
    
    # Cascade delete settlements
    settlement_ids = [s["id"] for s in store["settlements"].values() if s["claim_id"] == claim_id]
    for sid in settlement_ids:
        del store["settlements"][sid]
    
    # Cascade delete documents
    document_ids = [d["id"] for d in store["documents"].values() if d["claim_id"] == claim_id]
    for did in document_ids:
        del store["documents"][did]
    
    del store["claims"][claim_id]
    return True


def submit_claim(store: dict[str, Any], claim_id: str) -> dict:
    claim = store["claims"].get(claim_id)
    if not claim:
        return {"error": "Claim not found"}
    
    if claim["status"] != "draft":
        return {"error": "Only draft claims can be submitted"}
    
    claim["status"] = "submitted"
    claim["updated_at"] = datetime.utcnow()
    return _enrich_claim(store, claim)


def assign_claim(store: dict[str, Any], claim_id: str, assigned_to_id: str) -> dict:
    claim = store["claims"].get(claim_id)
    if not claim:
        return {"error": "Claim not found"}
    
    user = store["users"].get(assigned_to_id)
    if not user:
        return {"error": "User not found"}
    
    if user["role"] not in ["claims_processor", "underwriter"]:
        return {"error": "User must be a claims processor or underwriter"}
    
    claim["assigned_to_id"] = assigned_to_id
    claim["status"] = "assigned"
    claim["updated_at"] = datetime.utcnow()
    return _enrich_claim(store, claim)


# Assessment functions
def _enrich_assessment(store: dict[str, Any], assessment: dict) -> dict:
    enriched = assessment.copy()
    
    claim = store["claims"].get(assessment.get("claim_id"))
    if claim:
        enriched["claim_number"] = claim["claim_number"]
    else:
        enriched["claim_number"] = None
    
    if assessment.get("assessor_id"):
        user = store["users"].get(assessment["assessor_id"])
        if user:
            enriched["assessor_name"] = f"{user['first_name']} {user['last_name']}"
        else:
            enriched["assessor_name"] = None
    else:
        enriched["assessor_name"] = None
    
    return enriched


def create_assessment(store: dict[str, Any], data: AssessmentCreate) -> dict:
    if data.claim_id not in store["claims"]:
        return {"error": "Claim not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "assessor_id": None,
        "status": "pending",
        "approval_notes": None,
        "denial_reason": None,
        "created_at": now,
        "updated_at": now,
    }
    store["assessments"][record_id] = record
    return _enrich_assessment(store, record)


def get_assessments(store: dict[str, Any], claim_id: str = None, status: str = None,
                    assessor_id: str = None, sort_by: str = "created_at", order: str = "desc",
                    page: int = 1, page_size: int = 20) -> dict:
    items = list(store["assessments"].values())
    
    if claim_id:
        items = [i for i in items if i.get("claim_id") == claim_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if assessor_id:
        items = [i for i in items if i.get("assessor_id") == assessor_id]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_assessment(store, a) for a in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def get_assessment(store: dict[str, Any], assessment_id: str) -> Optional[dict]:
    assessment = store["assessments"].get(assessment_id)
    if not assessment:
        return None
    return _enrich_assessment(store, assessment)


def update_assessment(store: dict[str, Any], assessment_id: str, data: AssessmentUpdate) -> Optional[dict]:
    record = store["assessments"].get(assessment_id)
    if not record:
        return None
    
    if record["status"] not in ["pending", "in_progress"]:
        return {"error": "Only pending or in-progress assessments can be updated"}
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_assessment(store, record)


def delete_assessment(store: dict[str, Any], assessment_id: str) -> Optional[bool]:
    if assessment_id not in store["assessments"]:
        return None
    
    if store["assessments"][assessment_id]["status"] != "pending":
        return False
    
    del store["assessments"][assessment_id]
    return True


def approve_assessment(store: dict[str, Any], assessment_id: str, approval_notes: str = None) -> dict:
    assessment = store["assessments"].get(assessment_id)
    if not assessment:
        return {"error": "Assessment not found"}
    
    if assessment["status"] != "pending_approval":
        return {"error": "Only pending_approval assessments can be approved"}
    
    assessment["status"] = "approved"
    assessment["approval_notes"] = approval_notes
    assessment["updated_at"] = datetime.utcnow()
    
    # Update claim status
    claim = store["claims"].get(assessment["claim_id"])
    if claim:
        claim["status"] = "approved"
        claim["updated_at"] = datetime.utcnow()
    
    return _enrich_assessment(store, assessment)


def deny_assessment(store: dict[str, Any], assessment_id: str, denial_reason: str) -> dict:
    assessment = store["assessments"].get(assessment_id)
    if not assessment:
        return {"error": "Assessment not found"}
    
    if assessment["status"] != "pending_approval":
        return {"error": "Only pending_approval assessments can be denied"}
    
    assessment["status"] = "denied"
    assessment["denial_reason"] = denial_reason
    assessment["updated_at"] = datetime.utcnow()
    
    # Update claim status
    claim = store["claims"].get(assessment["claim_id"])
    if claim:
        claim["status"] = "denied"
        claim["updated_at"] = datetime.utcnow()
    
    return _enrich_assessment(store, assessment)


# Settlement functions
def _enrich_settlement(store: dict[str, Any], settlement: dict) -> dict:
    enriched = settlement.copy()
    
    claim = store["claims"].get(settlement.get("claim_id"))
    if claim:
        enriched["claim_number"] = claim["claim_number"]
    else:
        enriched["claim_number"] = None
    
    return enriched


def create_settlement(store: dict[str, Any], data: SettlementCreate) -> dict:
    if data.claim_id not in store["claims"]:
        return {"error": "Claim not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "pending",
        "payment_reference": None,
        "paid_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["settlements"][record_id] = record
    return _enrich_settlement(store, record)


def get_settlements(store: dict[str, Any], claim_id: str = None, status: str = None,
                    payment_method: str = None, sort_by: str = "created_at", order: str = "desc",
                    page: int = 1, page_size: int = 20) -> dict:
    items = list(store["settlements"].values())
    
    if claim_id:
        items = [i for i in items if i.get("claim_id") == claim_id]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if payment_method:
        items = [i for i in items if i.get("payment_method") == payment_method]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_settlement(store, s) for s in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def get_settlement(store: dict[str, Any], settlement_id: str) -> Optional[dict]:
    settlement = store["settlements"].get(settlement_id)
    if not settlement:
        return None
    return _enrich_settlement(store, settlement)


def update_settlement(store: dict[str, Any], settlement_id: str, data: SettlementUpdate) -> Optional[dict]:
    record = store["settlements"].get(settlement_id)
    if not record:
        return None
    
    if record["status"] != "pending":
        return {"error": "Only pending settlements can be updated"}
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return _enrich_settlement(store, record)


def delete_settlement(store: dict[str, Any], settlement_id: str) -> Optional[bool]:
    if settlement_id not in store["settlements"]:
        return None
    
    if store["settlements"][settlement_id]["status"] != "pending":
        return False
    
    del store["settlements"][settlement_id]
    return True


def approve_settlement(store: dict[str, Any], settlement_id: str) -> dict:
    settlement = store["settlements"].get(settlement_id)
    if not settlement:
        return {"error": "Settlement not found"}
    
    if settlement["status"] != "pending_approval":
        return {"error": "Only pending_approval settlements can be approved"}
    
    settlement["status"] = "approved"
    settlement["updated_at"] = datetime.utcnow()
    return _enrich_settlement(store, settlement)


def process_settlement_payment(store: dict[str, Any], settlement_id: str) -> dict:
    settlement = store["settlements"].get(settlement_id)
    if not settlement:
        return {"error": "Settlement not found"}
    
    if settlement["status"] != "approved":
        return {"error": "Only approved settlements can have payments processed"}
    
    now = datetime.utcnow()
    settlement["status"] = "paid"
    settlement["payment_reference"] = f"PAY-{str(uuid.uuid4())[:8].upper()}"
    settlement["paid_at"] = now
    settlement["updated_at"] = now
    
    # Update claim status
    claim = store["claims"].get(settlement["claim_id"])
    if claim:
        claim["status"] = "settled"
        claim["updated_at"] = now
    
    return _enrich_settlement(store, settlement)


# Document functions
def _enrich_document(store: dict[str, Any], document: dict) -> dict:
    enriched = document.copy()
    
    if document.get("uploaded_by_id"):
        user = store["users"].get(document["uploaded_by_id"])
        if user:
            enriched["uploaded_by_name"] = f"{user['first_name']} {user['last_name']}"
        else:
            enriched["uploaded_by_name"] = None
    else:
        enriched["uploaded_by_name"] = None
    
    return enriched


def create_document(store: dict[str, Any], data: DocumentCreate) -> dict:
    if data.claim_id not in store["claims"]:
        return {"error": "Claim not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "uploaded_by_id": None,
        "created_at": now,
    }
    store["documents"][record_id] = record
    return _enrich_document(store, record)


def get_documents(store: dict[str, Any], claim_id: str = None, document_type: str = None,
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store["documents"].values())
    
    if claim_id:
        items = [i for i in items if i.get("claim_id") == claim_id]
    
    if document_type:
        items = [i for i in items if i.get("document_type") == document_type]
    
    items.sort(key=lambda i: i.get("created_at") or datetime.min, reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_document(store, d) for d in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def get_document(store: dict[str, Any], document_id: str) -> Optional[dict]:
    document = store["documents"].get(document_id)
    if not document:
        return None
    return _enrich_document(store, document)


def delete_document(store: dict[str, Any], document_id: str) -> bool:
    if document_id not in store["documents"]:
        return False
    del store["documents"][document_id]
    return True


# User functions
def create_user(store: dict[str, Any], data: UserCreate) -> dict:
    # Check email uniqueness
    for user in store["users"].values():
        if user["email"].lower() == data.email.lower():
            return {"error": "Email already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        **data.model_dump(),
        "is_active": True,
        "created_at": now,
        "updated_at": now,
    }
    store["users"][record_id] = record
    return record


def get_users(store: dict[str, Any], search: str = None, role: str = None,
              is_active: bool = None, page: int = 1, page_size: int = 20) -> dict:
    items = list(store["users"].values())
    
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
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    return store["users"].get(user_id)


def update_user(store: dict[str, Any], user_id: str, data: UserUpdate) -> Optional[dict]:
    record = store["users"].get(user_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_user(store: dict[str, Any], user_id: str) -> bool:
    if user_id not in store["users"]:
        return False
    
    # Soft delete
    store["users"][user_id]["is_active"] = False
    store["users"][user_id]["updated_at"] = datetime.utcnow()
    return True


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    claims = list(store["claims"].values())
    assessments = list(store["assessments"].values())
    settlements = list(store["settlements"].values())
    
    total_claims = len(claims)
    
    claims_by_status = {}
    for claim in claims:
        status = claim.get("status", "unknown")
        claims_by_status[status] = claims_by_status.get(status, 0) + 1
    
    pending_assessments = sum(1 for a in assessments if a.get("status") in ["pending", "in_progress", "pending_approval"])
    
    pending_settlements = sum(1 for s in settlements if s.get("status") in ["pending", "in_progress", "pending_approval", "approved"])
    
    total_reserved_amount = sum(a.get("reserve_amount", 0) for a in assessments)
    
    total_paid_amount = sum(s.get("settlement_amount", 0) for s in settlements if s.get("status") == "paid")
    
    return {
        "total_claims": total_claims,
        "claims_by_status": claims_by_status,
        "pending_assessments": pending_assessments,
        "pending_settlements": pending_settlements,
        "total_reserved_amount": total_reserved_amount,
        "total_paid_amount": total_paid_amount
    }


# Seed data function
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store["users"]:
        return  # Already seeded
    
    # Create users
    user1_id = str(uuid.uuid4())
    user2_id = str(uuid.uuid4())
    user3_id = str(uuid.uuid4())
    user4_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    store["users"][user1_id] = {
        "id": user1_id,
        "email": "john.smith@insurance.com",
        "first_name": "John",
        "last_name": "Smith",
        "role": "claims_processor",
        "phone": "555-0101",
        "is_active": True,
        "created_at": now,
        "updated_at": now
    }
    
    store["users"][user2_id] = {
        "id": user2_id,
        "email": "sarah.jones@insurance.com",
        "first_name": "Sarah",
        "last_name": "Jones",
        "role": "underwriter",
        "phone": "555-0102",
        "is_active": True,
        "created_at": now,
        "updated_at": now
    }
    
    store["users"][user3_id] = {
        "id": user3_id,
        "email": "mike.wilson@insurance.com",
        "first_name": "Mike",
        "last_name": "Wilson",
        "role": "settlement_specialist",
        "phone": "555-0103",
        "is_active": True,
        "created_at": now,
        "updated_at": now
    }
    
    store["users"][user4_id] = {
        "id": user4_id,
        "email": "lisa.brown@insurance.com",
        "first_name": "Lisa",
        "last_name": "Brown",
        "role": "finance",
        "phone": "555-0104",
        "is_active": True,
        "created_at": now,
        "updated_at": now
    }
    
    # Create policyholders
    ph1_id = str(uuid.uuid4())
    ph2_id = str(uuid.uuid4())
    ph3_id = str(uuid.uuid4())
    
    store["policyholders"][ph1_id] = {
        "id": ph1_id,
        "first_name": "Robert",
        "last_name": "Johnson",
        "email": "robert.johnson@email.com",
        "phone": "555-1001",
        "policy_number": "POL-2024-001",
        "address": "123 Main Street, Springfield, IL 62701",
        "created_at": now,
        "updated_at": now
    }
    
    store["policyholders"][ph2_id] = {
        "id": ph2_id,
        "first_name": "Emily",
        "last_name": "Davis",
        "email": "emily.davis@email.com",
        "phone": "555-1002",
        "policy_number": "POL-2024-002",
        "address": "456 Oak Avenue, Chicago, IL 60601",
        "created_at": now,
        "updated_at": now
    }
    
    store["policyholders"][ph3_id] = {
        "id": ph3_id,
        "first_name": "Michael",
        "last_name": "Thompson",
        "email": "michael.thompson@email.com",
        "phone": "555-1003",
        "policy_number": "POL-2024-003",
        "address": "789 Elm Street, Naperville, IL 60540",
        "created_at": now,
        "updated_at": now
    }
    
    # Create claims
    claim1_id = str(uuid.uuid4())
    claim2_id = str(uuid.uuid4())
    claim3_id = str(uuid.uuid4())
    claim4_id = str(uuid.uuid4())
    
    today = date.today()
    
    store["claims"][claim1_id] = {
        "id": claim1_id,
        "claim_number": "CLM-000001",
        "policyholder_id": ph1_id,
        "loss_date": today - timedelta(days=10),
        "loss_type": "auto",
        "loss_description": "Rear-end collision at intersection of Main St and 5th Ave. Other driver ran red light.",
        "loss_location": "Main St & 5th Ave, Springfield, IL",
        "estimated_amount": 8500.00,
        "status": "in_review",
        "assigned_to_id": user1_id,
        "created_at": now - timedelta(days=9),
        "updated_at": now
    }
    
    store["claims"][claim2_id] = {
        "id": claim2_id,
        "claim_number": "CLM-000002",
        "policyholder_id": ph2_id,
        "loss_date": today - timedelta(days=5),
        "loss_type": "property",
        "loss_description": "Water damage from burst pipe in basement. Flooring and drywall affected.",
        "loss_location": "456 Oak Avenue, Chicago, IL 60601",
        "estimated_amount": 15000.00,
        "status": "submitted",
        "assigned_to_id": None,
        "created_at": now - timedelta(days=4),
        "updated_at": now
    }
    
    store["claims"][claim3_id] = {
        "id": claim3_id,
        "claim_number": "CLM-000003",
        "policyholder_id": ph3_id,
        "loss_date": today - timedelta(days=30),
        "loss_type": "liability",
        "loss_description": "Slip and fall incident on property. Visitor sustained minor injuries.",
        "loss_location": "789 Elm Street, Naperville, IL 60540",
        "estimated_amount": 25000.00,
        "status": "approved",
        "assigned_to_id": user2_id,
        "created_at": now - timedelta(days=28),
        "updated_at": now
    }
    
    store["claims"][claim4_id] = {
        "id": claim4_id,
        "claim_number": "CLM-000004",
        "policyholder_id": ph1_id,
        "loss_date": today - timedelta(days=2),
        "loss_type": "auto",
        "loss_description": "Hail damage to vehicle during severe thunderstorm.",
        "loss_location": "Parking lot, Springfield Mall, IL",
        "estimated_amount": 3500.00,
        "status": "draft",
        "assigned_to_id": None,
        "created_at": now - timedelta(days=1),
        "updated_at": now
    }
    
    # Create assessments
    assessment1_id = str(uuid.uuid4())
    assessment2_id = str(uuid.uuid4())
    
    store["assessments"][assessment1_id] = {
        "id": assessment1_id,
        "claim_id": claim1_id,
        "assessor_id": user1_id,
        "damage_description": "Rear bumper replacement required. Frame damage confirmed. Paint work needed on trunk.",
        "reserve_amount": 9200.00,
        "recommended_amount": 8750.00,
        "assessment_notes": "Vehicle is repairable. Recommend authorized body shop for repairs.",
        "status": "pending_approval",
        "approval_notes": None,
        "denial_reason": None,
        "created_at": now - timedelta(days=5),
        "updated_at": now
    }
    
    store["assessments"][assessment2_id] = {
        "id": assessment2_id,
        "claim_id": claim3_id,
        "assessor_id": user2_id,
        "damage_description": "Medical expenses for visitor. Physical therapy recommended.",
        "reserve_amount": 28000.00,
        "recommended_amount": 22000.00,
        "assessment_notes": "Settlement recommended to avoid litigation costs.",
        "status": "approved",
        "approval_notes": "Approved for settlement. Proceed with payment.",
        "denial_reason": None,
        "created_at": now - timedelta(days=20),
        "updated_at": now
    }
    
    # Create settlements
    settlement1_id = str(uuid.uuid4())
    
    store["settlements"][settlement1_id] = {
        "id": settlement1_id,
        "claim_id": claim3_id,
        "settlement_amount": 22000.00,
        "payment_method": "ach",
        "payee_name": "Michael Thompson",
        "settlement_notes": "Final settlement for liability claim. Includes medical expenses and compensation.",
        "status": "approved",
        "payment_reference": None,
        "paid_at": None,
        "created_at": now - timedelta(days=10),
        "updated_at": now
    }
    
    # Create documents
    doc1_id = str(uuid.uuid4())
    doc2_id = str(uuid.uuid4())
    doc3_id = str(uuid.uuid4())
    
    store["documents"][doc1_id] = {
        "id": doc1_id,
        "claim_id": claim1_id,
        "file_name": "accident_photo_front.jpg",
        "document_type": "photo",
        "file_url": "https://storage.example.com/claims/clm-000001/accident_photo_front.jpg",
        "file_size": 2450000,
        "description": "Front view of vehicle damage",
        "uploaded_by_id": user1_id,
        "created_at": now - timedelta(days=8)
    }
    
    store["documents"][doc2_id] = {
        "id": doc2_id,
        "claim_id": claim1_id,
        "file_name": "police_report_2024.pdf",
        "document_type": "police_report",
        "file_url": "https://storage.example.com/claims/clm-000001/police_report_2024.pdf",
        "file_size": 185000,
        "description": "Official police report for the accident",
        "uploaded_by_id": user1_id,
        "created_at": now - timedelta(days=8)
    }
    
    store["documents"][doc3_id] = {
        "id": doc3_id,
        "claim_id": claim3_id,
        "file_name": "medical_records.pdf",
        "document_type": "medical_record",
        "file_url": "https://storage.example.com/claims/clm-000003/medical_records.pdf",
        "file_size": 520000,
        "description": "Medical records for injury treatment",
        "uploaded_by_id": user2_id,
        "created_at": now - timedelta(days=25)
    }