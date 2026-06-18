import uuid
import random
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    ApplicationCreate, ApplicationUpdate, DecisionCreate,
    DocumentCreate, OfferCreate, DisbursementCreate
)

_APPLICATIONS = "applications"
_DOCUMENTS = "documents"
_OFFERS = "offers"
_DISBURSEMENTS = "disbursements"


def _generate_application_number(store: dict[str, Any]) -> str:
    """Generate application number in format LN-YYYYMMDD-NNNN"""
    today = date.today()
    date_str = today.strftime("%Y%m%d")
    prefix = f"LN-{date_str}-"
    
    existing = [
        app["application_number"] for app in store[_APPLICATIONS].values()
        if app["application_number"].startswith(prefix)
    ]
    count = len(existing) + 1
    return f"{prefix}{count:04d}"


def _calculate_monthly_payment(principal: float, annual_rate: float, term_months: int) -> float:
    """Calculate monthly payment using amortization formula"""
    if annual_rate == 0:
        return principal / term_months
    monthly_rate = annual_rate / 100 / 12
    payment = principal * (monthly_rate * (1 + monthly_rate) ** term_months) / ((1 + monthly_rate) ** term_months - 1)
    return round(payment, 2)


def _calculate_apr(principal: float, interest_rate: float, origination_fee: float, term_months: int) -> float:
    """Calculate APR including origination fee"""
    total_interest = _calculate_monthly_payment(principal, interest_rate, term_months) * term_months - principal
    total_cost = total_interest + origination_fee
    effective_rate = (total_cost / principal) * (12 / term_months) * 100
    return round(effective_rate, 2)


def _get_next_business_day(from_date: date) -> date:
    """Get next business day (skip weekends)"""
    next_day = from_date + timedelta(days=1)
    while next_day.weekday() >= 5:
        next_day = next_day + timedelta(days=1)
    return next_day


# Application functions
def create_application(store: dict[str, Any], data: ApplicationCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    ssn_last_four = data.ssn[-4:] if len(data.ssn) >= 4 else data.ssn
    
    record = {
        "id": record_id,
        "application_number": _generate_application_number(store),
        "first_name": data.first_name,
        "last_name": data.last_name,
        "email": data.email,
        "phone": data.phone,
        "date_of_birth": data.date_of_birth,
        "ssn_encrypted": data.ssn,
        "ssn_last_four": ssn_last_four,
        "street_address": data.street_address,
        "city": data.city,
        "state": data.state,
        "zip_code": data.zip_code,
        "employer_name": data.employer_name,
        "job_title": data.job_title,
        "employment_start_date": data.employment_start_date,
        "annual_income": data.annual_income,
        "monthly_debt_payments": data.monthly_debt_payments,
        "loan_amount": data.loan_amount,
        "loan_purpose": data.loan_purpose,
        "loan_term_months": data.loan_term_months,
        "status": "draft",
        "credit_score": None,
        "dti_ratio": None,
        "verification_status": None,
        "decline_reason": None,
        "underwriter_notes": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_APPLICATIONS][record_id] = record
    return record


def get_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    return store[_APPLICATIONS].get(application_id)


def list_applications(
    store: dict[str, Any],
    status: str = None,
    search: str = None,
    min_amount: float = None,
    max_amount: float = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_APPLICATIONS].values())
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in i.get("application_number", "").lower()
            or search_lower in f"{i.get('first_name', '')} {i.get('last_name', '')}".lower()
        ]
    
    if min_amount is not None:
        items = [i for i in items if i.get("loan_amount", 0) >= min_amount]
    
    if max_amount is not None:
        items = [i for i in items if i.get("loan_amount", 0) <= max_amount]
    
    reverse = (order == "desc")
    if sort_by == "applicant_name":
        items.sort(key=lambda i: f"{i.get('first_name', '')} {i.get('last_name', '')}".lower(), reverse=reverse)
    else:
        items.sort(key=lambda i: i.get(sort_by) or "", reverse=reverse)
    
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


def update_application(store: dict[str, Any], application_id: str, data: ApplicationUpdate) -> Optional[Any]:
    record = store[_APPLICATIONS].get(application_id)
    if not record:
        return None
    
    if record["status"] not in ("draft", "submitted"):
        return "invalid_status"
    
    for field, value in data.model_dump(exclude_unset=True).items():
        if field not in ("date_of_birth", "ssn"):
            record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_application(store: dict[str, Any], application_id: str) -> Optional[Any]:
    record = store[_APPLICATIONS].get(application_id)
    if not record:
        return None
    
    if record["status"] != "draft":
        return "invalid_status"
    
    docs_to_delete = [
        doc_id for doc_id, doc in store[_DOCUMENTS].items()
        if doc.get("application_id") == application_id
    ]
    for doc_id in docs_to_delete:
        del store[_DOCUMENTS][doc_id]
    
    del store[_APPLICATIONS][application_id]
    return True


def submit_application(store: dict[str, Any], application_id: str) -> Optional[Any]:
    record = store[_APPLICATIONS].get(application_id)
    if not record:
        return None
    
    if record["status"] != "draft":
        return "invalid_status"
    
    required_fields = [
        "first_name", "last_name", "email", "phone", "date_of_birth",
        "street_address", "city", "state", "zip_code",
        "employer_name", "job_title", "employment_start_date", "annual_income",
        "loan_amount", "loan_purpose", "loan_term_months"
    ]
    for field in required_fields:
        if not record.get(field):
            return "incomplete"
    
    record["status"] = "submitted"
    record["updated_at"] = datetime.utcnow()
    return record


def verify_application(store: dict[str, Any], application_id: str) -> Optional[Any]:
    record = store[_APPLICATIONS].get(application_id)
    if not record:
        return None
    
    if record["status"] != "submitted":
        return "invalid_status"
    
    credit_score = random.randint(550, 800)
    identity_verified = credit_score >= 600
    
    monthly_debt = record.get("monthly_debt_payments", 0)
    annual_income = record.get("annual_income", 1)
    dti_ratio = round((monthly_debt * 12 / annual_income) * 100, 2) if annual_income > 0 else 0
    
    failure_reasons = []
    if credit_score < 600:
        verification_status = "failed"
        failure_reasons.append("Credit score below minimum threshold")
    elif dti_ratio > 43:
        verification_status = "manual_review"
        failure_reasons.append("DTI ratio exceeds 43%")
    else:
        verification_status = "passed"
    
    record["credit_score"] = credit_score
    record["dti_ratio"] = dti_ratio
    record["verification_status"] = verification_status
    
    if verification_status == "passed" or verification_status == "manual_review":
        record["status"] = "under_review"
    
    record["updated_at"] = datetime.utcnow()
    
    return {
        "application_id": application_id,
        "identity_verified": identity_verified,
        "credit_score": credit_score,
        "verification_status": verification_status,
        "failure_reasons": failure_reasons
    }


def make_decision(store: dict[str, Any], application_id: str, data: DecisionCreate) -> Optional[Any]:
    record = store[_APPLICATIONS].get(application_id)
    if not record:
        return None
    
    if record["status"] != "under_review":
        return "invalid_status"
    
    if data.decision == "declined" and not data.decline_reason:
        return "decline_reason_required"
    
    record["status"] = data.decision
    record["decline_reason"] = data.decline_reason
    record["underwriter_notes"] = data.underwriter_notes
    record["updated_at"] = datetime.utcnow()
    
    return record


# Document functions
def upload_document(store: dict[str, Any], application_id: str, data: DocumentCreate) -> Optional[Any]:
    if application_id not in store[_APPLICATIONS]:
        return None
    
    if data.file_size_bytes and data.file_size_bytes > 10485760:
        return "file_too_large"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "application_id": application_id,
        "document_type": data.document_type,
        "file_name": data.file_name,
        "file_url": data.file_url,
        "file_size_bytes": data.file_size_bytes,
        "verified": False,
        "created_at": now,
    }
    store[_DOCUMENTS][record_id] = record
    return record


def list_application_documents(store: dict[str, Any], application_id: str) -> Optional[dict]:
    if application_id not in store[_APPLICATIONS]:
        return None
    
    docs = [
        doc for doc in store[_DOCUMENTS].values()
        if doc.get("application_id") == application_id
    ]
    return {"items": docs}


def delete_document(store: dict[str, Any], document_id: str) -> bool:
    if document_id not in store[_DOCUMENTS]:
        return False
    del store[_DOCUMENTS][document_id]
    return True


# Offer functions
def create_offer(store: dict[str, Any], data: OfferCreate) -> Optional[Any]:
    application = store[_APPLICATIONS].get(data.application_id)
    if not application:
        return None
    
    if application["status"] != "approved":
        return "invalid_status"
    
    existing_offer = next(
        (o for o in store[_OFFERS].values() if o.get("application_id") == data.application_id),
        None
    )
    if existing_offer:
        return "offer_exists"
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    loan_amount = application["loan_amount"]
    loan_term_months = application["loan_term_months"]
    monthly_payment = _calculate_monthly_payment(loan_amount, data.interest_rate, loan_term_months)
    apr = _calculate_apr(loan_amount, data.interest_rate, data.origination_fee, loan_term_months)
    total_repayment = round(monthly_payment * loan_term_months, 2)
    
    record = {
        "id": record_id,
        "application_id": data.application_id,
        "applicant_name": f"{application['first_name']} {application['last_name']}",
        "loan_amount": loan_amount,
        "interest_rate": data.interest_rate,
        "apr": apr,
        "loan_term_months": loan_term_months,
        "monthly_payment": monthly_payment,
        "origination_fee": data.origination_fee,
        "total_repayment": total_repayment,
        "status": "pending",
        "expires_at": now + timedelta(days=7),
        "created_at": now,
        "updated_at": now,
    }
    store[_OFFERS][record_id] = record
    
    application["status"] = "offer_sent"
    application["updated_at"] = now
    
    return record


def get_offer(store: dict[str, Any], offer_id: str) -> Optional[dict]:
    return store[_OFFERS].get(offer_id)


def list_offers(
    store: dict[str, Any],
    status: str = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_OFFERS].values())
    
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
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


def accept_offer(store: dict[str, Any], offer_id: str) -> Optional[Any]:
    offer = store[_OFFERS].get(offer_id)
    if not offer:
        return None
    
    if offer["status"] != "pending":
        return "invalid_status"
    
    if datetime.utcnow() > offer["expires_at"]:
        offer["status"] = "expired"
        offer["updated_at"] = datetime.utcnow()
        return "expired"
    
    offer["status"] = "accepted"
    offer["updated_at"] = datetime.utcnow()
    
    application = store[_APPLICATIONS].get(offer["application_id"])
    if application:
        application["status"] = "offer_accepted"
        application["updated_at"] = datetime.utcnow()
    
    return offer


def decline_offer(store: dict[str, Any], offer_id: str) -> Optional[Any]:
    offer = store[_OFFERS].get(offer_id)
    if not offer:
        return None
    
    if offer["status"] != "pending":
        return "invalid_status"
    
    offer["status"] = "declined"
    offer["updated_at"] = datetime.utcnow()
    return offer


# Disbursement functions
def create_disbursement(store: dict[str, Any], data: DisbursementCreate) -> Optional[Any]:
    offer = store[_OFFERS].get(data.offer_id)
    if not offer:
        return None
    
    if offer["status"] != "accepted":
        return "invalid_status"
    
    existing = next(
        (d for d in store[_DISBURSEMENTS].values() if d.get("offer_id") == data.offer_id),
        None
    )
    if existing:
        return "disbursement_exists"
    
    application = store[_APPLICATIONS].get(offer["application_id"])
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    scheduled_date = _get_next_business_day(now.date())
    first_payment_due = scheduled_date + timedelta(days=30)
    
    bank_last_four = data.bank_account_number[-4:] if len(data.bank_account_number) >= 4 else data.bank_account_number
    disbursement_amount = round(offer["loan_amount"] - offer["origination_fee"], 2)
    
    record = {
        "id": record_id,
        "offer_id": data.offer_id,
        "application_id": offer["application_id"],
        "applicant_name": offer["applicant_name"],
        "bank_account_number_encrypted": data.bank_account_number,
        "bank_account_last_four": bank_last_four,
        "bank_routing_number": data.bank_routing_number,
        "account_holder_name": data.account_holder_name,
        "disbursement_amount": disbursement_amount,
        "status": "pending",
        "scheduled_date": scheduled_date,
        "completed_at": None,
        "stripe_transfer_id": None,
        "first_payment_due_date": first_payment_due,
        "failure_reason": None,
        "created_at": now,
        "updated_at": now,
    }
    store[_DISBURSEMENTS][record_id] = record
    return record


def get_disbursement(store: dict[str, Any], disbursement_id: str) -> Optional[dict]:
    return store[_DISBURSEMENTS].get(disbursement_id)


def list_disbursements(
    store: dict[str, Any],
    status: str = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[_DISBURSEMENTS].values())
    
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
        "total_pages": (total + page_size - 1) // page_size if total > 0 else 1
    }


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    applications = list(store[_APPLICATIONS].values())
    disbursements = list(store[_DISBURSEMENTS].values())
    
    total_applications = len(applications)
    pending_review = sum(1 for a in applications if a.get("status") == "under_review")
    
    now = datetime.utcnow()
    month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    
    approved_this_month = sum(
        1 for a in applications
        if a.get("status") in ("approved", "offer_sent", "offer_accepted", "disbursed")
        and a.get("updated_at") and a["updated_at"] >= month_start
    )
    
    declined_this_month = sum(
        1 for a in applications
        if a.get("status") == "declined"
        and a.get("updated_at") and a["updated_at"] >= month_start
    )
    
    completed_disbursements = [d for d in disbursements if d.get("status") == "completed"]
    total_disbursed_amount = sum(d.get("disbursement_amount", 0) for d in completed_disbursements)
    
    loan_amounts = [a.get("loan_amount", 0) for a in applications if a.get("loan_amount")]
    average_loan_amount = round(sum(loan_amounts) / len(loan_amounts), 2) if loan_amounts else 0
    
    approved_count = sum(
        1 for a in applications
        if a.get("status") in ("approved", "offer_sent", "offer_accepted", "disbursed")
    )
    declined_count = sum(1 for a in applications if a.get("status") == "declined")
    total_decisions = approved_count + declined_count
    approval_rate = round((approved_count / total_decisions) * 100, 2) if total_decisions > 0 else 0
    
    pending_disbursements = sum(1 for d in disbursements if d.get("status") == "pending")
    
    return {
        "total_applications": total_applications,
        "pending_review": pending_review,
        "approved_this_month": approved_this_month,
        "declined_this_month": declined_this_month,
        "total_disbursed_amount": total_disbursed_amount,
        "average_loan_amount": average_loan_amount,
        "approval_rate": approval_rate,
        "pending_disbursements": pending_disbursements
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    from src.database import get_store
    store = get_store()
    
    if store[_APPLICATIONS]:
        return
    
    now = datetime.utcnow()
    
    # Create sample applications
    app1_id = str(uuid.uuid4())
    store[_APPLICATIONS][app1_id] = {
        "id": app1_id,
        "application_number": "LN-20240115-0001",
        "first_name": "John",
        "last_name": "Smith",
        "email": "john.smith@email.com",
        "phone": "555-123-4567",
        "date_of_birth": date(1985, 3, 15),
        "ssn_encrypted": "123-45-6789",
        "ssn_last_four": "6789",
        "street_address": "123 Main Street",
        "city": "Austin",
        "state": "TX",
        "zip_code": "78701",
        "employer_name": "Tech Corp Inc",
        "job_title": "Software Engineer",
        "employment_start_date": date(2019, 6, 1),
        "annual_income": 95000.00,
        "monthly_debt_payments": 500.00,
        "loan_amount": 15000.00,
        "loan_purpose": "debt_consolidation",
        "loan_term_months": 36,
        "status": "approved",
        "credit_score": 720,
        "dti_ratio": 6.32,
        "verification_status": "passed",
        "decline_reason": None,
        "underwriter_notes": "Strong credit profile",
        "created_at": now - timedelta(days=5),
        "updated_at": now - timedelta(days=2),
    }
    
    app2_id = str(uuid.uuid4())
    store[_APPLICATIONS][app2_id] = {
        "id": app2_id,
        "application_number": "LN-20240115-0002",
        "first_name": "Sarah",
        "last_name": "Johnson",
        "email": "sarah.j@email.com",
        "phone": "555-987-6543",
        "date_of_birth": date(1990, 7, 22),
        "ssn_encrypted": "987-65-4321",
        "ssn_last_four": "4321",
        "street_address": "456 Oak Avenue",
        "city": "Denver",
        "state": "CO",
        "zip_code": "80202",
        "employer_name": "Healthcare Partners",
        "job_title": "Registered Nurse",
        "employment_start_date": date(2017, 3, 15),
        "annual_income": 72000.00,
        "monthly_debt_payments": 350.00,
        "loan_amount": 10000.00,
        "loan_purpose": "medical",
        "loan_term_months": 24,
        "status": "under_review",
        "credit_score": 680,
        "dti_ratio": 5.83,
        "verification_status": "passed",
        "decline_reason": None,
        "underwriter_notes": None,
        "created_at": now - timedelta(days=3),
        "updated_at": now - timedelta(days=1),
    }
    
    app3_id = str(uuid.uuid4())
    store[_APPLICATIONS][app3_id] = {
        "id": app3_id,
        "application_number": "LN-20240115-0003",
        "first_name": "Michael",
        "last_name": "Chen",
        "email": "m.chen@email.com",
        "phone": "555-456-7890",
        "date_of_birth": date(1978, 11, 8),
        "ssn_encrypted": "456-78-9012",
        "ssn_last_four": "9012",
        "street_address": "789 Pine Street",
        "city": "Seattle",
        "state": "WA",
        "zip_code": "98101",
        "employer_name": "Finance Solutions LLC",
        "job_title": "Financial Analyst",
        "employment_start_date": date(2015, 9, 1),
        "annual_income": 110000.00,
        "monthly_debt_payments": 800.00,
        "loan_amount": 25000.00,
        "loan_purpose": "home_improvement",
        "loan_term_months": 48,
        "status": "submitted",
        "credit_score": None,
        "dti_ratio": None,
        "verification_status": None,
        "decline_reason": None,
        "underwriter_notes": None,
        "created_at": now - timedelta(days=1),
        "updated_at": now - timedelta(hours=12),
    }
    
    app4_id = str(uuid.uuid4())
    store[_APPLICATIONS][app4_id] = {
        "id": app4_id,
        "application_number": "LN-20240115-0004",
        "first_name": "Emily",
        "last_name": "Williams",
        "email": "emily.w@email.com",
        "phone": "555-321-0987",
        "date_of_birth": date(1992, 4, 30),
        "ssn_encrypted": "321-09-8765",
        "ssn_last_four": "8765",
        "street_address": "321 Elm Drive",
        "city": "Portland",
        "state": "OR",
        "zip_code": "97201",
        "employer_name": "Marketing Pros",
        "job_title": "Marketing Manager",
        "employment_start_date": date(2020, 1, 15),
        "annual_income": 85000.00,
        "monthly_debt_payments": 400.00,
        "loan_amount": 8000.00,
        "loan_purpose": "major_purchase",
        "loan_term_months": 12,
        "status": "draft",
        "credit_score": None,
        "dti_ratio": None,
        "verification_status": None,
        "decline_reason": None,
        "underwriter_notes": None,
        "created_at": now - timedelta(hours=6),
        "updated_at": now - timedelta(hours=6),
    }
    
    # Create sample documents
    doc1_id = str(uuid.uuid4())
    store[_DOCUMENTS][doc1_id] = {
        "id": doc1_id,
        "application_id": app1_id,
        "document_type": "pay_stub",
        "file_name": "john_smith_paystub_jan2024.pdf",
        "file_url": "https://storage.example.com/docs/paystub_001.pdf",
        "file_size_bytes": 245760,
        "verified": True,
        "created_at": now - timedelta(days=4),
    }
    
    doc2_id = str(uuid.uuid4())
    store[_DOCUMENTS][doc2_id] = {
        "id": doc2_id,
        "application_id": app1_id,
        "document_type": "id_document",
        "file_name": "john_smith_drivers_license.jpg",
        "file_url": "https://storage.example.com/docs/id_001.jpg",
        "file_size_bytes": 1048576,
        "verified": True,
        "created_at": now - timedelta(days=4),
    }
    
    doc3_id = str(uuid.uuid4())
    store[_DOCUMENTS][doc3_id] = {
        "id": doc3_id,
        "application_id": app2_id,
        "document_type": "bank_statement",
        "file_name": "sarah_bank_statement_dec2023.pdf",
        "file_url": "https://storage.example.com/docs/bank_002.pdf",
        "file_size_bytes": 524288,
        "verified": False,
        "created_at": now - timedelta(days=2),
    }
    
    # Create sample offer for approved application
    offer1_id = str(uuid.uuid4())
    monthly_payment = _calculate_monthly_payment(15000.00, 8.99, 36)
    apr = _calculate_apr(15000.00, 8.99, 450.00, 36)
    store[_OFFERS][offer1_id] = {
        "id": offer1_id,
        "application_id": app1_id,
        "applicant_name": "John Smith",
        "loan_amount": 15000.00,
        "interest_rate": 8.99,
        "apr": apr,
        "loan_term_months": 36,
        "monthly_payment": monthly_payment,
        "origination_fee": 450.00,
        "total_repayment": round(monthly_payment * 36, 2),
        "status": "pending",
        "expires_at": now + timedelta(days=5),
        "created_at": now - timedelta(days=2),
        "updated_at": now - timedelta(days=2),
    }
    
    store[_APPLICATIONS][app1_id]["status"] = "offer_sent"