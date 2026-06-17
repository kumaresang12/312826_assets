import uuid
import random
import string
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    PolicyholderCreate, PolicyholderUpdate,
    ClaimCreate, ClaimUpdate, ClaimApproval, ClaimDenial,
    PaymentCreate, PaymentUpdate
)

POLICYHOLDERS = "policyholders"
CLAIMS = "claims"
PAYMENTS = "payments"


def _generate_member_id() -> str:
    return f"MBR-{random.randint(100000, 999999)}"


def _generate_claim_number() -> str:
    chars = string.ascii_uppercase + string.digits
    return f"CLM-{''.join(random.choices(chars, k=8))}"


def _generate_payment_number() -> str:
    chars = string.ascii_uppercase + string.digits
    return f"PAY-{''.join(random.choices(chars, k=8))}"


def _determine_approval_level(billed_amount: float) -> str:
    if billed_amount <= 50000:
        return "L1"
    elif billed_amount <= 250000:
        return "L2"
    else:
        return "medical_review"


# Policyholder functions
def create_policyholder(store: dict[str, Any], data: PolicyholderCreate) -> dict:
    # Check email uniqueness
    for ph in store[POLICYHOLDERS].values():
        if ph["email"].lower() == data.email.lower():
            return {"error": "Email already exists"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "member_id": _generate_member_id(),
        **data.model_dump(),
        "status": "active",
        "created_at": now,
        "updated_at": now,
    }
    
    # Set coverage_start_date to today if not provided
    if record["coverage_start_date"] is None:
        record["coverage_start_date"] = date.today()
    
    store[POLICYHOLDERS][record_id] = record
    return record


def get_policyholder(store: dict[str, Any], policyholder_id: str) -> Optional[dict]:
    return store[POLICYHOLDERS].get(policyholder_id)


def get_policyholders(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[POLICYHOLDERS].values())
    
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
    
    # Sort
    reverse = (order == "desc")
    items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
    # Paginate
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
    record = store[POLICYHOLDERS].get(policyholder_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    # Check email uniqueness if changing email
    if "email" in update_data:
        for ph in store[POLICYHOLDERS].values():
            if ph["id"] != policyholder_id and ph["email"].lower() == update_data["email"].lower():
                return {"error": "Email already exists"}
    
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_policyholder(store: dict[str, Any], policyholder_id: str) -> Optional[dict]:
    if policyholder_id not in store[POLICYHOLDERS]:
        return None
    
    # Check for existing claims
    for claim in store[CLAIMS].values():
        if claim["policyholder_id"] == policyholder_id:
            return {"error": "Cannot delete policyholder with existing claims"}
    
    del store[POLICYHOLDERS][policyholder_id]
    return {"success": True}


# Claim functions
def create_claim(store: dict[str, Any], data: ClaimCreate) -> dict:
    # Validate policyholder exists
    policyholder = store[POLICYHOLDERS].get(data.policyholder_id)
    if not policyholder:
        return {"error": "Policyholder not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "claim_number": _generate_claim_number(),
        **data.model_dump(),
        "status": "submitted",
        "approval_level": _determine_approval_level(data.billed_amount),
        "approved_amount": None,
        "denial_reason": None,
        "submitted_at": now,
        "reviewed_at": None,
        "policyholder_name": f"{policyholder['first_name']} {policyholder['last_name']}",
        "member_id": policyholder["member_id"],
        "created_at": now,
        "updated_at": now,
    }
    
    store[CLAIMS][record_id] = record
    return record


def get_claim(store: dict[str, Any], claim_id: str) -> Optional[dict]:
    claim = store[CLAIMS].get(claim_id)
    if not claim:
        return None
    
    # Enrich with policyholder details
    policyholder = store[POLICYHOLDERS].get(claim["policyholder_id"])
    if policyholder:
        claim["policyholder_name"] = f"{policyholder['first_name']} {policyholder['last_name']}"
        claim["member_id"] = policyholder["member_id"]
    
    return claim


def get_claims(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    policyholder_id: str = None,
    claim_type: str = None,
    date_from: date = None,
    date_to: date = None,
    sort_by: str = "submitted_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[CLAIMS].values())
    
    # Enrich with policyholder details
    for item in items:
        policyholder = store[POLICYHOLDERS].get(item["policyholder_id"])
        if policyholder:
            item["policyholder_name"] = f"{policyholder['first_name']} {policyholder['last_name']}"
            item["member_id"] = policyholder["member_id"]
    
    # Search
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("claim_number", "").lower()
            or search_lower in i.get("diagnosis_code", "").lower()
        ]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by policyholder_id
    if policyholder_id:
        items = [i for i in items if i.get("policyholder_id") == policyholder_id]
    
    # Filter by claim_type
    if claim_type:
        items = [i for i in items if i.get("claim_type") == claim_type]
    
    # Date range filter on service_date
    if date_from:
        items = [i for i in items if i.get("service_date") and i["service_date"] >= date_from]
    if date_to:
        items = [i for i in items if i.get("service_date") and i["service_date"] <= date_to]
    
    # Sort
    reverse = (order == "desc")
    
    def sort_key(i):
        val = i.get(sort_by)
        if val is None:
            return "" if isinstance(val, str) else 0
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    # Paginate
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
    record = store[CLAIMS].get(claim_id)
    if not record:
        return None
    
    # Can only update claims in 'submitted' or 'in_review' status
    if record["status"] not in ["submitted", "in_review"]:
        return {"error": "Can only update claims in submitted or in_review status"}
    
    update_data = data.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        record[field] = value
    
    # Recalculate approval level if billed_amount changed
    if "billed_amount" in update_data:
        record["approval_level"] = _determine_approval_level(record["billed_amount"])
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_claim(store: dict[str, Any], claim_id: str) -> Optional[dict]:
    record = store[CLAIMS].get(claim_id)
    if not record:
        return None
    
    # Only allow deletion of claims in 'submitted' status
    if record["status"] != "submitted":
        return {"error": "Can only delete claims in submitted status"}
    
    # Check for linked payments
    for payment in store[PAYMENTS].values():
        if payment["claim_id"] == claim_id:
            return {"error": "Cannot delete claim with existing payments"}
    
    del store[CLAIMS][claim_id]
    return {"success": True}


def approve_claim(store: dict[str, Any], claim_id: str, data: ClaimApproval) -> Optional[dict]:
    record = store[CLAIMS].get(claim_id)
    if not record:
        return None
    
    # Validate claim status
    if record["status"] not in ["in_review", "pending_approval"]:
        return {"error": "Can only approve claims in in_review or pending_approval status"}
    
    # Approved amount cannot exceed billed amount
    if data.approved_amount > record["billed_amount"]:
        return {"error": "Approved amount cannot exceed billed amount"}
    
    record["status"] = "approved"
    record["approved_amount"] = data.approved_amount
    record["reviewed_at"] = datetime.utcnow()
    record["updated_at"] = datetime.utcnow()
    
    if data.approval_notes:
        record["notes"] = (record.get("notes") or "") + f"\nApproval Notes: {data.approval_notes}"
    
    return record


def deny_claim(store: dict[str, Any], claim_id: str, data: ClaimDenial) -> Optional[dict]:
    record = store[CLAIMS].get(claim_id)
    if not record:
        return None
    
    # Validate claim status
    if record["status"] not in ["in_review", "pending_approval"]:
        return {"error": "Can only deny claims in in_review or pending_approval status"}
    
    record["status"] = "denied"
    record["denial_reason"] = data.denial_reason
    record["reviewed_at"] = datetime.utcnow()
    record["updated_at"] = datetime.utcnow()
    
    return record


# Payment functions
def create_payment(store: dict[str, Any], data: PaymentCreate) -> dict:
    # Validate claim exists
    claim = store[CLAIMS].get(data.claim_id)
    if not claim:
        return {"error": "Claim not found"}
    
    # Validate claim status is approved
    if claim["status"] != "approved":
        return {"error": "Can only create payment for approved claims"}
    
    # Check payment amount doesn't exceed remaining approved amount
    completed_payments = sum(
        p["amount"] for p in store[PAYMENTS].values()
        if p["claim_id"] == data.claim_id and p["status"] == "completed"
    )
    remaining = (claim.get("approved_amount") or 0) - completed_payments
    
    if data.amount > remaining:
        return {"error": f"Payment amount exceeds remaining approved amount ({remaining})"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "payment_number": _generate_payment_number(),
        **data.model_dump(),
        "status": "pending",
        "transaction_reference": None,
        "payment_date": None,
        "claim_number": claim["claim_number"],
        "created_at": now,
        "updated_at": now,
    }
    
    store[PAYMENTS][record_id] = record
    return record


def get_payment(store: dict[str, Any], payment_id: str) -> Optional[dict]:
    payment = store[PAYMENTS].get(payment_id)
    if not payment:
        return None
    
    # Enrich with claim number
    claim = store[CLAIMS].get(payment["claim_id"])
    if claim:
        payment["claim_number"] = claim["claim_number"]
    
    return payment


def get_payments(
    store: dict[str, Any],
    claim_id: str = None,
    status: str = None,
    payment_method: str = None,
    date_from: date = None,
    date_to: date = None,
    sort_by: str = "payment_date",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[PAYMENTS].values())
    
    # Enrich with claim number
    for item in items:
        claim = store[CLAIMS].get(item["claim_id"])
        if claim:
            item["claim_number"] = claim["claim_number"]
    
    # Filter by claim_id
    if claim_id:
        items = [i for i in items if i.get("claim_id") == claim_id]
    
    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]
    
    # Filter by payment_method
    if payment_method:
        items = [i for i in items if i.get("payment_method") == payment_method]
    
    # Date range filter on payment_date
    if date_from:
        items = [
            i for i in items
            if i.get("payment_date") and i["payment_date"].date() >= date_from
        ]
    if date_to:
        items = [
            i for i in items
            if i.get("payment_date") and i["payment_date"].date() <= date_to
        ]
    
    # Sort
    reverse = (order == "desc")
    
    def sort_key(i):
        val = i.get(sort_by)
        if val is None:
            if sort_by in ["amount"]:
                return 0
            return ""
        return val
    
    items.sort(key=sort_key, reverse=reverse)
    
    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size
    }


def update_payment(store: dict[str, Any], payment_id: str, data: PaymentUpdate) -> Optional[dict]:
    record = store[PAYMENTS].get(payment_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    
    old_status = record["status"]
    
    for field, value in update_data.items():
        record[field] = value
    
    # If status changed to completed, set payment_date and check if claim should be marked paid
    if "status" in update_data and update_data["status"] == "completed" and old_status != "completed":
        record["payment_date"] = datetime.utcnow()
        
        # Check if total completed payments >= approved_amount
        claim = store[CLAIMS].get(record["claim_id"])
        if claim:
            completed_payments = sum(
                p["amount"] for p in store[PAYMENTS].values()
                if p["claim_id"] == record["claim_id"] and p["status"] == "completed"
            )
            if completed_payments >= (claim.get("approved_amount") or 0):
                claim["status"] = "paid"
                claim["updated_at"] = datetime.utcnow()
    
    record["updated_at"] = datetime.utcnow()
    return record


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    claims = list(store[CLAIMS].values())
    policyholders = list(store[POLICYHOLDERS].values())
    payments = list(store[PAYMENTS].values())
    
    total_claims = len(claims)
    claims_submitted = sum(1 for c in claims if c["status"] == "submitted")
    claims_in_review = sum(1 for c in claims if c["status"] == "in_review")
    claims_pending_approval = sum(1 for c in claims if c["status"] == "pending_approval")
    claims_approved = sum(1 for c in claims if c["status"] == "approved")
    claims_denied = sum(1 for c in claims if c["status"] == "denied")
    claims_paid = sum(1 for c in claims if c["status"] == "paid")
    
    total_billed_amount = sum(c.get("billed_amount", 0) for c in claims)
    total_approved_amount = sum(c.get("approved_amount", 0) or 0 for c in claims)
    total_paid_amount = sum(
        p.get("amount", 0) for p in payments if p["status"] == "completed"
    )
    
    active_policyholders = sum(1 for p in policyholders if p["status"] == "active")
    pending_payments = sum(1 for p in payments if p["status"] == "pending")
    
    return {
        "total_claims": total_claims,
        "claims_submitted": claims_submitted,
        "claims_in_review": claims_in_review,
        "claims_pending_approval": claims_pending_approval,
        "claims_approved": claims_approved,
        "claims_denied": claims_denied,
        "claims_paid": claims_paid,
        "total_billed_amount": total_billed_amount,
        "total_approved_amount": total_approved_amount,
        "total_paid_amount": total_paid_amount,
        "active_policyholders": active_policyholders,
        "pending_payments": pending_payments,
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store[POLICYHOLDERS]:
        return  # Already seeded
    
    # Create sample policyholders
    ph1_data = PolicyholderCreate(
        first_name="John",
        last_name="Smith",
        date_of_birth=date(1985, 3, 15),
        email="john.smith@email.com",
        phone="555-0101",
        address_line1="123 Main St",
        city="New York",
        state="NY",
        zip_code="10001",
        plan_type="premium",
        coverage_start_date=date.today() - timedelta(days=365),
        coverage_end_date=date.today() + timedelta(days=365),
        group_number="GRP-001"
    )
    ph1 = create_policyholder(store, ph1_data)
    
    ph2_data = PolicyholderCreate(
        first_name="Sarah",
        last_name="Johnson",
        date_of_birth=date(1990, 7, 22),
        email="sarah.johnson@email.com",
        phone="555-0102",
        address_line1="456 Oak Ave",
        city="Los Angeles",
        state="CA",
        zip_code="90001",
        plan_type="standard",
        coverage_start_date=date.today() - timedelta(days=180),
        coverage_end_date=date.today() + timedelta(days=545),
        group_number="GRP-002"
    )
    ph2 = create_policyholder(store, ph2_data)
    
    ph3_data = PolicyholderCreate(
        first_name="Michael",
        last_name="Williams",
        date_of_birth=date(1978, 11, 8),
        email="michael.williams@email.com",
        phone="555-0103",
        address_line1="789 Pine Rd",
        city="Chicago",
        state="IL",
        zip_code="60601",
        plan_type="platinum",
        coverage_start_date=date.today() - timedelta(days=730),
        coverage_end_date=date.today() + timedelta(days=180),
        group_number="GRP-001"
    )
    ph3 = create_policyholder(store, ph3_data)
    
    ph4_data = PolicyholderCreate(
        first_name="Emily",
        last_name="Brown",
        date_of_birth=date(1995, 5, 30),
        email="emily.brown@email.com",
        phone="555-0104",
        address_line1="321 Elm Blvd",
        city="Houston",
        state="TX",
        zip_code="77001",
        plan_type="basic",
        coverage_start_date=date.today() - timedelta(days=90),
        coverage_end_date=date.today() + timedelta(days=640),
    )
    ph4 = create_policyholder(store, ph4_data)
    
    # Create sample claims
    claim1_data = ClaimCreate(
        policyholder_id=ph1["id"],
        claim_type="outpatient",
        service_date=date.today() - timedelta(days=30),
        diagnosis_code="J06.9",
        diagnosis_description="Acute upper respiratory infection",
        procedure_code="99213",
        procedure_description="Office visit, established patient",
        billed_amount=250.00,
        provider_name="Dr. Robert Chen",
        provider_npi="1234567890",
        facility_name="City Medical Center"
    )
    claim1 = create_claim(store, claim1_data)
    
    # Update claim1 to in_review status for testing
    claim1["status"] = "in_review"
    
    claim2_data = ClaimCreate(
        policyholder_id=ph2["id"],
        claim_type="pharmacy",
        service_date=date.today() - timedelta(days=15),
        diagnosis_code="E11.9",
        diagnosis_description="Type 2 diabetes mellitus without complications",
        procedure_code="NDC123456",
        procedure_description="Metformin 500mg 60 tablets",
        billed_amount=45.00,
        provider_name="CVS Pharmacy",
        provider_npi="9876543210"
    )
    claim2 = create_claim(store, claim2_data)
    
    # Approve claim2 for payment testing
    claim2["status"] = "approved"
    claim2["approved_amount"] = 40.00
    claim2["reviewed_at"] = datetime.utcnow()
    
    claim3_data = ClaimCreate(
        policyholder_id=ph3["id"],
        claim_type="inpatient",
        service_date=date.today() - timedelta(days=60),
        diagnosis_code="I21.0",
        diagnosis_description="Acute myocardial infarction",
        procedure_code="33533",
        procedure_description="Coronary artery bypass surgery",
        billed_amount=125000.00,
        provider_name="Dr. Amanda Foster",
        provider_npi="5678901234",
        facility_name="Metropolitan Heart Hospital"
    )
    claim3 = create_claim(store, claim3_data)
    
    claim4_data = ClaimCreate(
        policyholder_id=ph1["id"],
        claim_type="dental",
        service_date=date.today() - timedelta(days=7),
        diagnosis_code="K02.1",
        diagnosis_description="Dental caries on pit and fissure surface",
        procedure_code="D2391",
        procedure_description="Resin-based composite filling",
        billed_amount=180.00,
        provider_name="Dr. Lisa Park DDS",
        provider_npi="4567890123",
        facility_name="Smile Dental Clinic"
    )
    claim4 = create_claim(store, claim4_data)
    
    # Mark claim4 as pending_approval
    claim4["status"] = "pending_approval"
    
    claim5_data = ClaimCreate(
        policyholder_id=ph4["id"],
        claim_type="vision",
        service_date=date.today() - timedelta(days=45),
        diagnosis_code="H52.1",
        diagnosis_description="Myopia",
        procedure_code="92014",
        procedure_description="Comprehensive eye examination",
        billed_amount=150.00,
        provider_name="Dr. James Wilson OD",
        provider_npi="3456789012",
        facility_name="Clear Vision Optometry"
    )
    claim5 = create_claim(store, claim5_data)
    
    # Create sample payments
    payment1_data = PaymentCreate(
        claim_id=claim2["id"],
        amount=40.00,
        payment_method="ach",
        payee_name="Sarah Johnson",
        payee_account_last4="4567",
        notes="Standard pharmacy reimbursement"
    )
    payment1 = create_payment(store, payment1_data)
    
    # Mark payment as completed
    payment1["status"] = "completed"
    payment1["payment_date"] = datetime.utcnow()
    payment1["transaction_reference"] = "ACH-2024-001234"
    
    # Update claim2 to paid since payment is completed
    claim2["status"] = "paid"