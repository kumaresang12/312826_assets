import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    PolicyCreateRequest, PolicyUpdateRequest,
    ClaimCreateRequest, ClaimUpdateRequest, AdjudicationRequest,
    PaymentCreateRequest, PaymentUpdateRequest
)

POLICIES_COLLECTION = "policies"
CLAIMS_COLLECTION = "claims"
PAYMENTS_COLLECTION = "payments"

# SLA days by claim type
CLAIM_SLA_DAYS = {
    "health": 5,
    "property": 60,
    "auto": 15,
    "life": 30
}


def _next_policy_number(store: dict[str, Any]) -> str:
    count = len(store[POLICIES_COLLECTION])
    return f"POL-{count + 1:06d}"


def _next_claim_number(store: dict[str, Any]) -> str:
    count = len(store[CLAIMS_COLLECTION])
    return f"CLM-{count + 1:06d}"


def _next_payment_reference(store: dict[str, Any]) -> str:
    count = len(store[PAYMENTS_COLLECTION])
    return f"PAY-{count + 1:06d}"


def _get_claims_count_for_policy(store: dict[str, Any], policy_id: str) -> int:
    return sum(1 for c in store[CLAIMS_COLLECTION].values() if c.get("policy_id") == policy_id)


def _is_claim_overdue(claim: dict) -> bool:
    if claim.get("status") not in ["submitted", "under_review"]:
        return False
    due_date = claim.get("due_date")
    if due_date is None:
        return False
    if isinstance(due_date, str):
        due_date = date.fromisoformat(due_date)
    return due_date < date.today()


def _enrich_policy(store: dict[str, Any], policy: dict) -> dict:
    enriched = dict(policy)
    enriched["claims_count"] = _get_claims_count_for_policy(store, policy["id"])
    return enriched


def _enrich_claim(store: dict[str, Any], claim: dict) -> dict:
    enriched = dict(claim)
    policy = store[POLICIES_COLLECTION].get(claim.get("policy_id"))
    if policy:
        enriched["policy_number"] = policy.get("policy_number", "")
        enriched["policyholder_name"] = policy.get("holder_name", "")
    else:
        enriched["policy_number"] = ""
        enriched["policyholder_name"] = ""
    enriched["is_overdue"] = _is_claim_overdue(claim)
    return enriched


def _enrich_payment(store: dict[str, Any], payment: dict) -> dict:
    enriched = dict(payment)
    claim = store[CLAIMS_COLLECTION].get(payment.get("claim_id"))
    if claim:
        enriched["claim_number"] = claim.get("claim_number", "")
    else:
        enriched["claim_number"] = ""
    return enriched


# Policy Functions
def create_policy(store: dict[str, Any], data: PolicyCreateRequest) -> dict:
    if data.expiration_date <= data.effective_date:
        return {"error": "Expiration date must be after effective date"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "policy_number": _next_policy_number(store),
        "policy_type": data.policy_type,
        "status": "active",
        "holder_name": data.holder_name,
        "holder_email": data.holder_email,
        "holder_phone": data.holder_phone,
        "holder_address": data.holder_address,
        "premium_amount": data.premium_amount,
        "coverage_amount": data.coverage_amount,
        "deductible_amount": data.deductible_amount,
        "effective_date": data.effective_date,
        "expiration_date": data.expiration_date,
        "created_at": now,
        "updated_at": now
    }
    store[POLICIES_COLLECTION][record_id] = record
    return _enrich_policy(store, record)


def get_policies(
    store: dict[str, Any],
    search: Optional[str] = None,
    policy_type: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[POLICIES_COLLECTION].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if 
                 search_lower in str(i.get("policy_number", "")).lower() or
                 search_lower in str(i.get("holder_name", "")).lower()]
    
    if policy_type:
        items = [i for i in items if i.get("policy_type") == policy_type]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    enriched = [_enrich_policy(store, p) for p in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_policy(store: dict[str, Any], policy_id: str) -> Optional[dict]:
    policy = store[POLICIES_COLLECTION].get(policy_id)
    if policy is None:
        return None
    return _enrich_policy(store, policy)


def update_policy(store: dict[str, Any], policy_id: str, data: PolicyUpdateRequest) -> Optional[dict]:
    record = store[POLICIES_COLLECTION].get(policy_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    new_expiration = update_data.get("expiration_date", record.get("expiration_date"))
    effective = record.get("effective_date")
    if new_expiration and effective and new_expiration <= effective:
        return {"error": "Expiration date must be after effective date"}
    
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_policy(store, record)


def delete_policy(store: dict[str, Any], policy_id: str) -> bool:
    if policy_id not in store[POLICIES_COLLECTION]:
        return False
    
    claim_ids_to_delete = [
        cid for cid, c in store[CLAIMS_COLLECTION].items()
        if c.get("policy_id") == policy_id
    ]
    for claim_id in claim_ids_to_delete:
        payment_ids_to_delete = [
            pid for pid, p in store[PAYMENTS_COLLECTION].items()
            if p.get("claim_id") == claim_id
        ]
        for payment_id in payment_ids_to_delete:
            del store[PAYMENTS_COLLECTION][payment_id]
        del store[CLAIMS_COLLECTION][claim_id]
    
    del store[POLICIES_COLLECTION][policy_id]
    return True


# Claim Functions
def create_claim(store: dict[str, Any], data: ClaimCreateRequest) -> Optional[dict]:
    policy = store[POLICIES_COLLECTION].get(data.policy_id)
    if policy is None:
        return None
    
    if policy.get("status") != "active":
        return {"error": "Claims can only be created against active policies"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    sla_days = CLAIM_SLA_DAYS.get(data.claim_type, 30)
    due_date = (now + timedelta(days=sla_days)).date()
    
    record = {
        "id": record_id,
        "claim_number": _next_claim_number(store),
        "policy_id": data.policy_id,
        "claim_type": data.claim_type,
        "status": "submitted",
        "priority": "medium",
        "description": data.description,
        "claim_amount": data.claim_amount,
        "approved_amount": None,
        "incident_date": data.incident_date,
        "incident_location": data.incident_location,
        "due_date": due_date,
        "adjuster_notes": None,
        "denial_reason": None,
        "notes": data.notes,
        "created_at": now,
        "updated_at": now
    }
    store[CLAIMS_COLLECTION][record_id] = record
    return _enrich_claim(store, record)


def get_claims(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    claim_type: Optional[str] = None,
    priority: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[CLAIMS_COLLECTION].values())
    
    if search:
        search_lower = search.lower()
        items = [i for i in items if
                 search_lower in str(i.get("claim_number", "")).lower() or
                 search_lower in str(i.get("description", "")).lower()]
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if claim_type:
        items = [i for i in items if i.get("claim_type") == claim_type]
    
    if priority:
        items = [i for i in items if i.get("priority") == priority]
    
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
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_claim(store: dict[str, Any], claim_id: str) -> Optional[dict]:
    claim = store[CLAIMS_COLLECTION].get(claim_id)
    if claim is None:
        return None
    return _enrich_claim(store, claim)


def update_claim(store: dict[str, Any], claim_id: str, data: ClaimUpdateRequest) -> Optional[dict]:
    record = store[CLAIMS_COLLECTION].get(claim_id)
    if not record:
        return None
    
    if record.get("status") not in ["submitted", "under_review"]:
        return {"error": "Claims can only be updated if status is submitted or under_review"}
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_claim(store, record)


def delete_claim(store: dict[str, Any], claim_id: str) -> bool:
    if claim_id not in store[CLAIMS_COLLECTION]:
        return False
    
    payment_ids_to_delete = [
        pid for pid, p in store[PAYMENTS_COLLECTION].items()
        if p.get("claim_id") == claim_id
    ]
    for payment_id in payment_ids_to_delete:
        del store[PAYMENTS_COLLECTION][payment_id]
    
    del store[CLAIMS_COLLECTION][claim_id]
    return True


def adjudicate_claim(store: dict[str, Any], claim_id: str, data: AdjudicationRequest) -> Optional[dict]:
    record = store[CLAIMS_COLLECTION].get(claim_id)
    if not record:
        return None
    
    if record.get("status") not in ["submitted", "under_review"]:
        return {"error": "Claims can only be adjudicated if status is submitted or under_review"}
    
    if data.decision == "approved":
        if data.approved_amount is None:
            return {"error": "Approved amount is required for approval"}
        record["status"] = "approved"
        record["approved_amount"] = data.approved_amount
    else:
        if not data.denial_reason:
            return {"error": "Denial reason is required for denial"}
        record["status"] = "denied"
        record["denial_reason"] = data.denial_reason
    
    record["adjuster_notes"] = data.adjuster_notes
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_claim(store, record)


# Payment Functions
def create_payment(store: dict[str, Any], data: PaymentCreateRequest) -> Optional[dict]:
    claim = store[CLAIMS_COLLECTION].get(data.claim_id)
    if claim is None:
        return None
    
    if claim.get("status") != "approved":
        return {"error": "Payments can only be created for approved claims"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "payment_reference": _next_payment_reference(store),
        "claim_id": data.claim_id,
        "amount": data.amount,
        "payment_method": data.payment_method,
        "status": "pending",
        "payee_name": data.payee_name,
        "payee_account_last_four": data.payee_account_last_four,
        "notes": data.notes,
        "failure_reason": None,
        "processed_at": None,
        "created_at": now,
        "updated_at": now
    }
    store[PAYMENTS_COLLECTION][record_id] = record
    return _enrich_payment(store, record)


def get_payments(
    store: dict[str, Any],
    claim_id: Optional[str] = None,
    status: Optional[str] = None,
    payment_method: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[PAYMENTS_COLLECTION].values())
    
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
    
    enriched = [_enrich_payment(store, p) for p in paginated]
    
    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0
    }


def get_payment(store: dict[str, Any], payment_id: str) -> Optional[dict]:
    payment = store[PAYMENTS_COLLECTION].get(payment_id)
    if payment is None:
        return None
    return _enrich_payment(store, payment)


def update_payment(store: dict[str, Any], payment_id: str, data: PaymentUpdateRequest) -> Optional[dict]:
    record = store[PAYMENTS_COLLECTION].get(payment_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    new_status = update_data.get("status")
    if new_status == "failed" and not update_data.get("failure_reason") and not record.get("failure_reason"):
        return {"error": "Failure reason is required when status is failed"}
    
    for field, value in update_data.items():
        record[field] = value
    
    if new_status == "completed":
        record["processed_at"] = datetime.utcnow()
        claim = store[CLAIMS_COLLECTION].get(record.get("claim_id"))
        if claim:
            claim["status"] = "paid"
            claim["updated_at"] = datetime.utcnow()
    
    record["updated_at"] = datetime.utcnow()
    
    return _enrich_payment(store, record)


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    claims = list(store[CLAIMS_COLLECTION].values())
    policies = list(store[POLICIES_COLLECTION].values())
    payments = list(store[PAYMENTS_COLLECTION].values())
    
    total_claims = len(claims)
    claims_submitted = sum(1 for c in claims if c.get("status") == "submitted")
    claims_under_review = sum(1 for c in claims if c.get("status") == "under_review")
    claims_approved = sum(1 for c in claims if c.get("status") == "approved")
    claims_denied = sum(1 for c in claims if c.get("status") == "denied")
    claims_paid = sum(1 for c in claims if c.get("status") == "paid")
    overdue_claims = sum(1 for c in claims if _is_claim_overdue(c))
    
    total_policies = len(policies)
    active_policies = sum(1 for p in policies if p.get("status") == "active")
    
    total_payments_pending = sum(
        p.get("amount", 0) for p in payments if p.get("status") == "pending"
    )
    total_payments_completed = sum(
        p.get("amount", 0) for p in payments if p.get("status") == "completed"
    )
    
    return {
        "total_claims": total_claims,
        "claims_submitted": claims_submitted,
        "claims_under_review": claims_under_review,
        "claims_approved": claims_approved,
        "claims_denied": claims_denied,
        "claims_paid": claims_paid,
        "overdue_claims": overdue_claims,
        "total_policies": total_policies,
        "active_policies": active_policies,
        "total_payments_pending": total_payments_pending,
        "total_payments_completed": total_payments_completed
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store[POLICIES_COLLECTION]:
        return
    
    # Create sample policies
    policy1_id = str(uuid.uuid4())
    policy2_id = str(uuid.uuid4())
    policy3_id = str(uuid.uuid4())
    now = datetime.utcnow()
    today = date.today()
    
    store[POLICIES_COLLECTION][policy1_id] = {
        "id": policy1_id,
        "policy_number": "POL-000001",
        "policy_type": "health",
        "status": "active",
        "holder_name": "John Smith",
        "holder_email": "john.smith@example.com",
        "holder_phone": "555-123-4567",
        "holder_address": "123 Main St, Springfield, IL 62701",
        "premium_amount": 450.00,
        "coverage_amount": 100000.00,
        "deductible_amount": 1000.00,
        "effective_date": today - timedelta(days=180),
        "expiration_date": today + timedelta(days=185),
        "created_at": now - timedelta(days=180),
        "updated_at": now - timedelta(days=180)
    }
    
    store[POLICIES_COLLECTION][policy2_id] = {
        "id": policy2_id,
        "policy_number": "POL-000002",
        "policy_type": "auto",
        "status": "active",
        "holder_name": "Sarah Johnson",
        "holder_email": "sarah.johnson@example.com",
        "holder_phone": "555-987-6543",
        "holder_address": "456 Oak Ave, Chicago, IL 60601",
        "premium_amount": 200.00,
        "coverage_amount": 50000.00,
        "deductible_amount": 500.00,
        "effective_date": today - timedelta(days=90),
        "expiration_date": today + timedelta(days=275),
        "created_at": now - timedelta(days=90),
        "updated_at": now - timedelta(days=90)
    }
    
    store[POLICIES_COLLECTION][policy3_id] = {
        "id": policy3_id,
        "policy_number": "POL-000003",
        "policy_type": "property",
        "status": "active",
        "holder_name": "Michael Williams",
        "holder_email": "michael.williams@example.com",
        "holder_phone": "555-456-7890",
        "holder_address": "789 Elm St, Naperville, IL 60540",
        "premium_amount": 1200.00,
        "coverage_amount": 350000.00,
        "deductible_amount": 2500.00,
        "effective_date": today - timedelta(days=30),
        "expiration_date": today + timedelta(days=335),
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=30)
    }
    
    # Create sample claims
    claim1_id = str(uuid.uuid4())
    claim2_id = str(uuid.uuid4())
    claim3_id = str(uuid.uuid4())
    claim4_id = str(uuid.uuid4())
    
    store[CLAIMS_COLLECTION][claim1_id] = {
        "id": claim1_id,
        "claim_number": "CLM-000001",
        "policy_id": policy1_id,
        "claim_type": "health",
        "status": "submitted",
        "priority": "high",
        "description": "Emergency room visit for chest pain",
        "claim_amount": 5500.00,
        "approved_amount": None,
        "incident_date": today - timedelta(days=7),
        "incident_location": "Northwestern Memorial Hospital",
        "due_date": today - timedelta(days=2),
        "adjuster_notes": None,
        "denial_reason": None,
        "notes": "Patient was kept overnight for observation",
        "created_at": now - timedelta(days=7),
        "updated_at": now - timedelta(days=7)
    }
    
    store[CLAIMS_COLLECTION][claim2_id] = {
        "id": claim2_id,
        "claim_number": "CLM-000002",
        "policy_id": policy2_id,
        "claim_type": "auto",
        "status": "approved",
        "priority": "medium",
        "description": "Rear-end collision at traffic light",
        "claim_amount": 3200.00,
        "approved_amount": 2800.00,
        "incident_date": today - timedelta(days=14),
        "incident_location": "Intersection of Main St and Oak Ave",
        "due_date": today + timedelta(days=1),
        "adjuster_notes": "Liability confirmed. Repairs approved minus deductible.",
        "denial_reason": None,
        "notes": "Police report #2024-12345 filed",
        "created_at": now - timedelta(days=14),
        "updated_at": now - timedelta(days=5)
    }
    
    store[CLAIMS_COLLECTION][claim3_id] = {
        "id": claim3_id,
        "claim_number": "CLM-000003",
        "policy_id": policy3_id,
        "claim_type": "property",
        "status": "under_review",
        "priority": "urgent",
        "description": "Water damage from burst pipe",
        "claim_amount": 15000.00,
        "approved_amount": None,
        "incident_date": today - timedelta(days=3),
        "incident_location": "789 Elm St, Naperville, IL 60540",
        "due_date": today + timedelta(days=57),
        "adjuster_notes": "Inspector scheduled for site visit",
        "denial_reason": None,
        "notes": "Multiple rooms affected, temporary housing needed",
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(days=1)
    }
    
    store[CLAIMS_COLLECTION][claim4_id] = {
        "id": claim4_id,
        "claim_number": "CLM-000004",
        "policy_id": policy1_id,
        "claim_type": "health",
        "status": "denied",
        "priority": "low",
        "description": "Cosmetic dental procedure",
        "claim_amount": 2000.00,
        "approved_amount": None,
        "incident_date": today - timedelta(days=30),
        "incident_location": "Bright Smile Dental Clinic",
        "due_date": today - timedelta(days=25),
        "adjuster_notes": "Procedure not covered under policy terms",
        "denial_reason": "Cosmetic procedures are excluded from coverage",
        "notes": None,
        "created_at": now - timedelta(days=30),
        "updated_at": now - timedelta(days=20)
    }
    
    # Create sample payments
    payment1_id = str(uuid.uuid4())
    
    store[PAYMENTS_COLLECTION][payment1_id] = {
        "id": payment1_id,
        "payment_reference": "PAY-000001",
        "claim_id": claim2_id,
        "amount": 2800.00,
        "payment_method": "ach",
        "status": "pending",
        "payee_name": "Sarah Johnson",
        "payee_account_last_four": "4567",
        "notes": "Payment for auto claim repair costs",
        "failure_reason": None,
        "processed_at": None,
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(days=3)
    }