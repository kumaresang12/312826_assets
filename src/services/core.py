import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional
from src.schemas import (
    PolicyholderCreate, PolicyholderUpdate,
    ClaimCreate, ClaimUpdate,
    AssessmentCreate, AssessmentUpdate,
    DocumentCreate,
    SettlementCreate, SettlementUpdate,
    UserCreate, UserUpdate
)
from src.database import get_store


# Helper function to generate claim numbers
def _next_claim_number(store: dict[str, Any]) -> str:
    count = len(store["claims"])
    return f"CLM-{count + 1:06d}"


def _get_policyholder_name(store: dict[str, Any], policyholder_id: str) -> Optional[str]:
    policyholder = store["policyholders"].get(policyholder_id)
    return policyholder["full_name"] if policyholder else None


def _get_user_name(store: dict[str, Any], user_id: str) -> Optional[str]:
    user = store["users"].get(user_id)
    return user["full_name"] if user else None


def _get_claim_number(store: dict[str, Any], claim_id: str) -> Optional[str]:
    claim = store["claims"].get(claim_id)
    return claim["claim_number"] if claim else None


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


def get_policyholder(store: dict[str, Any], policyholder_id: str) -> Optional[dict]:
    return store["policyholders"].get(policyholder_id)


def get_policyholders(store: dict[str, Any], search: str = None, status: str = None,
                      sort_by: str = "created_at", order: str = "desc",
                      page: int = 1, page_size: int = 20) -> dict:
    items = list(store["policyholders"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("full_name", "").lower() or search_lower in i.get("email", "").lower()]
    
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
    record = store["policyholders"].get(policyholder_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check email uniqueness if being updated
    if "email" in update_data:
        for ph in store["policyholders"].values():
            if ph["id"] != policyholder_id and ph["email"].lower() == update_data["email"].lower():
                return {"error": "Email already exists"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_policyholder(store: dict[str, Any], policyholder_id: str) -> Optional[dict]:
    if policyholder_id not in store["policyholders"]:
        return None
    
    # Check if policyholder has claims
    for claim in store["claims"].values():
        if claim.get("policyholder_id") == policyholder_id:
            return {"error": "Cannot delete policyholder with existing claims"}
    
    del store["policyholders"][policyholder_id]
    return {"success": True}


# Claim functions
def create_claim(store: dict[str, Any], data: ClaimCreate) -> dict:
    # Validate policyholder exists
    if data.policyholder_id not in store["policyholders"]:
        return {"error": "Policyholder not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    claim_number = _next_claim_number(store)
    
    record = {
        "id": record_id,
        "claim_number": claim_number,
        **data.model_dump(),
        "status": "submitted",
        "assigned_to_id": None,
        "created_at": now,
        "updated_at": now,
    }
    
    # Add derived fields
    record["policyholder_name"] = _get_policyholder_name(store, data.policyholder_id)
    record["assigned_to_name"] = None
    
    store["claims"][record_id] = record
    return record


def get_claim(store: dict[str, Any], claim_id: str) -> Optional[dict]:
    claim = store["claims"].get(claim_id)
    if not claim:
        return None
    
    # Add derived fields
    claim["policyholder_name"] = _get_policyholder_name(store, claim.get("policyholder_id"))
    claim["assigned_to_name"] = _get_user_name(store, claim.get("assigned_to_id")) if claim.get("assigned_to_id") else None
    return claim


def get_claims(store: dict[str, Any], search: str = None, status: str = None,
               claim_type: str = None, policyholder_id: str = None, assigned_to_id: str = None,
               sort_by: str = "created_at", order: str = "desc",
               page: int = 1, page_size: int = 20) -> dict:
    items = list(store["claims"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("claim_number", "").lower() or search_lower in i.get("description", "").lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if claim_type:
        items = [i for i in items if i.get("claim_type") == claim_type]
    
    if policyholder_id:
        items = [i for i in items if i.get("policyholder_id") == policyholder_id]
    
    if assigned_to_id:
        items = [i for i in items if i.get("assigned_to_id") == assigned_to_id]
    
    # Add derived fields
    for item in items:
        item["policyholder_name"] = _get_policyholder_name(store, item.get("policyholder_id"))
        item["assigned_to_name"] = _get_user_name(store, item.get("assigned_to_id")) if item.get("assigned_to_id") else None
    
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
    record = store["claims"].get(claim_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Validate assigned_to_id if provided
    if "assigned_to_id" in update_data and update_data["assigned_to_id"]:
        if update_data["assigned_to_id"] not in store["users"]:
            return {"error": "Assigned user not found"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Update derived fields
    record["policyholder_name"] = _get_policyholder_name(store, record.get("policyholder_id"))
    record["assigned_to_name"] = _get_user_name(store, record.get("assigned_to_id")) if record.get("assigned_to_id") else None
    
    return record


def delete_claim(store: dict[str, Any], claim_id: str) -> Optional[dict]:
    claim = store["claims"].get(claim_id)
    if not claim:
        return None
    
    if claim.get("status") in ["paid", "closed"]:
        return {"error": "Cannot delete paid or closed claims"}
    
    # Delete related documents
    docs_to_delete = [doc_id for doc_id, doc in store["documents"].items() if doc.get("claim_id") == claim_id]
    for doc_id in docs_to_delete:
        del store["documents"][doc_id]
    
    # Delete related assessments
    assessments_to_delete = [a_id for a_id, a in store["assessments"].items() if a.get("claim_id") == claim_id]
    for a_id in assessments_to_delete:
        del store["assessments"][a_id]
    
    # Delete related settlements
    settlements_to_delete = [s_id for s_id, s in store["settlements"].items() if s.get("claim_id") == claim_id]
    for s_id in settlements_to_delete:
        del store["settlements"][s_id]
    
    del store["claims"][claim_id]
    return {"success": True}


def assign_claim(store: dict[str, Any], claim_id: str, assigned_to_id: str) -> Optional[dict]:
    claim = store["claims"].get(claim_id)
    if not claim:
        return None
    
    user = store["users"].get(assigned_to_id)
    if not user:
        return {"error": "User not found"}
    
    # Check user role
    if user.get("role") not in ["claims_processor", "underwriter", "admin"]:
        return {"error": "User does not have appropriate role for claim assignment"}
    
    claim["assigned_to_id"] = assigned_to_id
    claim["assigned_to_name"] = user["full_name"]
    
    if claim.get("status") == "submitted":
        claim["status"] = "assigned"
    
    claim["updated_at"] = datetime.utcnow()
    return claim


def update_claim_status(store: dict[str, Any], claim_id: str, status: str, notes: str = None) -> Optional[dict]:
    claim = store["claims"].get(claim_id)
    if not claim:
        return None
    
    claim["status"] = status
    claim["updated_at"] = datetime.utcnow()
    
    # Update derived fields
    claim["policyholder_name"] = _get_policyholder_name(store, claim.get("policyholder_id"))
    claim["assigned_to_name"] = _get_user_name(store, claim.get("assigned_to_id")) if claim.get("assigned_to_id") else None
    
    return claim


# Assessment functions
def create_assessment(store: dict[str, Any], data: AssessmentCreate) -> dict:
    # Validate claim exists
    if data.claim_id not in store["claims"]:
        return {"error": "Claim not found"}
    
    # Validate assessor if provided
    if data.assessor_id and data.assessor_id not in store["users"]:
        return {"error": "Assessor not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "pending",
        "approved_amount": None,
        "assessment_date": now,
        "created_at": now,
        "updated_at": now,
    }
    
    # Add derived fields
    record["claim_number"] = _get_claim_number(store, data.claim_id)
    record["assessor_name"] = _get_user_name(store, data.assessor_id) if data.assessor_id else None
    
    store["assessments"][record_id] = record
    return record


def get_assessment(store: dict[str, Any], assessment_id: str) -> Optional[dict]:
    assessment = store["assessments"].get(assessment_id)
    if not assessment:
        return None
    
    # Add derived fields
    assessment["claim_number"] = _get_claim_number(store, assessment.get("claim_id"))
    assessment["assessor_name"] = _get_user_name(store, assessment.get("assessor_id")) if assessment.get("assessor_id") else None
    return assessment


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
    
    # Add derived fields
    for item in items:
        item["claim_number"] = _get_claim_number(store, item.get("claim_id"))
        item["assessor_name"] = _get_user_name(store, item.get("assessor_id")) if item.get("assessor_id") else None
    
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


def update_assessment(store: dict[str, Any], assessment_id: str, data: AssessmentUpdate) -> Optional[dict]:
    record = store["assessments"].get(assessment_id)
    if not record:
        return None
    
    if record.get("status") in ["approved", "rejected"]:
        return {"error": "Cannot update approved or rejected assessments"}
    
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Update derived fields
    record["claim_number"] = _get_claim_number(store, record.get("claim_id"))
    record["assessor_name"] = _get_user_name(store, record.get("assessor_id")) if record.get("assessor_id") else None
    
    return record


def delete_assessment(store: dict[str, Any], assessment_id: str) -> Optional[dict]:
    assessment = store["assessments"].get(assessment_id)
    if not assessment:
        return None
    
    if assessment.get("status") == "approved":
        return {"error": "Cannot delete approved assessments"}
    
    del store["assessments"][assessment_id]
    return {"success": True}


def approve_assessment(store: dict[str, Any], assessment_id: str, decision: str,
                       approved_amount: float = None, notes: str = None) -> Optional[dict]:
    assessment = store["assessments"].get(assessment_id)
    if not assessment:
        return None
    
    assessment["status"] = decision
    if decision == "approved" and approved_amount is not None:
        assessment["approved_amount"] = approved_amount
    if notes:
        assessment["notes"] = notes
    assessment["updated_at"] = datetime.utcnow()
    
    # Update derived fields
    assessment["claim_number"] = _get_claim_number(store, assessment.get("claim_id"))
    assessment["assessor_name"] = _get_user_name(store, assessment.get("assessor_id")) if assessment.get("assessor_id") else None
    
    return assessment


# Document functions
def create_document(store: dict[str, Any], data: DocumentCreate) -> dict:
    # Validate claim exists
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
    
    # Add derived fields
    record["claim_number"] = _get_claim_number(store, data.claim_id)
    record["uploaded_by_name"] = None
    
    store["documents"][record_id] = record
    return record


def get_document(store: dict[str, Any], document_id: str) -> Optional[dict]:
    document = store["documents"].get(document_id)
    if not document:
        return None
    
    # Add derived fields
    document["claim_number"] = _get_claim_number(store, document.get("claim_id"))
    document["uploaded_by_name"] = _get_user_name(store, document.get("uploaded_by_id")) if document.get("uploaded_by_id") else None
    return document


def get_documents(store: dict[str, Any], claim_id: str = None, document_type: str = None,
                  sort_by: str = "created_at", order: str = "desc",
                  page: int = 1, page_size: int = 20) -> dict:
    items = list(store["documents"].values())
    
    if claim_id:
        items = [i for i in items if i.get("claim_id") == claim_id]
    
    if document_type:
        items = [i for i in items if i.get("document_type") == document_type]
    
    # Add derived fields
    for item in items:
        item["claim_number"] = _get_claim_number(store, item.get("claim_id"))
        item["uploaded_by_name"] = _get_user_name(store, item.get("uploaded_by_id")) if item.get("uploaded_by_id") else None
    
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


def delete_document(store: dict[str, Any], document_id: str) -> bool:
    if document_id not in store["documents"]:
        return False
    del store["documents"][document_id]
    return True


# Settlement functions
def create_settlement(store: dict[str, Any], data: SettlementCreate) -> dict:
    # Validate claim exists
    claim = store["claims"].get(data.claim_id)
    if not claim:
        return {"error": "Claim not found"}
    
    if claim.get("status") != "approved":
        return {"error": "Settlement can only be created for approved claims"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "status": "draft",
        "approved_by_id": None,
        "approved_at": None,
        "paid_at": None,
        "payment_reference": None,
        "created_at": now,
        "updated_at": now,
    }
    
    # Add derived fields
    record["claim_number"] = claim.get("claim_number")
    record["approved_by_name"] = None
    
    store["settlements"][record_id] = record
    return record


def get_settlement(store: dict[str, Any], settlement_id: str) -> Optional[dict]:
    settlement = store["settlements"].get(settlement_id)
    if not settlement:
        return None
    
    # Add derived fields
    settlement["claim_number"] = _get_claim_number(store, settlement.get("claim_id"))
    settlement["approved_by_name"] = _get_user_name(store, settlement.get("approved_by_id")) if settlement.get("approved_by_id") else None
    return settlement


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
    
    # Add derived fields
    for item in items:
        item["claim_number"] = _get_claim_number(store, item.get("claim_id"))
        item["approved_by_name"] = _get_user_name(store, item.get("approved_by_id")) if item.get("approved_by_id") else None
    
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


def update_settlement(store: dict[str, Any], settlement_id: str, data: SettlementUpdate) -> Optional[dict]:
    record = store["settlements"].get(settlement_id)
    if not record:
        return None
    
    if record.get("status") == "paid":
        return {"error": "Cannot update paid settlements"}
    
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    # Update derived fields
    record["claim_number"] = _get_claim_number(store, record.get("claim_id"))
    record["approved_by_name"] = _get_user_name(store, record.get("approved_by_id")) if record.get("approved_by_id") else None
    
    return record


def delete_settlement(store: dict[str, Any], settlement_id: str) -> Optional[dict]:
    settlement = store["settlements"].get(settlement_id)
    if not settlement:
        return None
    
    if settlement.get("status") in ["paid", "processing"]:
        return {"error": "Cannot delete paid or processing settlements"}
    
    del store["settlements"][settlement_id]
    return {"success": True}


def approve_settlement(store: dict[str, Any], settlement_id: str, decision: str, notes: str = None) -> Optional[dict]:
    settlement = store["settlements"].get(settlement_id)
    if not settlement:
        return None
    
    settlement["status"] = decision
    settlement["approved_at"] = datetime.utcnow()
    if notes:
        settlement["notes"] = notes
    settlement["updated_at"] = datetime.utcnow()
    
    # Update derived fields
    settlement["claim_number"] = _get_claim_number(store, settlement.get("claim_id"))
    settlement["approved_by_name"] = _get_user_name(store, settlement.get("approved_by_id")) if settlement.get("approved_by_id") else None
    
    return settlement


def process_settlement_payment(store: dict[str, Any], settlement_id: str) -> Optional[dict]:
    settlement = store["settlements"].get(settlement_id)
    if not settlement:
        return None
    
    if settlement.get("status") != "approved":
        return {"error": "Settlement must be approved before processing payment"}
    
    settlement["status"] = "processing"
    settlement["updated_at"] = datetime.utcnow()
    
    # Simulate payment processing
    settlement["status"] = "paid"
    settlement["paid_at"] = datetime.utcnow()
    settlement["payment_reference"] = f"PAY-{str(uuid.uuid4())[:8].upper()}"
    
    # Update claim status
    claim = store["claims"].get(settlement.get("claim_id"))
    if claim:
        claim["status"] = "paid"
        claim["updated_at"] = datetime.utcnow()
    
    # Update derived fields
    settlement["claim_number"] = _get_claim_number(store, settlement.get("claim_id"))
    settlement["approved_by_name"] = _get_user_name(store, settlement.get("approved_by_id")) if settlement.get("approved_by_id") else None
    
    return settlement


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
        "created_at": now,
        "updated_at": now,
    }
    store["users"][record_id] = record
    return record


def get_user(store: dict[str, Any], user_id: str) -> Optional[dict]:
    return store["users"].get(user_id)


def get_users(store: dict[str, Any], search: str = None, role: str = None, is_active: bool = None,
              sort_by: str = "created_at", order: str = "desc",
              page: int = 1, page_size: int = 20) -> dict:
    items = list(store["users"].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if search_lower in i.get("full_name", "").lower() or search_lower in i.get("email", "").lower()]
    
    if role:
        items = [i for i in items if i.get("role") == role]
    
    if is_active is not None:
        items = [i for i in items if i.get("is_active") == is_active]
    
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


def update_user(store: dict[str, Any], user_id: str, data: UserUpdate) -> Optional[dict]:
    record = store["users"].get(user_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check email uniqueness if being updated
    if "email" in update_data:
        for user in store["users"].values():
            if user["id"] != user_id and user["email"].lower() == update_data["email"].lower():
                return {"error": "Email already exists"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_user(store: dict[str, Any], user_id: str) -> bool:
    if user_id not in store["users"]:
        return False
    
    # Deactivate instead of delete if user has assignments
    user = store["users"][user_id]
    has_assignments = False
    
    for claim in store["claims"].values():
        if claim.get("assigned_to_id") == user_id:
            has_assignments = True
            break
    
    if has_assignments:
        user["is_active"] = False
        user["updated_at"] = datetime.utcnow()
    else:
        del store["users"][user_id]
    
    return True


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    claims = list(store["claims"].values())
    settlements = list(store["settlements"].values())
    assessments = list(store["assessments"].values())
    policyholders = list(store["policyholders"].values())
    
    total_claims = len(claims)
    pending_claims = len([c for c in claims if c.get("status") in ["submitted", "assigned"]])
    in_review_claims = len([c for c in claims if c.get("status") == "in_review"])
    approved_claims = len([c for c in claims if c.get("status") == "approved"])
    
    total_settlements = len(settlements)
    pending_settlements = len([s for s in settlements if s.get("status") in ["draft", "pending_approval"]])
    paid_settlements = len([s for s in settlements if s.get("status") == "paid"])
    total_settlement_amount = sum(s.get("settlement_amount", 0) for s in settlements if s.get("status") == "paid")
    
    pending_assessments = len([a for a in assessments if a.get("status") == "pending"])
    active_policyholders = len([p for p in policyholders if p.get("status") == "active"])
    
    return {
        "total_claims": total_claims,
        "pending_claims": pending_claims,
        "in_review_claims": in_review_claims,
        "approved_claims": approved_claims,
        "total_settlements": total_settlements,
        "pending_settlements": pending_settlements,
        "paid_settlements": paid_settlements,
        "total_settlement_amount": total_settlement_amount,
        "pending_assessments": pending_assessments,
        "active_policyholders": active_policyholders
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    
    if store["users"]:
        return  # Already seeded
    
    # Create users
    user1 = create_user(store, UserCreate(
        full_name="John Smith",
        email="john.smith@insurance.com",
        role="claims_processor",
        department="Claims",
        is_active=True
    ))
    
    user2 = create_user(store, UserCreate(
        full_name="Sarah Johnson",
        email="sarah.johnson@insurance.com",
        role="underwriter",
        department="Underwriting",
        is_active=True
    ))
    
    user3 = create_user(store, UserCreate(
        full_name="Michael Davis",
        email="michael.davis@insurance.com",
        role="settlement_specialist",
        department="Settlements",
        is_active=True
    ))
    
    user4 = create_user(store, UserCreate(
        full_name="Emily Brown",
        email="emily.brown@insurance.com",
        role="admin",
        department="Administration",
        is_active=True
    ))
    
    # Create policyholders
    ph1 = create_policyholder(store, PolicyholderCreate(
        full_name="Robert Wilson",
        email="robert.wilson@email.com",
        phone="555-0101",
        address="123 Oak Street, Springfield, IL 62701",
        policy_number="POL-001234",
        policy_type="auto",
        status="active"
    ))
    
    ph2 = create_policyholder(store, PolicyholderCreate(
        full_name="Jennifer Martinez",
        email="jennifer.martinez@email.com",
        phone="555-0102",
        address="456 Maple Avenue, Chicago, IL 60601",
        policy_number="POL-001235",
        policy_type="property",
        status="active"
    ))
    
    ph3 = create_policyholder(store, PolicyholderCreate(
        full_name="David Thompson",
        email="david.thompson@email.com",
        phone="555-0103",
        address="789 Pine Road, Milwaukee, WI 53201",
        policy_number="POL-001236",
        policy_type="liability",
        status="active"
    ))
    
    ph4 = create_policyholder(store, PolicyholderCreate(
        full_name="Lisa Anderson",
        email="lisa.anderson@email.com",
        phone="555-0104",
        address="321 Elm Court, Detroit, MI 48201",
        policy_number="POL-001237",
        policy_type="health",
        status="active"
    ))
    
    # Create claims
    today = date.today()
    
    claim1 = create_claim(store, ClaimCreate(
        policyholder_id=ph1["id"],
        claim_type="auto",
        loss_date=today - timedelta(days=5),
        loss_location="Interstate 55, mile marker 42",
        description="Rear-end collision during morning commute. Vehicle sustained bumper and trunk damage.",
        estimated_amount=4500.00
    ))
    
    claim2 = create_claim(store, ClaimCreate(
        policyholder_id=ph2["id"],
        claim_type="property",
        loss_date=today - timedelta(days=10),
        loss_location="456 Maple Avenue, Chicago, IL",
        description="Water damage from burst pipe in basement. Affected flooring and drywall.",
        estimated_amount=12000.00
    ))
    
    claim3 = create_claim(store, ClaimCreate(
        policyholder_id=ph3["id"],
        claim_type="liability",
        loss_date=today - timedelta(days=3),
        loss_location="789 Pine Road, Milwaukee, WI",
        description="Slip and fall incident on property. Visitor injured on icy walkway.",
        estimated_amount=8500.00
    ))
    
    claim4 = create_claim(store, ClaimCreate(
        policyholder_id=ph4["id"],
        claim_type="health",
        loss_date=today - timedelta(days=7),
        loss_location="General Hospital, Detroit, MI",
        description="Emergency room visit and subsequent treatment for broken arm.",
        estimated_amount=6200.00
    ))
    
    # Assign claims
    assign_claim(store, claim1["id"], user1["id"])
    assign_claim(store, claim2["id"], user1["id"])
    
    # Update some claim statuses
    update_claim_status(store, claim1["id"], "in_review", "Initial review started")
    update_claim_status(store, claim2["id"], "approved", "Claim approved after assessment")
    
    # Create assessments
    assessment1 = create_assessment(store, AssessmentCreate(
        claim_id=claim1["id"],
        assessor_id=user2["id"],
        assessment_type="initial",
        damage_description="Vehicle inspection shows moderate damage to rear bumper, trunk lid, and tail lights. Frame appears intact.",
        damage_severity="moderate",
        recommended_amount=4200.00,
        reserve_amount=5000.00,
        notes="Photos and repair estimate from authorized body shop attached."
    ))
    
    assessment2 = create_assessment(store, AssessmentCreate(
        claim_id=claim2["id"],
        assessor_id=user2["id"],
        assessment_type="initial",
        damage_description="Water damage assessment shows significant damage to basement flooring and lower 2 feet of drywall. Mold remediation may be necessary.",
        damage_severity="severe",
        recommended_amount=11500.00,
        reserve_amount=15000.00,
        notes="Contractor estimate received. Mold inspection scheduled."
    ))
    
    # Approve assessment for claim2
    approve_assessment(store, assessment2["id"], "approved", 11500.00, "Assessment approved as submitted")
    
    # Create documents
    create_document(store, DocumentCreate(
        claim_id=claim1["id"],
        file_name="vehicle_damage_photo_1.jpg",
        document_type="photo",
        file_url="/documents/claims/CLM-000001/vehicle_damage_photo_1.jpg",
        file_size=2048576,
        mime_type="image/jpeg",
        description="Photo of rear bumper damage"
    ))
    
    create_document(store, DocumentCreate(
        claim_id=claim1["id"],
        file_name="repair_estimate.pdf",
        document_type="invoice",
        file_url="/documents/claims/CLM-000001/repair_estimate.pdf",
        file_size=156789,
        mime_type="application/pdf",
        description="Body shop repair estimate"
    ))
    
    create_document(store, DocumentCreate(
        claim_id=claim2["id"],
        file_name="water_damage_photos.zip",
        document_type="photo",
        file_url="/documents/claims/CLM-000002/water_damage_photos.zip",
        file_size=5242880,
        mime_type="application/zip",
        description="Collection of water damage photos"
    ))
    
    create_document(store, DocumentCreate(
        claim_id=claim2["id"],
        file_name="contractor_estimate.pdf",
        document_type="invoice",
        file_url="/documents/claims/CLM-000002/contractor_estimate.pdf",
        file_size=234567,
        mime_type="application/pdf",
        description="Water damage restoration estimate"
    ))
    
    # Create settlement for approved claim
    settlement1 = create_settlement(store, SettlementCreate(
        claim_id=claim2["id"],
        settlement_amount=11500.00,
        payment_method="ach",
        payee_name="Jennifer Martinez",
        payee_account="****4567",
        notes="Settlement for water damage claim"
    ))
    
    # Update settlement status
    store["settlements"][settlement1["id"]]["status"] = "pending_approval"
    store["settlements"][settlement1["id"]]["updated_at"] = datetime.utcnow()