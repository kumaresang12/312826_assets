import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    PolicyholderCreate, PolicyholderUpdate,
    ClaimCreate, ClaimUpdate,
    ApprovalCreate, ApprovalUpdate,
    PaymentCreate, PaymentUpdate
)


# Policyholder Functions
def _next_member_id(store: dict[str, Any]) -> str:
    count = len(store["policyholders"])
    return f"MBR-{count + 1:06d}"


def create_policyholder(store: dict[str, Any], data: PolicyholderCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "member_id": _next_member_id(store),
        **data.model_dump(),
        "status": "active",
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
        items = [
            i for i in items
            if search_lower in i.get("first_name", "").lower()
            or search_lower in i.get("last_name", "").lower()
            or search_lower in i.get("member_id", "").lower()
        ]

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
    for field, value in data.model_dump(exclude_unset=True).items():
        if field not in ["member_id", "date_of_birth"]:
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_policyholder(store: dict[str, Any], policyholder_id: str) -> bool:
    if policyholder_id not in store["policyholders"]:
        return False
    
    has_claims = any(
        c.get("policyholder_id") == policyholder_id
        for c in store["claims"].values()
    )
    
    if has_claims:
        store["policyholders"][policyholder_id]["status"] = "inactive"
        store["policyholders"][policyholder_id]["updated_at"] = datetime.utcnow()
    else:
        del store["policyholders"][policyholder_id]
    return True


def verify_policyholder_eligibility(store: dict[str, Any], policyholder_id: str) -> Optional[dict]:
    policyholder = store["policyholders"].get(policyholder_id)
    if not policyholder:
        return None
    
    today = date.today()
    is_active = policyholder.get("status") == "active"
    effective = policyholder.get("effective_date")
    termination = policyholder.get("termination_date")
    
    effective_ok = effective is None or effective <= today
    termination_ok = termination is None or termination >= today
    
    eligible = is_active and effective_ok and termination_ok
    
    return {
        "eligible": eligible,
        "coverage_type": policyholder.get("coverage_type"),
        "effective_date": effective,
        "termination_date": termination,
        "remaining_deductible": policyholder.get("deductible_amount", 0),
        "out_of_pocket_max": policyholder.get("out_of_pocket_max", 0)
    }


# Claim Functions
def _next_claim_number(store: dict[str, Any]) -> str:
    count = len(store["claims"])
    return f"CLM-{count + 1:06d}"


def create_claim(store: dict[str, Any], data: ClaimCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    today = date.today()
    
    policyholder = store["policyholders"].get(data.policyholder_id)
    policyholder_name = ""
    member_id = ""
    if policyholder:
        policyholder_name = f"{policyholder.get('first_name', '')} {policyholder.get('last_name', '')}"
        member_id = policyholder.get("member_id", "")
    
    record = {
        "id": record_id,
        "claim_number": _next_claim_number(store),
        **data.model_dump(),
        "policyholder_name": policyholder_name,
        "member_id": member_id,
        "submitted_date": today,
        "status": "submitted",
        "workflow_stage": "intake",
        "allowed_amount": None,
        "paid_amount": None,
        "patient_responsibility": None,
        "created_at": now,
        "updated_at": now,
    }
    store["claims"][record_id] = record
    return record


def get_claim(store: dict[str, Any], claim_id: str) -> Optional[dict]:
    claim = store["claims"].get(claim_id)
    if claim:
        policyholder = store["policyholders"].get(claim.get("policyholder_id"))
        if policyholder:
            claim["policyholder_name"] = f"{policyholder.get('first_name', '')} {policyholder.get('last_name', '')}"
            claim["member_id"] = policyholder.get("member_id", "")
    return claim


def get_claims(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    workflow_stage: str = None,
    policyholder_id: str = None,
    date_from: str = None,
    date_to: str = None,
    sort_by: str = "submitted_date",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["claims"].values())
    
    for item in items:
        policyholder = store["policyholders"].get(item.get("policyholder_id"))
        if policyholder:
            item["policyholder_name"] = f"{policyholder.get('first_name', '')} {policyholder.get('last_name', '')}"
            item["member_id"] = policyholder.get("member_id", "")

    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("claim_number", "").lower()
            or search_lower in i.get("policyholder_name", "").lower()
        ]

    if status:
        items = [i for i in items if i.get("status") == status]

    if workflow_stage:
        items = [i for i in items if i.get("workflow_stage") == workflow_stage]

    if policyholder_id:
        items = [i for i in items if i.get("policyholder_id") == policyholder_id]

    if date_from:
        try:
            from_date = date.fromisoformat(date_from)
            items = [i for i in items if i.get("submitted_date") and i["submitted_date"] >= from_date]
        except ValueError:
            pass

    if date_to:
        try:
            to_date = date.fromisoformat(date_to)
            items = [i for i in items if i.get("submitted_date") and i["submitted_date"] <= to_date]
        except ValueError:
            pass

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
    for field, value in data.model_dump(exclude_unset=True).items():
        if field not in ["claim_number", "policyholder_id", "submitted_date"]:
            record[field] = value
    record["updated_at"] = datetime.utcnow()
    return record


def delete_claim(store: dict[str, Any], claim_id: str) -> Optional[bool]:
    if claim_id not in store["claims"]:
        return None
    
    claim = store["claims"][claim_id]
    if claim.get("status") != "submitted":
        return False
    
    has_payments = any(
        p.get("claim_id") == claim_id
        for p in store["payments"].values()
    )
    if has_payments:
        return False
    
    del store["claims"][claim_id]
    return True


def advance_claim_workflow(store: dict[str, Any], claim_id: str, action: str, notes: str = None) -> Any:
    claim = store["claims"].get(claim_id)
    if not claim:
        return None
    
    current_stage = claim.get("workflow_stage")
    current_status = claim.get("status")
    
    stage_transitions = {
        "intake": {"approve": ("validation", "under_review"), "deny": ("closed", "denied"), "request_info": ("intake", "under_review")},
        "validation": {"approve": ("triage", "under_review"), "deny": ("closed", "denied"), "request_info": ("validation", "under_review")},
        "triage": {"approve": ("approval", "pending_approval"), "deny": ("closed", "denied"), "escalate": ("approval", "pending_approval")},
        "approval": {"approve": ("payment", "approved"), "deny": ("closed", "denied"), "escalate": ("approval", "pending_approval")},
        "payment": {"approve": ("closed", "paid")},
    }
    
    if current_stage not in stage_transitions:
        return f"Cannot advance from stage: {current_stage}"
    
    if action not in stage_transitions[current_stage]:
        return f"Action '{action}' not allowed in stage '{current_stage}'"
    
    new_stage, new_status = stage_transitions[current_stage][action]
    claim["workflow_stage"] = new_stage
    claim["status"] = new_status
    if notes:
        claim["notes"] = notes
    claim["updated_at"] = datetime.utcnow()
    
    if new_stage == "approval" and action in ["approve", "escalate"]:
        billed_amount = claim.get("billed_amount", 0)
        if billed_amount <= 50000:
            level = "L1"
        elif billed_amount <= 250000:
            level = "L2"
        else:
            level = "medical_reviewer"
        
        approval_data = ApprovalCreate(
            claim_id=claim_id,
            approval_level=level,
            notes=notes
        )
        create_approval(store, approval_data)
    
    return claim


# Approval Functions
def create_approval(store: dict[str, Any], data: ApprovalCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    sla_due = now + timedelta(hours=24)
    
    claim = store["claims"].get(data.claim_id)
    claim_number = claim.get("claim_number", "") if claim else ""
    claim_amount = claim.get("billed_amount", 0) if claim else 0
    
    record = {
        "id": record_id,
        "claim_id": data.claim_id,
        "claim_number": claim_number,
        "claim_amount": claim_amount,
        "approval_level": data.approval_level,
        "status": "pending",
        "reviewer_name": None,
        "decision_notes": None,
        "adjusted_amount": None,
        "sla_due_date": sla_due,
        "is_overdue": False,
        "created_at": now,
        "updated_at": now,
    }
    if data.notes:
        record["decision_notes"] = data.notes
    store["approvals"][record_id] = record
    return record


def get_approval(store: dict[str, Any], approval_id: str) -> Optional[dict]:
    approval = store["approvals"].get(approval_id)
    if approval:
        now = datetime.utcnow()
        approval["is_overdue"] = (
            approval.get("sla_due_date") and
            approval["sla_due_date"] < now and
            approval.get("status") == "pending"
        )
        claim = store["claims"].get(approval.get("claim_id"))
        if claim:
            approval["claim_number"] = claim.get("claim_number", "")
            approval["claim_amount"] = claim.get("billed_amount", 0)
    return approval


def get_approvals(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    approval_level: str = None,
    claim_id: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["approvals"].values())
    now = datetime.utcnow()
    
    for item in items:
        item["is_overdue"] = (
            item.get("sla_due_date") and
            item["sla_due_date"] < now and
            item.get("status") == "pending"
        )
        claim = store["claims"].get(item.get("claim_id"))
        if claim:
            item["claim_number"] = claim.get("claim_number", "")
            item["claim_amount"] = claim.get("billed_amount", 0)

    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("claim_number", "").lower()
        ]

    if status:
        items = [i for i in items if i.get("status") == status]

    if approval_level:
        items = [i for i in items if i.get("approval_level") == approval_level]

    if claim_id:
        items = [i for i in items if i.get("claim_id") == claim_id]

    reverse = (order == "desc")
    if sort_by == "claim_amount":
        items.sort(key=lambda i: i.get("claim_amount") or 0, reverse=reverse)
    else:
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


def update_approval(store: dict[str, Any], approval_id: str, data: ApprovalUpdate) -> Optional[dict]:
    record = store["approvals"].get(approval_id)
    if not record:
        return None
    
    record["status"] = data.decision
    if data.decision_notes:
        record["decision_notes"] = data.decision_notes
    if data.adjusted_amount is not None:
        record["adjusted_amount"] = data.adjusted_amount
    record["updated_at"] = datetime.utcnow()
    
    claim = store["claims"].get(record.get("claim_id"))
    if claim:
        if data.decision == "approved":
            claim["status"] = "approved"
            claim["workflow_stage"] = "payment"
            if data.adjusted_amount is not None:
                claim["allowed_amount"] = data.adjusted_amount
        elif data.decision == "denied":
            claim["status"] = "denied"
            claim["workflow_stage"] = "closed"
        elif data.decision == "escalated":
            current_level = record.get("approval_level")
            next_level = {"L1": "L2", "L2": "medical_reviewer"}.get(current_level, "medical_reviewer")
            approval_data = ApprovalCreate(
                claim_id=record.get("claim_id"),
                approval_level=next_level,
                notes=data.decision_notes
            )
            create_approval(store, approval_data)
        claim["updated_at"] = datetime.utcnow()
    
    now = datetime.utcnow()
    record["is_overdue"] = (
        record.get("sla_due_date") and
        record["sla_due_date"] < now and
        record.get("status") == "pending"
    )
    
    return record


# Payment Functions
def _next_payment_reference(store: dict[str, Any]) -> str:
    count = len(store["payments"])
    return f"PAY-{count + 1:06d}"


def create_payment(store: dict[str, Any], data: PaymentCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    claim = store["claims"].get(data.claim_id)
    claim_number = claim.get("claim_number", "") if claim else ""
    
    record = {
        "id": record_id,
        "payment_reference": _next_payment_reference(store),
        "claim_id": data.claim_id,
        "claim_number": claim_number,
        "amount": data.amount,
        "payment_method": data.payment_method,
        "status": "pending",
        "payee_name": data.payee_name,
        "payee_account_last_four": data.payee_account_last_four,
        "transaction_reference": None,
        "failure_reason": None,
        "processed_date": None,
        "notes": data.notes,
        "created_at": now,
        "updated_at": now,
    }
    store["payments"][record_id] = record
    return record


def get_payment(store: dict[str, Any], payment_id: str) -> Optional[dict]:
    payment = store["payments"].get(payment_id)
    if payment:
        claim = store["claims"].get(payment.get("claim_id"))
        if claim:
            payment["claim_number"] = claim.get("claim_number", "")
    return payment


def get_payments(
    store: dict[str, Any],
    search: str = None,
    status: str = None,
    payment_method: str = None,
    claim_id: str = None,
    date_from: str = None,
    date_to: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store["payments"].values())
    
    for item in items:
        claim = store["claims"].get(item.get("claim_id"))
        if claim:
            item["claim_number"] = claim.get("claim_number", "")

    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("payment_reference", "").lower()
            or search_lower in i.get("claim_number", "").lower()
        ]

    if status:
        items = [i for i in items if i.get("status") == status]

    if payment_method:
        items = [i for i in items if i.get("payment_method") == payment_method]

    if claim_id:
        items = [i for i in items if i.get("claim_id") == claim_id]

    if date_from:
        try:
            from_date = datetime.fromisoformat(date_from)
            items = [i for i in items if i.get("created_at") and i["created_at"] >= from_date]
        except ValueError:
            pass

    if date_to:
        try:
            to_date = datetime.fromisoformat(date_to)
            items = [i for i in items if i.get("created_at") and i["created_at"] <= to_date]
        except ValueError:
            pass

    reverse = (order == "desc")
    if sort_by == "amount":
        items.sort(key=lambda i: i.get("amount") or 0, reverse=reverse)
    else:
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


def update_payment(store: dict[str, Any], payment_id: str, data: PaymentUpdate) -> Optional[dict]:
    record = store["payments"].get(payment_id)
    if not record:
        return None
    
    for field, value in data.model_dump(exclude_unset=True).items():
        record[field] = value
    record["updated_at"] = datetime.utcnow()
    
    if data.status == "completed":
        record["processed_date"] = datetime.utcnow()
        claim = store["claims"].get(record.get("claim_id"))
        if claim:
            claim["status"] = "paid"
            claim["paid_amount"] = record.get("amount")
            claim["workflow_stage"] = "closed"
            claim["updated_at"] = datetime.utcnow()
    
    return record


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    claims = list(store["claims"].values())
    approvals = list(store["approvals"].values())
    policyholders = list(store["policyholders"].values())
    payments = list(store["payments"].values())
    
    total_claims = len(claims)
    pending_claims = sum(1 for c in claims if c.get("status") in ["submitted", "under_review", "pending_approval"])
    approved_claims = sum(1 for c in claims if c.get("status") == "approved")
    denied_claims = sum(1 for c in claims if c.get("status") == "denied")
    pending_approvals = sum(1 for a in approvals if a.get("status") == "pending")
    
    total_paid_amount = sum(
        p.get("amount", 0) for p in payments if p.get("status") == "completed"
    )
    
    processing_days = []
    for c in claims:
        if c.get("status") in ["approved", "paid", "denied"] and c.get("created_at") and c.get("updated_at"):
            days = (c["updated_at"] - c["created_at"]).days
            processing_days.append(days)
    
    average_processing_days = sum(processing_days) / len(processing_days) if processing_days else 0
    active_policyholders = sum(1 for p in policyholders if p.get("status") == "active")
    
    return {
        "total_claims": total_claims,
        "pending_claims": pending_claims,
        "approved_claims": approved_claims,
        "denied_claims": denied_claims,
        "pending_approvals": pending_approvals,
        "total_paid_amount": total_paid_amount,
        "average_processing_days": round(average_processing_days, 2),
        "active_policyholders": active_policyholders
    }


def get_recent_claims(store: dict[str, Any], limit: int = 5) -> list:
    claims = list(store["claims"].values())
    
    for claim in claims:
        policyholder = store["policyholders"].get(claim.get("policyholder_id"))
        if policyholder:
            claim["policyholder_name"] = f"{policyholder.get('first_name', '')} {policyholder.get('last_name', '')}"
            claim["member_id"] = policyholder.get("member_id", "")
    
    claims.sort(key=lambda c: c.get("submitted_date") or date.min, reverse=True)
    return claims[:limit]


# Seed Data
def seed_data() -> None:
    from src.database import get_store
    store = get_store()
    
    if store["policyholders"]:
        return
    
    today = date.today()
    
    ph1 = create_policyholder(store, PolicyholderCreate(
        first_name="John",
        last_name="Smith",
        date_of_birth=date(1985, 3, 15),
        email="john.smith@email.com",
        phone="555-123-4567",
        address_line1="123 Main Street",
        city="Springfield",
        state="IL",
        postal_code="62701",
        country="US",
        coverage_type="individual",
        plan_name="Gold Premium",
        effective_date=today - timedelta(days=365),
        deductible_amount=1500.00,
        out_of_pocket_max=6000.00
    ))
    
    ph2 = create_policyholder(store, PolicyholderCreate(
        first_name="Sarah",
        last_name="Johnson",
        date_of_birth=date(1990, 7, 22),
        email="sarah.johnson@email.com",
        phone="555-987-6543",
        address_line1="456 Oak Avenue",
        address_line2="Apt 201",
        city="Chicago",
        state="IL",
        postal_code="60601",
        country="US",
        coverage_type="family",
        plan_name="Silver Family",
        effective_date=today - timedelta(days=180),
        deductible_amount=2500.00,
        out_of_pocket_max=8000.00
    ))
    
    ph3 = create_policyholder(store, PolicyholderCreate(
        first_name="Michael",
        last_name="Williams",
        date_of_birth=date(1978, 11, 8),
        email="michael.williams@email.com",
        phone="555-456-7890",
        address_line1="789 Pine Road",
        city="Aurora",
        state="IL",
        postal_code="60502",
        country="US",
        coverage_type="group",
        plan_name="Corporate Bronze",
        effective_date=today - timedelta(days=730),
        deductible_amount=3000.00,
        out_of_pocket_max=10000.00
    ))
    
    ph4 = create_policyholder(store, PolicyholderCreate(
        first_name="Emily",
        last_name="Davis",
        date_of_birth=date(1995, 5, 30),
        email="emily.davis@email.com",
        phone="555-321-0987",
        address_line1="321 Elm Street",
        city="Naperville",
        state="IL",
        postal_code="60540",
        country="US",
        coverage_type="individual",
        plan_name="Platinum Plus",
        effective_date=today - timedelta(days=90),
        deductible_amount=500.00,
        out_of_pocket_max=3000.00
    ))
    
    claim1 = create_claim(store, ClaimCreate(
        policyholder_id=ph1["id"],
        service_date=today - timedelta(days=14),
        claim_type="medical",
        diagnosis_code="J06.9",
        diagnosis_description="Acute upper respiratory infection",
        procedure_code="99213",
        procedure_description="Office visit, established patient",
        billed_amount=250.00,
        provider_name="Dr. Robert Chen",
        provider_npi="1234567890",
        facility_name="Springfield Medical Center"
    ))
    
    claim2 = create_claim(store, ClaimCreate(
        policyholder_id=ph2["id"],
        service_date=today - timedelta(days=7),
        claim_type="dental",
        diagnosis_code="K02.9",
        diagnosis_description="Dental caries",
        procedure_code="D2391",
        procedure_description="Resin-based composite - one surface",
        billed_amount=350.00,
        provider_name="Dr. Lisa Park, DDS",
        provider_npi="2345678901",
        facility_name="Chicago Dental Associates"
    ))
    
    claim3 = create_claim(store, ClaimCreate(
        policyholder_id=ph3["id"],
        service_date=today - timedelta(days=21),
        claim_type="medical",
        diagnosis_code="M54.5",
        diagnosis_description="Low back pain",
        procedure_code="97110",
        procedure_description="Therapeutic exercises",
        billed_amount=75000.00,
        provider_name="Dr. James Wilson",
        provider_npi="3456789012",
        facility_name="Aurora Physical Therapy"
    ))
    
    claim4 = create_claim(store, ClaimCreate(
        policyholder_id=ph4["id"],
        service_date=today - timedelta(days=3),
        claim_type="vision",
        diagnosis_code="H52.1",
        diagnosis_description="Myopia",
        procedure_code="92015",
        procedure_description="Refraction",
        billed_amount=150.00,
        provider_name="Dr. Amanda Lee, OD",
        provider_npi="4567890123",
        facility_name="Naperville Eye Care"
    ))
    
    claim5 = create_claim(store, ClaimCreate(
        policyholder_id=ph1["id"],
        service_date=today - timedelta(days=30),
        claim_type="pharmacy",
        diagnosis_code="J45.20",
        diagnosis_description="Mild intermittent asthma",
        procedure_code="90834",
        procedure_description="Prescription medication",
        billed_amount=85.00,
        provider_name="CVS Pharmacy",
        provider_npi="5678901234"
    ))
    
    store["claims"][claim1["id"]]["status"] = "under_review"
    store["claims"][claim1["id"]]["workflow_stage"] = "validation"
    
    store["claims"][claim2["id"]]["status"] = "pending_approval"
    store["claims"][claim2["id"]]["workflow_stage"] = "approval"
    
    store["claims"][claim3["id"]]["status"] = "approved"
    store["claims"][claim3["id"]]["workflow_stage"] = "payment"
    store["claims"][claim3["id"]]["allowed_amount"] = 65000.00
    
    store["claims"][claim5["id"]]["status"] = "paid"
    store["claims"][claim5["id"]]["workflow_stage"] = "closed"
    store["claims"][claim5["id"]]["allowed_amount"] = 85.00
    store["claims"][claim5["id"]]["paid_amount"] = 85.00
    
    approval1 = create_approval(store, ApprovalCreate(
        claim_id=claim2["id"],
        approval_level="L1",
        notes="Standard dental claim review"
    ))
    
    approval2 = create_approval(store, ApprovalCreate(
        claim_id=claim3["id"],
        approval_level="L2",
        notes="High-value claim requiring L2 review"
    ))
    store["approvals"][approval2["id"]]["status"] = "approved"
    store["approvals"][approval2["id"]]["decision_notes"] = "Approved with adjustment"
    store["approvals"][approval2["id"]]["adjusted_amount"] = 65000.00
    
    payment1 = create_payment(store, PaymentCreate(
        claim_id=claim5["id"],
        amount=85.00,
        payment_method="ACH",
        payee_name="John Smith",
        payee_account_last_four="4321"
    ))
    store["payments"][payment1["id"]]["status"] = "completed"
    store["payments"][payment1["id"]]["processed_date"] = datetime.utcnow() - timedelta(days=25)
    store["payments"][payment1["id"]]["transaction_reference"] = "TXN-20240115-001"