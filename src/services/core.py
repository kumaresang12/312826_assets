import uuid
import random
from datetime import datetime, date, timedelta
from typing import Any, Optional

from src.schemas import (
    ApplicationCreate, ApplicationUpdate,
    DecisionCreate, OfferCreate,
    DisbursementCreate,
    DocumentCreate,
    UnderwritingNoteCreate,
)
from src.database import get_store


def _generate_application_number(store: dict[str, Any]) -> str:
    """Generate application number as LN-YYYYMMDD-NNNN"""
    today = date.today()
    date_str = today.strftime("%Y%m%d")
    prefix = f"LN-{date_str}-"
    
    existing_numbers = [
        app["application_number"] for app in store["applications"].values()
        if app["application_number"].startswith(prefix)
    ]
    
    next_num = len(existing_numbers) + 1
    return f"{prefix}{next_num:04d}"


def _calculate_monthly_payment(principal: float, annual_rate: float, term_months: int) -> float:
    """Calculate monthly payment using amortization formula"""
    if annual_rate == 0:
        return principal / term_months
    
    monthly_rate = annual_rate / 100 / 12
    numerator = monthly_rate * ((1 + monthly_rate) ** term_months)
    denominator = ((1 + monthly_rate) ** term_months) - 1
    return principal * (numerator / denominator)


def _calculate_apr(principal: float, interest_rate: float, origination_fee: float, term_months: int) -> float:
    """Calculate APR including origination fee"""
    if origination_fee == 0:
        return interest_rate
    
    net_principal = principal - origination_fee
    monthly_payment = _calculate_monthly_payment(principal, interest_rate, term_months)
    total_paid = monthly_payment * term_months
    
    effective_rate = ((total_paid - net_principal) / net_principal) * (12 / term_months) * 100
    return round(effective_rate, 2)


def _next_business_day(from_date: date) -> date:
    """Get next business day (skip weekends)"""
    result = from_date + timedelta(days=1)
    while result.weekday() >= 5:
        result = result + timedelta(days=1)
    return result


# Application CRUD
def create_application(store: dict[str, Any], data: ApplicationCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        "application_number": _generate_application_number(store),
        **data.model_dump(),
        "status": "submitted",
        "credit_score": None,
        "verification_status": None,
        "dti_ratio": None,
        "decision_reason": None,
        "approved_amount": None,
        "interest_rate": None,
        "monthly_payment": None,
        "origination_fee": None,
        "offer_expires_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store["applications"][record_id] = record
    return record


def get_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    return store["applications"].get(application_id)


def list_applications(
    store: dict[str, Any],
    status: str = None,
    applicant_email: str = None,
    min_amount: float = None,
    max_amount: float = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["applications"].values())
    
    if status:
        items = [i for i in items if i.get("status") == status]
    
    if applicant_email:
        email_lower = applicant_email.lower()
        items = [i for i in items if email_lower in i.get("applicant_email", "").lower()]
    
    if min_amount is not None:
        items = [i for i in items if i.get("requested_amount", 0) >= min_amount]
    
    if max_amount is not None:
        items = [i for i in items if i.get("requested_amount", 0) <= max_amount]
    
    reverse = (order == "desc")
    if sort_by == "applicant_name":
        items.sort(
            key=lambda i: f"{i.get('applicant_last_name', '')} {i.get('applicant_first_name', '')}",
            reverse=reverse
        )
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
    }


def update_application(store: dict[str, Any], application_id: str, data: ApplicationUpdate) -> Optional[dict]:
    record = store["applications"].get(application_id)
    if not record:
        return None
    
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value
    
    record["updated_at"] = datetime.utcnow()
    return record


def delete_application(store: dict[str, Any], application_id: str) -> bool:
    if application_id not in store["applications"]:
        return False
    
    docs_to_delete = [
        doc_id for doc_id, doc in store["documents"].items()
        if doc.get("application_id") == application_id
    ]
    for doc_id in docs_to_delete:
        del store["documents"][doc_id]
    
    notes_to_delete = [
        note_id for note_id, note in store["underwriting_notes"].items()
        if note.get("application_id") == application_id
    ]
    for note_id in notes_to_delete:
        del store["underwriting_notes"][note_id]
    
    disbursements_to_delete = [
        d_id for d_id, d in store["disbursements"].items()
        if d.get("application_id") == application_id
    ]
    for d_id in disbursements_to_delete:
        del store["disbursements"][d_id]
    
    del store["applications"][application_id]
    return True


def verify_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    record = store["applications"].get(application_id)
    if not record:
        return None
    
    if record["status"] != "submitted":
        return {"error": "Application must be in submitted status to verify"}
    
    credit_score = random.randint(550, 800)
    identity_verified = credit_score >= 580
    
    if credit_score < 600:
        verification_status = "failed"
    elif credit_score >= 600 and identity_verified:
        verification_status = "passed"
    else:
        verification_status = "manual_review"
    
    monthly_payment = _calculate_monthly_payment(
        record["requested_amount"],
        15.0,
        record["loan_term_months"]
    )
    monthly_income = record["annual_income"] / 12
    dti_ratio = (monthly_payment / monthly_income * 100) if monthly_income > 0 else 0
    
    record["credit_score"] = credit_score
    record["verification_status"] = verification_status
    record["dti_ratio"] = round(dti_ratio, 2)
    record["status"] = "under_review"
    record["updated_at"] = datetime.utcnow()
    
    return {
        "application_id": application_id,
        "verification_status": verification_status,
        "credit_score": credit_score,
        "identity_verified": identity_verified,
        "verification_details": f"Credit score: {credit_score}, Identity verified: {identity_verified}",
    }


def submit_decision(store: dict[str, Any], application_id: str, data: DecisionCreate) -> Optional[dict]:
    record = store["applications"].get(application_id)
    if not record:
        return None
    
    if record["status"] != "under_review":
        return {"error": "Application must be under review to submit decision"}
    
    record["status"] = data.decision
    record["decision_reason"] = data.decision_reason
    record["updated_at"] = datetime.utcnow()
    
    return record


def create_offer(store: dict[str, Any], application_id: str, data: OfferCreate) -> Optional[dict]:
    record = store["applications"].get(application_id)
    if not record:
        return None
    
    if record["status"] != "approved":
        return {"error": "Application must be approved to create offer"}
    
    monthly_payment = _calculate_monthly_payment(
        data.approved_amount,
        data.interest_rate,
        data.term_months
    )
    
    apr = _calculate_apr(
        data.approved_amount,
        data.interest_rate,
        data.origination_fee,
        data.term_months
    )
    
    total_repayment = monthly_payment * data.term_months
    offer_expires_at = datetime.utcnow() + timedelta(days=7)
    
    record["approved_amount"] = data.approved_amount
    record["interest_rate"] = data.interest_rate
    record["monthly_payment"] = round(monthly_payment, 2)
    record["origination_fee"] = data.origination_fee
    record["offer_expires_at"] = offer_expires_at
    record["status"] = "offer_sent"
    record["updated_at"] = datetime.utcnow()
    
    return {
        "application_id": application_id,
        "approved_amount": data.approved_amount,
        "interest_rate": data.interest_rate,
        "term_months": data.term_months,
        "monthly_payment": round(monthly_payment, 2),
        "origination_fee": data.origination_fee,
        "apr": apr,
        "total_repayment": round(total_repayment, 2),
        "offer_expires_at": offer_expires_at,
    }


def accept_offer(store: dict[str, Any], application_id: str) -> Optional[dict]:
    record = store["applications"].get(application_id)
    if not record:
        return None
    
    if record["status"] != "offer_sent":
        return {"error": "Application must have offer sent status to accept"}
    
    if record["offer_expires_at"] and datetime.utcnow() > record["offer_expires_at"]:
        return {"error": "Offer has expired"}
    
    record["status"] = "offer_accepted"
    record["updated_at"] = datetime.utcnow()
    
    return record


def disburse_funds(store: dict[str, Any], application_id: str, data: DisbursementCreate) -> Optional[dict]:
    record = store["applications"].get(application_id)
    if not record:
        return None
    
    if record["status"] != "offer_accepted":
        return {"error": "Application must have offer accepted to disburse funds"}
    
    existing_disbursement = next(
        (d for d in store["disbursements"].values() if d.get("application_id") == application_id),
        None
    )
    if existing_disbursement:
        return {"error": "Disbursement already exists for this application"}
    
    disbursement_amount = record["approved_amount"] - (record.get("origination_fee") or 0)
    scheduled_date = _next_business_day(date.today())
    first_payment_due = scheduled_date + timedelta(days=30)
    
    disbursement_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    disbursement = {
        "id": disbursement_id,
        "application_id": application_id,
        "disbursement_amount": round(disbursement_amount, 2),
        "bank_account_number": data.bank_account_number,
        "bank_routing_number": data.bank_routing_number,
        "account_holder_name": data.account_holder_name,
        "disbursement_status": "pending",
        "scheduled_date": scheduled_date,
        "first_payment_due": first_payment_due,
        "stripe_transfer_id": f"tr_{uuid.uuid4().hex[:24]}",
        "created_at": now,
    }
    store["disbursements"][disbursement_id] = disbursement
    
    record["status"] = "disbursed"
    record["updated_at"] = now
    
    return disbursement


# Document CRUD
def upload_document(store: dict[str, Any], data: DocumentCreate) -> dict:
    if data.application_id not in store["applications"]:
        return {"error": "Application not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "verified": False,
        "created_at": now,
    }
    store["documents"][record_id] = record
    return record


def get_document(store: dict[str, Any], document_id: str) -> Optional[dict]:
    return store["documents"].get(document_id)


def list_documents(
    store: dict[str, Any],
    application_id: str = None,
    document_type: str = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["documents"].values())
    
    if application_id:
        items = [i for i in items if i.get("application_id") == application_id]
    
    if document_type:
        items = [i for i in items if i.get("document_type") == document_type]
    
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


def delete_document(store: dict[str, Any], document_id: str) -> bool:
    if document_id not in store["documents"]:
        return False
    del store["documents"][document_id]
    return True


# Underwriting Note CRUD
def create_underwriting_note(store: dict[str, Any], data: UnderwritingNoteCreate) -> dict:
    if data.application_id not in store["applications"]:
        return {"error": "Application not found"}
    
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    
    record = {
        "id": record_id,
        **data.model_dump(),
        "created_at": now,
    }
    store["underwriting_notes"][record_id] = record
    return record


def list_underwriting_notes(
    store: dict[str, Any],
    application_id: str = None,
    page: int = 1,
    page_size: int = 20,
) -> dict:
    items = list(store["underwriting_notes"].values())
    
    if application_id:
        items = [i for i in items if i.get("application_id") == application_id]
    
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)
    
    total = len(items)
    start = (page - 1) * page_size
    paginated = items[start:start + page_size]
    
    return {
        "items": paginated,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


# Dashboard Stats
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    applications = list(store["applications"].values())
    disbursements = list(store["disbursements"].values())
    
    total_applications = len(applications)
    pending_review = len([a for a in applications if a.get("status") == "under_review"])
    
    now = datetime.utcnow()
    current_month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    
    approved_this_month = len([
        a for a in applications
        if a.get("status") in ["approved", "offer_sent", "offer_accepted", "disbursed"]
        and a.get("updated_at") and a["updated_at"] >= current_month_start
    ])
    
    declined_this_month = len([
        a for a in applications
        if a.get("status") == "declined"
        and a.get("updated_at") and a["updated_at"] >= current_month_start
    ])
    
    total_disbursed_amount = sum(d.get("disbursement_amount", 0) for d in disbursements)
    
    completed_applications = [
        a for a in applications
        if a.get("status") in ["approved", "declined", "offer_sent", "offer_accepted", "disbursed"]
    ]
    approved_count = len([a for a in completed_applications if a.get("status") != "declined"])
    total_decided = len(completed_applications)
    approval_rate = (approved_count / total_decided * 100) if total_decided > 0 else 0
    
    processing_days = []
    for app in completed_applications:
        if app.get("created_at") and app.get("updated_at"):
            days = (app["updated_at"] - app["created_at"]).days
            processing_days.append(days)
    
    average_processing_days = (
        sum(processing_days) / len(processing_days) if processing_days else 0
    )
    
    return {
        "total_applications": total_applications,
        "pending_review": pending_review,
        "approved_this_month": approved_this_month,
        "declined_this_month": declined_this_month,
        "total_disbursed_amount": round(total_disbursed_amount, 2),
        "approval_rate": round(approval_rate, 2),
        "average_processing_days": round(average_processing_days, 2),
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store["applications"]:
        return
    
    from src.schemas import ApplicationCreate, DocumentCreate, UnderwritingNoteCreate
    
    app1_data = ApplicationCreate(
        applicant_first_name="John",
        applicant_last_name="Smith",
        applicant_email="john.smith@email.com",
        applicant_phone="555-123-4567",
        applicant_dob=date(1985, 6, 15),
        applicant_ssn="123-45-6789",
        address_street="123 Main Street",
        address_city="Springfield",
        address_state="IL",
        address_zip="62701",
        employer_name="Tech Solutions Inc",
        job_title="Software Engineer",
        employment_start_date=date(2020, 3, 1),
        annual_income=85000.00,
        requested_amount=15000.00,
        loan_purpose="debt_consolidation",
        loan_term_months=36,
    )
    app1 = create_application(store, app1_data)
    
    app2_data = ApplicationCreate(
        applicant_first_name="Sarah",
        applicant_last_name="Johnson",
        applicant_email="sarah.johnson@email.com",
        applicant_phone="555-987-6543",
        applicant_dob=date(1990, 11, 22),
        applicant_ssn="987-65-4321",
        address_street="456 Oak Avenue",
        address_city="Chicago",
        address_state="IL",
        address_zip="60601",
        employer_name="Global Finance Corp",
        job_title="Financial Analyst",
        employment_start_date=date(2018, 7, 15),
        annual_income=95000.00,
        requested_amount=25000.00,
        loan_purpose="home_improvement",
        loan_term_months=48,
    )
    app2 = create_application(store, app2_data)
    
    app3_data = ApplicationCreate(
        applicant_first_name="Michael",
        applicant_last_name="Williams",
        applicant_email="michael.williams@email.com",
        applicant_phone="555-456-7890",
        applicant_dob=date(1978, 3, 8),
        applicant_ssn="456-78-9012",
        address_street="789 Pine Road",
        address_city="Denver",
        address_state="CO",
        address_zip="80201",
        employer_name="Mountain Health Services",
        job_title="Healthcare Administrator",
        employment_start_date=date(2015, 1, 10),
        annual_income=72000.00,
        requested_amount=10000.00,
        loan_purpose="medical",
        loan_term_months=24,
    )
    app3 = create_application(store, app3_data)
    
    app4_data = ApplicationCreate(
        applicant_first_name="Emily",
        applicant_last_name="Davis",
        applicant_email="emily.davis@email.com",
        applicant_phone="555-321-0987",
        applicant_dob=date(1995, 9, 30),
        applicant_ssn="321-09-8765",
        address_street="321 Elm Street",
        address_city="Austin",
        address_state="TX",
        address_zip="78701",
        employer_name="Creative Marketing Agency",
        job_title="Marketing Manager",
        employment_start_date=date(2021, 5, 1),
        annual_income=68000.00,
        requested_amount=8000.00,
        loan_purpose="major_purchase",
        loan_term_months=12,
    )
    app4 = create_application(store, app4_data)
    
    doc1_data = DocumentCreate(
        application_id=app1["id"],
        document_type="income_verification",
        file_name="w2_2023.pdf",
        file_url="https://storage.example.com/docs/w2_2023.pdf",
        file_size_bytes=245678,
    )
    upload_document(store, doc1_data)
    
    doc2_data = DocumentCreate(
        application_id=app1["id"],
        document_type="id_document",
        file_name="drivers_license.pdf",
        file_url="https://storage.example.com/docs/drivers_license.pdf",
        file_size_bytes=189234,
    )
    upload_document(store, doc2_data)
    
    doc3_data = DocumentCreate(
        application_id=app2["id"],
        document_type="bank_statement",
        file_name="bank_statement_jan2024.pdf",
        file_url="https://storage.example.com/docs/bank_statement.pdf",
        file_size_bytes=312456,
    )
    upload_document(store, doc3_data)
    
    note1_data = UnderwritingNoteCreate(
        application_id=app1["id"],
        note_text="Applicant has stable employment history. Income documentation verified.",
        author_name="Jane Underwriter",
    )
    create_underwriting_note(store, note1_data)
    
    note2_data = UnderwritingNoteCreate(
        application_id=app2["id"],
        note_text="High credit score. Recommend approval at requested amount.",
        author_name="Bob Reviewer",
    )
    create_underwriting_note(store, note2_data)