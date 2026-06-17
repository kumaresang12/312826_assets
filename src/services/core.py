"""Core business logic and CRUD operations using in-memory store."""
import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional, Tuple

from src.schemas import (
    PolicyholderCreate,
    PolicyholderUpdate,
    ClaimCreate,
    ClaimUpdate,
    WorkflowAdvanceRequest,
    PaymentCreate,
    PaymentUpdate,
)
from src.database import get_store

_POLICYHOLDERS = "policyholders"
_CLAIMS = "claims"
_PAYMENTS = "payments"


def _next_member_id(store: dict[str, Any]) -> str:
    """Generate next member ID."""
    count = len(store[_POLICYHOLDERS])
    return f"MBR-{count + 1:06d}"


def _next_claim_number(store: dict[str, Any]) -> str:
    """Generate next claim number."""
    count = len(store[_CLAIMS])
    return f"CLM-{count + 1:08d}"


def _next_payment_reference(store: dict[str, Any]) -> str:
    """Generate next payment reference."""
    count = len(store[_PAYMENTS])
    return f"PAY-{count + 1:08d}"


def _calculate_priority(claim_amount: float) -> str:
    """Calculate claim priority based on amount."""
    if claim_amount < 50000:
        return "standard"
    elif claim_amount < 250000:
        return "complex"
    else:
        return "high_risk"


def _calculate_approval_level(claim_amount: float) -> str:
    """Calculate approval level based on amount."""
    if claim_amount < 50000:
        return "L1"
    elif claim_amount < 250000:
        return "L2"
    else:
        return "medical_reviewer"


# Policyholder Functions
def create_policyholder(store: dict[str, Any], data: PolicyholderCreate) -> dict:
    """Create a new policyholder."""
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "member_id": _next_member_id(store),
        **data.model_dump(),
        "status": "active",
        "deductible_met": 0.0,
        "out_of_pocket_spent": 0.0,
        "created_at": now,
        "updated_at": now,
    }
    store[_POLICYHOLDERS][record_id] = record
    return record


def get_policyholder(store: dict[str, Any], policyholder_id: str) -> Optional[dict]:
    """Get policyholder by ID."""
    return store[_POLICYHOLDERS].get(policyholder_id)


def get_policyholders(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    coverage_type: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List policyholders with filtering, sorting, and pagination."""
    items = list(store[_POLICYHOLDERS].values())

    # Search
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("first_name", "").lower()
            or search_lower in i.get("last_name", "").lower()
            or search_lower in i.get("member_id", "").lower()
        ]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Filter by coverage_type
    if coverage_type:
        items = [i for i in items if i.get("coverage_type") == coverage_type]

    # Sort
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_policyholder(
    store: dict[str, Any],
    policyholder_id: str,
    data: PolicyholderUpdate,
) -> Optional[dict]:
    """Update a policyholder."""
    record = store[_POLICYHOLDERS].get(policyholder_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_policyholder(store: dict[str, Any], policyholder_id: str) -> Tuple[bool, Optional[str]]:
    """Delete a policyholder. Returns (success, error)."""
    if policyholder_id not in store[_POLICYHOLDERS]:
        return False, "not_found"
    
    # Check for associated claims
    has_claims = any(
        c.get("policyholder_id") == policyholder_id
        for c in store[_CLAIMS].values()
    )
    if has_claims:
        return False, "has_claims"
    
    del store[_POLICYHOLDERS][policyholder_id]
    return True, None


def verify_policyholder_eligibility(store: dict[str, Any], policyholder_id: str) -> Optional[dict]:
    """Verify policyholder eligibility."""
    policyholder = store[_POLICYHOLDERS].get(policyholder_id)
    if not policyholder:
        return None
    
    today = date.today()
    coverage_start = policyholder.get("coverage_start_date")
    coverage_end = policyholder.get("coverage_end_date")
    
    coverage_active = (
        policyholder.get("status") == "active"
        and coverage_start <= today
        and (coverage_end is None or coverage_end >= today)
    )
    
    eligible = coverage_active
    
    remaining_deductible = max(
        0,
        policyholder.get("annual_deductible", 0) - policyholder.get("deductible_met", 0)
    )
    out_of_pocket_max_remaining = max(
        0,
        policyholder.get("out_of_pocket_max", 0) - policyholder.get("out_of_pocket_spent", 0)
    )
    
    return {
        "eligible": eligible,
        "coverage_active": coverage_active,
        "coverage_start_date": coverage_start,
        "coverage_end_date": coverage_end,
        "remaining_deductible": remaining_deductible,
        "out_of_pocket_max_remaining": out_of_pocket_max_remaining,
    }


# Claim Functions
def create_claim(store: dict[str, Any], data: ClaimCreate) -> Tuple[Optional[dict], Optional[str]]:
    """Create a new claim."""
    # Verify policyholder exists
    if data.policyholder_id not in store[_POLICYHOLDERS]:
        return None, "policyholder_not_found"
    
    policyholder = store[_POLICYHOLDERS][data.policyholder_id]
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    claim_amount = data.claim_amount
    
    record = {
        "id": record_id,
        "claim_number": _next_claim_number(store),
        **data.model_dump(),
        "status": "submitted",
        "workflow_stage": "intake",
        "priority": _calculate_priority(claim_amount),
        "approval_level": _calculate_approval_level(claim_amount),
        "approved_amount": None,
        "denial_reason": None,
        "policyholder_name": f"{policyholder['first_name']} {policyholder['last_name']}",
        "member_id": policyholder["member_id"],
        "created_at": now,
        "updated_at": now,
    }
    store[_CLAIMS][record_id] = record
    return record, None


def get_claim(store: dict[str, Any], claim_id: str) -> Optional[dict]:
    """Get claim by ID with policyholder info."""
    claim = store[_CLAIMS].get(claim_id)
    if not claim:
        return None
    
    # Add policyholder info
    policyholder = store[_POLICYHOLDERS].get(claim.get("policyholder_id"))
    if policyholder:
        claim["policyholder_name"] = f"{policyholder['first_name']} {policyholder['last_name']}"
        claim["member_id"] = policyholder["member_id"]
    
    return claim


def get_claims(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    policyholder_id: Optional[str] = None,
    workflow_stage: Optional[str] = None,
    priority: Optional[str] = None,
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List claims with filtering, sorting, and pagination."""
    items = list(store[_CLAIMS].values())

    # Add policyholder info to each claim
    for item in items:
        policyholder = store[_POLICYHOLDERS].get(item.get("policyholder_id"))
        if policyholder:
            item["policyholder_name"] = f"{policyholder['first_name']} {policyholder['last_name']}"
            item["member_id"] = policyholder["member_id"]

    # Search
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("claim_number", "").lower()
            or search_lower in str(i.get("diagnosis_description", "")).lower()
        ]

    # Filters
    if status:
        items = [i for i in items if i.get("status") == status]
    if policyholder_id:
        items = [i for i in items if i.get("policyholder_id") == policyholder_id]
    if workflow_stage:
        items = [i for i in items if i.get("workflow_stage") == workflow_stage]
    if priority:
        items = [i for i in items if i.get("priority") == priority]

    # Date range filter on service_date
    if date_from:
        try:
            from_date = date.fromisoformat(date_from)
            items = [i for i in items if i.get("service_date") and i.get("service_date") >= from_date]
        except ValueError:
            pass
    if date_to:
        try:
            to_date = date.fromisoformat(date_to)
            items = [i for i in items if i.get("service_date") and i.get("service_date") <= to_date]
        except ValueError:
            pass

    # Sort
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_claim(store: dict[str, Any], claim_id: str, data: ClaimUpdate) -> Optional[dict]:
    """Update a claim."""
    record = store[_CLAIMS].get(claim_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_claim(store: dict[str, Any], claim_id: str) -> Tuple[bool, Optional[str]]:
    """Delete a claim. Returns (success, error)."""
    if claim_id not in store[_CLAIMS]:
        return False, "not_found"
    
    # Check for associated payments
    has_payments = any(
        p.get("claim_id") == claim_id
        for p in store[_PAYMENTS].values()
    )
    if has_payments:
        return False, "has_payments"
    
    del store[_CLAIMS][claim_id]
    return True, None


def advance_claim_workflow(
    store: dict[str, Any],
    claim_id: str,
    data: WorkflowAdvanceRequest,
) -> Tuple[Optional[dict], Optional[str]]:
    """Advance claim to next workflow stage."""
    claim = store[_CLAIMS].get(claim_id)
    if not claim:
        return None, "not_found"
    
    action = data.action
    notes = data.notes
    current_stage = claim.get("workflow_stage")
    current_status = claim.get("status")
    
    # Workflow progression: intake → eligibility → medical_review → approval → payment → closed
    workflow_order = ["intake", "eligibility", "medical_review", "approval", "payment", "closed"]
    
    if action == "approve":
        # Move to next stage
        if current_stage in workflow_order:
            stage_idx = workflow_order.index(current_stage)
            if stage_idx < len(workflow_order) - 1:
                next_stage = workflow_order[stage_idx + 1]
                claim["workflow_stage"] = next_stage
                
                # Update status based on stage
                if next_stage == "eligibility":
                    claim["status"] = "in_review"
                elif next_stage == "medical_review":
                    claim["status"] = "in_review"
                elif next_stage == "approval":
                    claim["status"] = "pending_approval"
                elif next_stage == "payment":
                    claim["status"] = "approved"
                    claim["approved_amount"] = claim.get("approved_amount") or claim.get("claim_amount")
                elif next_stage == "closed":
                    claim["status"] = "paid"
    
    elif action == "deny":
        claim["status"] = "denied"
        claim["workflow_stage"] = "closed"
        if notes:
            claim["denial_reason"] = notes
    
    elif action == "escalate":
        # Increase approval level
        current_level = claim.get("approval_level")
        if current_level == "L1":
            claim["approval_level"] = "L2"
        elif current_level == "L2":
            claim["approval_level"] = "medical_reviewer"
    
    elif action == "request_info":
        # No stage change, just update notes
        pass
    
    if notes:
        existing_notes = claim.get("notes") or ""
        claim["notes"] = f"{existing_notes}\n{datetime.utcnow().isoformat()}: {notes}".strip()
    
    claim["updated_at"] = datetime.utcnow()
    return claim, None


# Payment Functions
def create_payment(store: dict[str, Any], data: PaymentCreate) -> Tuple[Optional[dict], Optional[str]]:
    """Create a new payment."""
    # Verify claim exists
    claim = store[_CLAIMS].get(data.claim_id)
    if not claim:
        return None, "claim_not_found"
    
    # Verify claim is approved
    if claim.get("status") != "approved":
        return None, "claim_not_approved"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "payment_reference": _next_payment_reference(store),
        **data.model_dump(),
        "status": "pending",
        "payment_date": None,
        "claim_number": claim.get("claim_number"),
        "created_at": now,
        "updated_at": now,
    }
    store[_PAYMENTS][record_id] = record
    return record, None


def get_payment(store: dict[str, Any], payment_id: str) -> Optional[dict]:
    """Get payment by ID with claim info."""
    payment = store[_PAYMENTS].get(payment_id)
    if not payment:
        return None
    
    # Add claim number
    claim = store[_CLAIMS].get(payment.get("claim_id"))
    if claim:
        payment["claim_number"] = claim.get("claim_number")
    
    return payment


def get_payments(
    store: dict[str, Any],
    search: Optional[str] = None,
    status: Optional[str] = None,
    claim_id: Optional[str] = None,
    payment_method: Optional[str] = None,
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    """List payments with filtering, sorting, and pagination."""
    items = list(store[_PAYMENTS].values())

    # Add claim number to each payment
    for item in items:
        claim = store[_CLAIMS].get(item.get("claim_id"))
        if claim:
            item["claim_number"] = claim.get("claim_number")

    # Search
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("payment_reference", "").lower()
        ]

    # Filters
    if status:
        items = [i for i in items if i.get("status") == status]
    if claim_id:
        items = [i for i in items if i.get("claim_id") == claim_id]
    if payment_method:
        items = [i for i in items if i.get("payment_method") == payment_method]

    # Date range filter on payment_date
    if date_from:
        try:
            from_date = date.fromisoformat(date_from)
            items = [i for i in items if i.get("payment_date") and i.get("payment_date") >= from_date]
        except ValueError:
            pass
    if date_to:
        try:
            to_date = date.fromisoformat(date_to)
            items = [i for i in items if i.get("payment_date") and i.get("payment_date") <= to_date]
        except ValueError:
            pass

    # Sort
    reverse = order == "desc"
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_payment(store: dict[str, Any], payment_id: str, data: PaymentUpdate) -> Optional[dict]:
    """Update a payment."""
    record = store[_PAYMENTS].get(payment_id)
    if not record:
        return None
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def process_payment(store: dict[str, Any], payment_id: str) -> Tuple[Optional[dict], Optional[str]]:
    """Process a pending payment."""
    payment = store[_PAYMENTS].get(payment_id)
    if not payment:
        return None, "not_found"
    
    if payment.get("status") != "pending":
        return None, "invalid_status"
    
    today = date.today()
    payment["status"] = "completed"
    payment["payment_date"] = today
    payment["updated_at"] = datetime.utcnow()
    
    # Update associated claim to paid
    claim = store[_CLAIMS].get(payment.get("claim_id"))
    if claim:
        claim["status"] = "paid"
        claim["workflow_stage"] = "closed"
        claim["updated_at"] = datetime.utcnow()
    
    return payment, None


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    """Get dashboard statistics."""
    claims = list(store[_CLAIMS].values())
    payments = list(store[_PAYMENTS].values())
    policyholders = list(store[_POLICYHOLDERS].values())
    
    total_claims = len(claims)
    claims_in_review = sum(1 for c in claims if c.get("status") == "in_review")
    pending_approvals = sum(1 for c in claims if c.get("status") == "pending_approval")
    
    # Claims paid this month
    today = date.today()
    first_of_month = today.replace(day=1)
    claims_paid_this_month = sum(
        1 for c in claims
        if c.get("status") == "paid"
        and isinstance(c.get("updated_at"), datetime)
        and c.get("updated_at").date() >= first_of_month
    )
    
    # Total paid amount
    total_paid_amount = sum(
        p.get("amount", 0) for p in payments
        if p.get("status") == "completed"
    )
    
    # Average processing days
    processed_claims = [
        c for c in claims
        if c.get("status") in ["approved", "denied", "paid"]
    ]
    if processed_claims:
        total_days = 0
        for c in processed_claims:
            created = c.get("created_at")
            updated = c.get("updated_at")
            if isinstance(created, datetime) and isinstance(updated, datetime):
                total_days += (updated - created).days
        average_processing_days = total_days / len(processed_claims) if processed_claims else 0
    else:
        average_processing_days = 0
    
    # Approval rate
    decided_claims = [c for c in claims if c.get("status") in ["approved", "denied", "paid"]]
    approved_claims = [c for c in claims if c.get("status") in ["approved", "paid"]]
    approval_rate = len(approved_claims) / len(decided_claims) if decided_claims else 0
    
    # Active policyholders
    active_policyholders = sum(1 for p in policyholders if p.get("status") == "active")
    
    return {
        "total_claims": total_claims,
        "claims_in_review": claims_in_review,
        "pending_approvals": pending_approvals,
        "claims_paid_this_month": claims_paid_this_month,
        "total_paid_amount": total_paid_amount,
        "average_processing_days": round(average_processing_days, 2),
        "approval_rate": round(approval_rate, 4),
        "active_policyholders": active_policyholders,
    }


def get_recent_claims(store: dict[str, Any], limit: int = 5) -> list:
    """Get most recent claims."""
    claims = list(store[_CLAIMS].values())
    
    # Add policyholder info
    for claim in claims:
        policyholder = store[_POLICYHOLDERS].get(claim.get("policyholder_id"))
        if policyholder:
            claim["policyholder_name"] = f"{policyholder['first_name']} {policyholder['last_name']}"
            claim["member_id"] = policyholder["member_id"]
    
    claims.sort(key=lambda c: c.get("created_at") or "", reverse=True)
    return claims[:limit]


def get_pending_approvals(store: dict[str, Any], limit: int = 5) -> list:
    """Get claims pending approval."""
    claims = [
        c for c in store[_CLAIMS].values()
        if c.get("status") == "pending_approval"
    ]
    
    # Add policyholder info
    for claim in claims:
        policyholder = store[_POLICYHOLDERS].get(claim.get("policyholder_id"))
        if policyholder:
            claim["policyholder_name"] = f"{policyholder['first_name']} {policyholder['last_name']}"
            claim["member_id"] = policyholder["member_id"]
    
    claims.sort(key=lambda c: c.get("created_at") or "")
    return claims[:limit]


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store[_POLICYHOLDERS]:
        return  # Already seeded
    
    today = date.today()
    
    # Create sample policyholders
    policyholders_data = [
        PolicyholderCreate(
            first_name="John",
            last_name="Smith",
            date_of_birth=date(1985, 3, 15),
            email="john.smith@email.com",
            phone="555-123-4567",
            address_line1="123 Main St",
            city="Springfield",
            state="IL",
            postal_code="62701",
            coverage_type="individual",
            coverage_start_date=today - timedelta(days=365),
            annual_deductible=1500.00,
            out_of_pocket_max=6000.00,
        ),
        PolicyholderCreate(
            first_name="Sarah",
            last_name="Johnson",
            date_of_birth=date(1978, 7, 22),
            email="sarah.johnson@email.com",
            phone="555-234-5678",
            address_line1="456 Oak Avenue",
            city="Chicago",
            state="IL",
            postal_code="60601",
            coverage_type="family",
            coverage_start_date=today - timedelta(days=180),
            annual_deductible=3000.00,
            out_of_pocket_max=12000.00,
        ),
        PolicyholderCreate(
            first_name="Michael",
            last_name="Williams",
            date_of_birth=date(1990, 11, 8),
            email="michael.williams@email.com",
            phone="555-345-6789",
            address_line1="789 Pine Road",
            city="Milwaukee",
            state="WI",
            postal_code="53201",
            coverage_type="individual",
            coverage_start_date=today - timedelta(days=90),
            annual_deductible=2000.00,
            out_of_pocket_max=8000.00,
        ),
        PolicyholderCreate(
            first_name="Emily",
            last_name="Davis",
            date_of_birth=date(1982, 4, 30),
            email="emily.davis@email.com",
            phone="555-456-7890",
            address_line1="321 Elm Street",
            city="Madison",
            state="WI",
            postal_code="53701",
            coverage_type="group",
            coverage_start_date=today - timedelta(days=730),
            annual_deductible=1000.00,
            out_of_pocket_max=5000.00,
        ),
    ]
    
    created_policyholders = []
    for data in policyholders_data:
        ph = create_policyholder(store, data)
        created_policyholders.append(ph)
    
    # Update some deductible tracking
    store[_POLICYHOLDERS][created_policyholders[0]["id"]]["deductible_met"] = 750.00
    store[_POLICYHOLDERS][created_policyholders[0]["id"]]["out_of_pocket_spent"] = 1200.00
    store[_POLICYHOLDERS][created_policyholders[1]["id"]]["deductible_met"] = 3000.00
    store[_POLICYHOLDERS][created_policyholders[1]["id"]]["out_of_pocket_spent"] = 4500.00
    
    # Create sample claims
    claims_data = [
        ClaimCreate(
            policyholder_id=created_policyholders[0]["id"],
            service_date=today - timedelta(days=30),
            claim_type="outpatient",
            diagnosis_code="J06.9",
            diagnosis_description="Acute upper respiratory infection",
            procedure_code="99213",
            procedure_description="Office visit, established patient, moderate",
            claim_amount=250.00,
            provider_name="Dr. James Wilson",
            provider_npi="1234567890",
            facility_name="Springfield Medical Center",
        ),
        ClaimCreate(
            policyholder_id=created_policyholders[0]["id"],
            service_date=today - timedelta(days=15),
            claim_type="pharmacy",
            diagnosis_code="J06.9",
            diagnosis_description="Acute upper respiratory infection",
            procedure_code="NDC12345",
            procedure_description="Amoxicillin 500mg",
            claim_amount=45.00,
            provider_name="CVS Pharmacy",
            provider_npi="9876543210",
        ),
        ClaimCreate(
            policyholder_id=created_policyholders[1]["id"],
            service_date=today - timedelta(days=60),
            claim_type="inpatient",
            diagnosis_code="K80.20",
            diagnosis_description="Calculus of gallbladder without cholecystitis",
            procedure_code="47562",
            procedure_description="Laparoscopic cholecystectomy",
            claim_amount=75000.00,
            provider_name="Dr. Lisa Chen",
            provider_npi="5678901234",
            facility_name="Chicago General Hospital",
        ),
        ClaimCreate(
            policyholder_id=created_policyholders[2]["id"],
            service_date=today - timedelta(days=7),
            claim_type="dental",
            diagnosis_code="K02.9",
            diagnosis_description="Dental caries",
            procedure_code="D2391",
            procedure_description="Resin-based composite, one surface, posterior",
            claim_amount=180.00,
            provider_name="Dr. Robert Brown",
            provider_npi="3456789012",
            facility_name="Milwaukee Dental Care",
        ),
        ClaimCreate(
            policyholder_id=created_policyholders[3]["id"],
            service_date=today - timedelta(days=45),
            claim_type="mental_health",
            diagnosis_code="F32.1",
            diagnosis_description="Major depressive disorder, single episode, moderate",
            procedure_code="90834",
            procedure_description="Psychotherapy, 45 minutes",
            claim_amount=150.00,
            provider_name="Dr. Amanda White",
            provider_npi="7890123456",
        ),
    ]
    
    created_claims = []
    for data in claims_data:
        claim, _ = create_claim(store, data)
        created_claims.append(claim)
    
    # Update some claim statuses to show workflow progression
    # Claim 1: Approved and paid
    store[_CLAIMS][created_claims[0]["id"]]["status"] = "paid"
    store[_CLAIMS][created_claims[0]["id"]]["workflow_stage"] = "closed"
    store[_CLAIMS][created_claims[0]["id"]]["approved_amount"] = 200.00
    
    # Claim 2: Approved
    store[_CLAIMS][created_claims[1]["id"]]["status"] = "approved"
    store[_CLAIMS][created_claims[1]["id"]]["workflow_stage"] = "payment"
    store[_CLAIMS][created_claims[1]["id"]]["approved_amount"] = 45.00
    
    # Claim 3: In review (complex)
    store[_CLAIMS][created_claims[2]["id"]]["status"] = "in_review"
    store[_CLAIMS][created_claims[2]["id"]]["workflow_stage"] = "medical_review"
    
    # Claim 4: Pending approval
    store[_CLAIMS][created_claims[3]["id"]]["status"] = "pending_approval"
    store[_CLAIMS][created_claims[3]["id"]]["workflow_stage"] = "approval"
    
    # Claim 5: Submitted
    # (default state, no changes needed)
    
    # Create sample payments
    payments_data = [
        PaymentCreate(
            claim_id=created_claims[0]["id"],
            amount=200.00,
            payment_method="ach",
            payee_name="Dr. James Wilson",
            payee_account_last_four="4567",
        ),
    ]
    
    for data in payments_data:
        # Temporarily set claim to approved for payment creation
        original_status = store[_CLAIMS][data.claim_id]["status"]
        store[_CLAIMS][data.claim_id]["status"] = "approved"
        payment, _ = create_payment(store, data)
        store[_CLAIMS][data.claim_id]["status"] = original_status
        
        # Mark payment as completed
        if payment:
            store[_PAYMENTS][payment["id"]]["status"] = "completed"
            store[_PAYMENTS][payment["id"]]["payment_date"] = today - timedelta(days=5)