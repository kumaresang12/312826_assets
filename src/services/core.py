import uuid
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    ClaimCreateRequest,
    ClaimUpdateRequest,
    AdjudicationRequest,
    DocumentCreateRequest,
    PaymentCreateRequest,
    PaymentUpdateRequest,
)
from src.database import get_store

_claim_counter = 0


def _next_claim_number(store: dict[str, Any]) -> str:
    global _claim_counter
    _claim_counter = max(_claim_counter, len(store["claims"]))
    _claim_counter += 1
    return f"CLM-{_claim_counter:06d}"


def _calculate_due_date(claim_type: str, created_at: datetime) -> date:
    sla_days = {
        "health": 5,
        "property": 60,
        "auto": 15,
        "life": 30,
    }
    days = sla_days.get(claim_type, 30)
    return (created_at + timedelta(days=days)).date()


def _is_claim_overdue(claim: dict) -> bool:
    if claim["status"] in ["approved", "denied", "paid"]:
        return False
    due_date = claim["due_date"]
    if isinstance(due_date, str):
        due_date = date.fromisoformat(due_date)
    return due_date < date.today()


def _enrich_claim(claim: dict) -> dict:
    enriched = claim.copy()
    enriched["is_overdue"] = _is_claim_overdue(claim)
    return enriched


# Claim Functions
def create_claim(store: dict[str, Any], data: ClaimCreateRequest) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    claim_number = _next_claim_number(store)
    due_date = _calculate_due_date(data.claim_type, now)

    record = {
        "id": record_id,
        "claim_number": claim_number,
        "policyholder_name": data.policyholder_name,
        "policyholder_email": data.policyholder_email,
        "policy_number": data.policy_number,
        "claim_type": data.claim_type,
        "status": "submitted",
        "claim_amount": data.claim_amount,
        "approved_amount": None,
        "incident_date": data.incident_date,
        "description": data.description,
        "adjuster_notes": None,
        "due_date": due_date,
        "created_at": now,
        "updated_at": now,
    }
    store["claims"][record_id] = record
    return _enrich_claim(record)


def get_claim(store: dict[str, Any], claim_id: str) -> Optional[dict]:
    claim = store["claims"].get(claim_id)
    if claim:
        return _enrich_claim(claim)
    return None


def get_claims(
    store: dict[str, Any],
    status: Optional[str] = None,
    claim_type: Optional[str] = None,
    policyholder_name: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["claims"].values())

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Filter by claim_type
    if claim_type:
        items = [i for i in items if i.get("claim_type") == claim_type]

    # Filter by policyholder_name (case-insensitive partial match)
    if policyholder_name:
        search_lower = policyholder_name.lower()
        items = [i for i in items if search_lower in str(i.get("policyholder_name", "")).lower()]

    # Sort
    reverse = order == "desc"

    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            if sort_by in ["claim_amount"]:
                return 0
            return ""
        return val

    items.sort(key=sort_key, reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    # Enrich with is_overdue
    enriched = [_enrich_claim(c) for c in paginated]

    return {
        "items": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_claim(store: dict[str, Any], claim_id: str, data: ClaimUpdateRequest) -> Optional[dict]:
    record = store["claims"].get(claim_id)
    if not record:
        return None

    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value

    record["updated_at"] = datetime.utcnow()
    return _enrich_claim(record)


def delete_claim(store: dict[str, Any], claim_id: str) -> str:
    if claim_id not in store["claims"]:
        return "not_found"

    # Check for existing payments
    payments = [p for p in store["payments"].values() if p.get("claim_id") == claim_id]
    if payments:
        return "has_payments"

    # Delete associated documents
    docs_to_delete = [d["id"] for d in store["documents"].values() if d.get("claim_id") == claim_id]
    for doc_id in docs_to_delete:
        del store["documents"][doc_id]

    del store["claims"][claim_id]
    return "success"


def adjudicate_claim(store: dict[str, Any], claim_id: str, data: AdjudicationRequest):
    record = store["claims"].get(claim_id)
    if not record:
        return "not_found"

    if record["status"] not in ["submitted", "under_review"]:
        return "invalid_status"

    if data.decision == "approved":
        if data.approved_amount is None:
            return "approved_amount_required"
        if data.approved_amount > record["claim_amount"]:
            return "approved_amount_exceeds"
        record["approved_amount"] = data.approved_amount
        record["status"] = "approved"
    else:
        record["status"] = "denied"
        record["approved_amount"] = None

    record["adjuster_notes"] = data.adjuster_notes
    record["updated_at"] = datetime.utcnow()

    return _enrich_claim(record)


# Document Functions
def create_document(store: dict[str, Any], data: DocumentCreateRequest):
    # Verify claim exists
    if data.claim_id not in store["claims"]:
        return "claim_not_found"

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()

    record = {
        "id": record_id,
        "claim_id": data.claim_id,
        "file_name": data.file_name,
        "document_type": data.document_type,
        "file_url": data.file_url,
        "file_size_bytes": data.file_size_bytes,
        "created_at": now,
    }
    store["documents"][record_id] = record
    return record


def get_document(store: dict[str, Any], document_id: str) -> Optional[dict]:
    return store["documents"].get(document_id)


def get_documents(
    store: dict[str, Any],
    claim_id: Optional[str] = None,
    document_type: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["documents"].values())

    # Filter by claim_id
    if claim_id:
        items = [i for i in items if i.get("claim_id") == claim_id]

    # Filter by document_type
    if document_type:
        items = [i for i in items if i.get("document_type") == document_type]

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
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def delete_document(store: dict[str, Any], document_id: str) -> bool:
    if document_id not in store["documents"]:
        return False
    del store["documents"][document_id]
    return True


# Payment Functions
def _get_claim_payments_total(store: dict[str, Any], claim_id: str) -> float:
    payments = [p for p in store["payments"].values() if p.get("claim_id") == claim_id]
    return sum(p.get("amount", 0) for p in payments)


def _get_claim_completed_payments_total(store: dict[str, Any], claim_id: str) -> float:
    payments = [
        p for p in store["payments"].values() if p.get("claim_id") == claim_id and p.get("status") == "completed"
    ]
    return sum(p.get("amount", 0) for p in payments)


def create_payment(store: dict[str, Any], data: PaymentCreateRequest):
    # Verify claim exists
    claim = store["claims"].get(data.claim_id)
    if not claim:
        return "claim_not_found"

    # Verify claim is approved
    if claim["status"] != "approved":
        return "claim_not_approved"

    # Check remaining balance
    existing_total = _get_claim_payments_total(store, data.claim_id)
    approved_amount = claim.get("approved_amount", 0) or 0
    remaining = approved_amount - existing_total

    if data.amount > remaining:
        return "amount_exceeds_remaining"

    record_id = str(uuid.uuid4())
    now = datetime.utcnow()

    record = {
        "id": record_id,
        "claim_id": data.claim_id,
        "amount": data.amount,
        "payment_method": data.payment_method,
        "status": "pending",
        "payee_name": data.payee_name,
        "payee_account_last_four": data.payee_account_last_four,
        "transaction_reference": None,
        "created_at": now,
        "updated_at": now,
    }
    store["payments"][record_id] = record
    return record


def get_payment(store: dict[str, Any], payment_id: str) -> Optional[dict]:
    return store["payments"].get(payment_id)


def get_payments(
    store: dict[str, Any],
    claim_id: Optional[str] = None,
    status: Optional[str] = None,
    payment_method: Optional[str] = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["payments"].values())

    # Filter by claim_id
    if claim_id:
        items = [i for i in items if i.get("claim_id") == claim_id]

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Filter by payment_method
    if payment_method:
        items = [i for i in items if i.get("payment_method") == payment_method]

    # Sort
    reverse = order == "desc"

    def sort_key(item):
        val = item.get(sort_by)
        if val is None:
            if sort_by == "amount":
                return 0
            return ""
        return val

    items.sort(key=sort_key, reverse=reverse)

    # Paginate
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start : start + page_size]

    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 0,
    }


def update_payment(store: dict[str, Any], payment_id: str, data: PaymentUpdateRequest):
    record = store["payments"].get(payment_id)
    if not record:
        return "not_found"

    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value

    record["updated_at"] = datetime.utcnow()

    # Check if payment completed and should update claim status
    if record.get("status") == "completed":
        claim_id = record.get("claim_id")
        claim = store["claims"].get(claim_id)
        if claim:
            completed_total = _get_claim_completed_payments_total(store, claim_id)
            approved_amount = claim.get("approved_amount", 0) or 0
            if completed_total >= approved_amount:
                claim["status"] = "paid"
                claim["updated_at"] = datetime.utcnow()

    return record


# Dashboard Functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    claims = list(store["claims"].values())
    payments = list(store["payments"].values())

    total_claims = len(claims)

    claims_submitted = sum(1 for c in claims if c.get("status") == "submitted")
    claims_under_review = sum(1 for c in claims if c.get("status") == "under_review")
    claims_approved = sum(1 for c in claims if c.get("status") == "approved")
    claims_denied = sum(1 for c in claims if c.get("status") == "denied")
    claims_paid = sum(1 for c in claims if c.get("status") == "paid")

    overdue_claims = sum(1 for c in claims if _is_claim_overdue(c))

    total_claim_amount = sum(c.get("claim_amount", 0) or 0 for c in claims)
    total_approved_amount = sum(c.get("approved_amount", 0) or 0 for c in claims if c.get("approved_amount"))

    total_paid_amount = sum(p.get("amount", 0) or 0 for p in payments if p.get("status") == "completed")

    pending_payments = sum(1 for p in payments if p.get("status") == "pending")

    return {
        "total_claims": total_claims,
        "claims_submitted": claims_submitted,
        "claims_under_review": claims_under_review,
        "claims_approved": claims_approved,
        "claims_denied": claims_denied,
        "claims_paid": claims_paid,
        "overdue_claims": overdue_claims,
        "total_claim_amount": total_claim_amount,
        "total_approved_amount": total_approved_amount,
        "total_paid_amount": total_paid_amount,
        "pending_payments": pending_payments,
    }


# Seed Data
def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store["claims"]:
        return  # Already seeded

    from src.schemas import ClaimCreateRequest, DocumentCreateRequest, PaymentCreateRequest

    # Create sample claims
    claim1_data = ClaimCreateRequest(
        policyholder_name="John Smith",
        policyholder_email="john.smith@email.com",
        policy_number="POL-2024-001",
        claim_type="health",
        claim_amount=5000.00,
        incident_date=date.today() - timedelta(days=10),
        description="Emergency room visit due to acute appendicitis. Required surgery and 3-day hospital stay.",
    )
    claim1 = create_claim(store, claim1_data)

    claim2_data = ClaimCreateRequest(
        policyholder_name="Sarah Johnson",
        policyholder_email="sarah.johnson@email.com",
        policy_number="POL-2024-002",
        claim_type="auto",
        claim_amount=12500.00,
        incident_date=date.today() - timedelta(days=5),
        description="Rear-end collision at intersection. Front bumper damage and airbag deployment.",
    )
    claim2 = create_claim(store, claim2_data)

    claim3_data = ClaimCreateRequest(
        policyholder_name="Michael Brown",
        policyholder_email="michael.brown@email.com",
        policy_number="POL-2024-003",
        claim_type="property",
        claim_amount=75000.00,
        incident_date=date.today() - timedelta(days=30),
        description="Water damage from burst pipe. Affected basement and first floor. Requires extensive repairs.",
    )
    claim3 = create_claim(store, claim3_data)

    claim4_data = ClaimCreateRequest(
        policyholder_name="Emily Davis",
        policyholder_email="emily.davis@email.com",
        policy_number="POL-2024-004",
        claim_type="life",
        claim_amount=250000.00,
        incident_date=date.today() - timedelta(days=15),
        description="Life insurance claim for beneficiary payout following policyholder passing.",
    )
    claim4 = create_claim(store, claim4_data)

    # Approve some claims for payment testing
    adjudication1 = AdjudicationRequest(
        decision="approved", approved_amount=4500.00, adjuster_notes="Claim verified. Approved for hospital expenses."
    )
    adjudicate_claim(store, claim1["id"], adjudication1)

    adjudication2 = AdjudicationRequest(
        decision="approved",
        approved_amount=10000.00,
        adjuster_notes="Accident verified via police report. Approved for repair costs.",
    )
    adjudicate_claim(store, claim2["id"], adjudication2)

    # Create sample documents
    doc1_data = DocumentCreateRequest(
        claim_id=claim1["id"],
        file_name="hospital_invoice.pdf",
        document_type="invoice",
        file_url="https://storage.example.com/docs/hospital_invoice.pdf",
        file_size_bytes=245678,
    )
    create_document(store, doc1_data)

    doc2_data = DocumentCreateRequest(
        claim_id=claim1["id"],
        file_name="medical_records.pdf",
        document_type="medical_record",
        file_url="https://storage.example.com/docs/medical_records.pdf",
        file_size_bytes=512000,
    )
    create_document(store, doc2_data)

    doc3_data = DocumentCreateRequest(
        claim_id=claim2["id"],
        file_name="accident_photo.jpg",
        document_type="photo",
        file_url="https://storage.example.com/docs/accident_photo.jpg",
        file_size_bytes=1024000,
    )
    create_document(store, doc3_data)

    doc4_data = DocumentCreateRequest(
        claim_id=claim2["id"],
        file_name="police_report.pdf",
        document_type="police_report",
        file_url="https://storage.example.com/docs/police_report.pdf",
        file_size_bytes=156789,
    )
    create_document(store, doc4_data)

    doc5_data = DocumentCreateRequest(
        claim_id=claim3["id"],
        file_name="damage_assessment.pdf",
        document_type="invoice",
        file_url="https://storage.example.com/docs/damage_assessment.pdf",
        file_size_bytes=389000,
    )
    create_document(store, doc5_data)

    # Create sample payments
    payment1_data = PaymentCreateRequest(
        claim_id=claim1["id"],
        amount=4500.00,
        payment_method="ach",
        payee_name="John Smith",
        payee_account_last_four="4521",
    )
    payment1 = create_payment(store, payment1_data)

    # Complete the payment
    update_payment(
        store, payment1["id"], PaymentUpdateRequest(status="completed", transaction_reference="TXN-2024-00001")
    )

    payment2_data = PaymentCreateRequest(
        claim_id=claim2["id"],
        amount=5000.00,
        payment_method="wire",
        payee_name="Sarah Johnson",
        payee_account_last_four="7890",
    )
    create_payment(store, payment2_data)

    payment3_data = PaymentCreateRequest(
        claim_id=claim2["id"],
        amount=5000.00,
        payment_method="wire",
        payee_name="Sarah Johnson",
        payee_account_last_four="7890",
    )
    create_payment(store, payment3_data)