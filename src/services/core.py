import uuid
import random
from datetime import datetime, date, timedelta
from typing import Any, Optional, Union
from src.schemas import (
    ApplicationCreate, ApplicationUpdate, DecisionCreate,
    OfferCreate, DisbursementCreate
)
from src.database import get_store

APPLICATIONS_COLLECTION = "applications"
OFFERS_COLLECTION = "offers"
DISBURSEMENTS_COLLECTION = "disbursements"

# Counters for sequential numbers
_app_counter = 0
_dsb_counter = 0


def _next_application_number(store: dict[str, Any]) -> str:
    global _app_counter
    _app_counter = max(_app_counter, len(store[APPLICATIONS_COLLECTION]))
    _app_counter += 1
    return f"APP-{_app_counter:06d}"


def _next_disbursement_number(store: dict[str, Any]) -> str:
    global _dsb_counter
    _dsb_counter = max(_dsb_counter, len(store[DISBURSEMENTS_COLLECTION]))
    _dsb_counter += 1
    return f"DSB-{_dsb_counter:06d}"


def _get_next_business_day(from_date: date) -> date:
    """Get the next business day (skip weekends)."""
    next_day = from_date + timedelta(days=1)
    while next_day.weekday() >= 5:  # Saturday=5, Sunday=6
        next_day += timedelta(days=1)
    return next_day


def _calculate_monthly_payment(principal: float, annual_rate: float, term_months: int) -> float:
    """Calculate monthly payment using amortization formula."""
    if annual_rate == 0:
        return principal / term_months
    monthly_rate = annual_rate / 100 / 12
    payment = principal * (monthly_rate * (1 + monthly_rate) ** term_months) / ((1 + monthly_rate) ** term_months - 1)
    return round(payment, 2)


def _calculate_apr(interest_rate: float, origination_fee: float, loan_amount: float, term_months: int) -> float:
    """Calculate APR including origination fee."""
    if loan_amount == 0:
        return interest_rate
    total_interest_cost = origination_fee
    monthly_rate = interest_rate / 100 / 12
    if monthly_rate > 0:
        monthly_payment = loan_amount * (monthly_rate * (1 + monthly_rate) ** term_months) / ((1 + monthly_rate) ** term_months - 1)
        total_interest_cost += (monthly_payment * term_months) - loan_amount
    effective_rate = (total_interest_cost / loan_amount) * (12 / term_months) * 100
    return round(effective_rate, 2)


# Application functions
def create_application(store: dict[str, Any], data: ApplicationCreate) -> dict:
    record_id = str(uuid.uuid4())
    now = datetime.utcnow()
    record = {
        "id": record_id,
        "application_number": _next_application_number(store),
        **data.model_dump(),
        "status": "submitted",
        "credit_score": None,
        "verification_status": None,
        "dti_ratio": None,
        "decision": None,
        "decline_reason": None,
        "underwriter_notes": None,
        "created_at": now,
        "updated_at": now,
    }
    store[APPLICATIONS_COLLECTION][record_id] = record
    return record


def get_application(store: dict[str, Any], application_id: str) -> Optional[dict]:
    return store[APPLICATIONS_COLLECTION].get(application_id)


def list_applications(
    store: dict[str, Any],
    status: str = None,
    search: str = None,
    sort_by: str = "created_at",
    order: str = "desc",
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[APPLICATIONS_COLLECTION].values())

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Search by name or application number
    if search:
        search_lower = search.lower()
        items = [
            i for i in items
            if search_lower in f"{i.get('first_name', '')} {i.get('last_name', '')}".lower()
            or search_lower in str(i.get("application_number", "")).lower()
        ]

    # Sort
    reverse = (order == "desc")
    if sort_by == "applicant_name":
        items.sort(key=lambda i: f"{i.get('first_name', '')} {i.get('last_name', '')}".lower(), reverse=reverse)
    else:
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


def update_application(store: dict[str, Any], application_id: str, data: ApplicationUpdate) -> Union[dict, str, None]:
    record = store[APPLICATIONS_COLLECTION].get(application_id)
    if not record:
        return None

    # Cannot update if disbursed
    if record.get("status") == "disbursed":
        return "immutable"

    # Update allowed fields only
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        record[field] = value

    record["updated_at"] = datetime.utcnow()
    return record


def delete_application(store: dict[str, Any], application_id: str) -> Union[bool, str, None]:
    record = store[APPLICATIONS_COLLECTION].get(application_id)
    if not record:
        return None

    # Cannot delete if disbursed or has disbursements
    if record.get("status") == "disbursed":
        return "cannot_delete"

    # Check for associated disbursements
    for disb in store[DISBURSEMENTS_COLLECTION].values():
        if disb.get("application_id") == application_id:
            return "cannot_delete"

    # Cascade delete associated offers
    offers_to_delete = [
        oid for oid, offer in store[OFFERS_COLLECTION].items()
        if offer.get("application_id") == application_id
    ]
    for oid in offers_to_delete:
        del store[OFFERS_COLLECTION][oid]

    del store[APPLICATIONS_COLLECTION][application_id]
    return True


def verify_application(store: dict[str, Any], application_id: str) -> Union[dict, str, None]:
    record = store[APPLICATIONS_COLLECTION].get(application_id)
    if not record:
        return None

    if record.get("status") not in ["submitted", "under_review"]:
        return "Application must be in submitted or under_review status for verification"

    # Simulate credit check - random score between 580-820
    credit_score = random.randint(580, 820)

    # Calculate DTI ratio
    annual_income = record.get("annual_income", 0)
    loan_amount = record.get("loan_amount", 0)
    loan_term_months = record.get("loan_term_months", 12)

    if annual_income > 0:
        monthly_income = annual_income / 12
        estimated_monthly_payment = loan_amount / loan_term_months
        dti_ratio = round((estimated_monthly_payment / monthly_income) * 100, 2)
    else:
        dti_ratio = 100.0

    # Determine verification status based on credit score
    if credit_score < 600:
        verification_status = "failed"
        verification_message = "Credit score below minimum threshold"
        # Auto-decline
        record["status"] = "declined"
        record["decision"] = "declined"
        record["decline_reason"] = "low_credit_score"
    elif credit_score <= 650:
        verification_status = "manual_review"
        verification_message = "Credit score requires manual review"
        record["status"] = "under_review"
    else:
        verification_status = "passed"
        verification_message = "Verification passed successfully"
        record["status"] = "under_review"

    # Update application
    record["credit_score"] = credit_score
    record["verification_status"] = verification_status
    record["dti_ratio"] = dti_ratio
    record["updated_at"] = datetime.utcnow()

    return {
        "application_id": application_id,
        "verification_status": verification_status,
        "credit_score": credit_score,
        "identity_verified": True,
        "dti_ratio": dti_ratio,
        "verification_message": verification_message
    }


def submit_decision(store: dict[str, Any], application_id: str, data: DecisionCreate) -> Union[dict, str, None]:
    record = store[APPLICATIONS_COLLECTION].get(application_id)
    if not record:
        return None

    # Check if in reviewable state
    if record.get("verification_status") not in ["passed", "manual_review"]:
        return "Application must have passed or manual_review verification status"

    if record.get("status") not in ["under_review"]:
        return "Application must be in under_review status"

    # Record decision
    record["decision"] = data.decision

    if data.decision == "approved":
        record["status"] = "approved"
        record["decline_reason"] = None
    else:
        record["status"] = "declined"
        record["decline_reason"] = data.decline_reason

    if data.underwriter_notes:
        record["underwriter_notes"] = data.underwriter_notes

    record["updated_at"] = datetime.utcnow()
    return record


# Offer functions
def generate_offer(store: dict[str, Any], application_id: str, data: OfferCreate) -> Union[dict, str, None]:
    application = store[APPLICATIONS_COLLECTION].get(application_id)
    if not application:
        return None

    if application.get("status") != "approved":
        return "Application must be in approved status to generate offer"

    loan_amount = application.get("loan_amount", 0)
    interest_rate = data.interest_rate
    loan_term_months = data.loan_term_months
    origination_fee = data.origination_fee

    # Calculate loan details
    monthly_payment = _calculate_monthly_payment(loan_amount, interest_rate, loan_term_months)
    total_payment = round(monthly_payment * loan_term_months + origination_fee, 2)
    total_interest = round(total_payment - loan_amount - origination_fee, 2)
    apr = _calculate_apr(interest_rate, origination_fee, loan_amount, loan_term_months)

    now = datetime.utcnow()
    record_id = str(uuid.uuid4())
    record = {
        "id": record_id,
        "application_id": application_id,
        "application_number": application.get("application_number"),
        "applicant_name": f"{application.get('first_name', '')} {application.get('last_name', '')}",
        "loan_amount": loan_amount,
        "interest_rate": interest_rate,
        "apr": apr,
        "loan_term_months": loan_term_months,
        "monthly_payment": monthly_payment,
        "total_interest": total_interest,
        "total_payment": total_payment,
        "origination_fee": origination_fee,
        "status": "pending",
        "expires_at": now + timedelta(days=7),
        "accepted_at": None,
        "created_at": now,
        "updated_at": now,
    }
    store[OFFERS_COLLECTION][record_id] = record

    # Update application status
    application["status"] = "offer_sent"
    application["updated_at"] = now

    return record


def get_offer(store: dict[str, Any], offer_id: str) -> Optional[dict]:
    offer = store[OFFERS_COLLECTION].get(offer_id)
    if offer:
        # Check if expired
        if offer.get("status") == "pending" and offer.get("expires_at"):
            if datetime.utcnow() > offer["expires_at"]:
                offer["status"] = "expired"
                offer["updated_at"] = datetime.utcnow()
    return offer


def list_offers(
    store: dict[str, Any],
    status: str = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[OFFERS_COLLECTION].values())

    # Check for expired offers
    now = datetime.utcnow()
    for item in items:
        if item.get("status") == "pending" and item.get("expires_at"):
            if now > item["expires_at"]:
                item["status"] = "expired"
                item["updated_at"] = now

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)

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


def accept_offer(store: dict[str, Any], offer_id: str) -> Union[dict, str, None]:
    offer = store[OFFERS_COLLECTION].get(offer_id)
    if not offer:
        return None

    # Check if expired
    if offer.get("status") == "pending" and offer.get("expires_at"):
        if datetime.utcnow() > offer["expires_at"]:
            offer["status"] = "expired"
            offer["updated_at"] = datetime.utcnow()
            return "Offer has expired"

    if offer.get("status") != "pending":
        return f"Offer cannot be accepted in {offer.get('status')} status"

    now = datetime.utcnow()
    offer["status"] = "accepted"
    offer["accepted_at"] = now
    offer["updated_at"] = now

    # Update application status
    application_id = offer.get("application_id")
    if application_id and application_id in store[APPLICATIONS_COLLECTION]:
        application = store[APPLICATIONS_COLLECTION][application_id]
        application["status"] = "signed"
        application["updated_at"] = now

    return offer


# Disbursement functions
def create_disbursement(store: dict[str, Any], data: DisbursementCreate) -> Union[dict, str, None]:
    offer = store[OFFERS_COLLECTION].get(data.offer_id)
    if not offer:
        return None

    if offer.get("status") != "accepted":
        return "Offer must be in accepted status to create disbursement"

    # Check if disbursement already exists for this offer
    for disb in store[DISBURSEMENTS_COLLECTION].values():
        if disb.get("offer_id") == data.offer_id:
            return "Disbursement already exists for this offer"

    application_id = offer.get("application_id")
    application = store[APPLICATIONS_COLLECTION].get(application_id)
    if not application:
        return "Associated application not found"

    now = datetime.utcnow()
    today = date.today()
    scheduled_date = _get_next_business_day(today)
    first_payment_due = scheduled_date + timedelta(days=30)

    record_id = str(uuid.uuid4())
    record = {
        "id": record_id,
        "disbursement_number": _next_disbursement_number(store),
        "offer_id": data.offer_id,
        "application_id": application_id,
        "applicant_name": f"{application.get('first_name', '')} {application.get('last_name', '')}",
        "amount": offer.get("loan_amount", 0),
        "bank_account_last_four": data.bank_account_number[-4:],
        "status": "pending",
        "scheduled_date": scheduled_date,
        "completed_at": None,
        "first_payment_due": first_payment_due,
        "failure_reason": None,
        "created_at": now,
        "updated_at": now,
    }
    store[DISBURSEMENTS_COLLECTION][record_id] = record

    # Update application status
    application["status"] = "disbursed"
    application["updated_at"] = now

    return record


def get_disbursement(store: dict[str, Any], disbursement_id: str) -> Optional[dict]:
    return store[DISBURSEMENTS_COLLECTION].get(disbursement_id)


def list_disbursements(
    store: dict[str, Any],
    status: str = None,
    page: int = 1,
    page_size: int = 20
) -> dict:
    items = list(store[DISBURSEMENTS_COLLECTION].values())

    # Filter by status
    if status:
        items = [i for i in items if i.get("status") == status]

    # Sort by created_at desc
    items.sort(key=lambda i: i.get("created_at") or "", reverse=True)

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


# Dashboard functions
def get_dashboard_stats(store: dict[str, Any]) -> dict:
    applications = list(store[APPLICATIONS_COLLECTION].values())
    disbursements = list(store[DISBURSEMENTS_COLLECTION].values())

    total_applications = len(applications)
    pending_review = sum(1 for a in applications if a.get("status") == "under_review")

    # Get current month boundaries
    now = datetime.utcnow()
    first_of_month = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)

    approved_this_month = sum(
        1 for a in applications
        if a.get("decision") == "approved" and a.get("updated_at") and a["updated_at"] >= first_of_month
    )

    declined_this_month = sum(
        1 for a in applications
        if a.get("decision") == "declined" and a.get("updated_at") and a["updated_at"] >= first_of_month
    )

    # Calculate approval rate
    total_decided = sum(1 for a in applications if a.get("decision") in ["approved", "declined"])
    total_approved = sum(1 for a in applications if a.get("decision") == "approved")
    approval_rate = round((total_approved / total_decided * 100) if total_decided > 0 else 0, 2)

    # Total disbursed amount (completed disbursements)
    total_disbursed_amount = sum(
        d.get("amount", 0) for d in disbursements
        if d.get("status") == "completed"
    )

    # Average loan amount
    loan_amounts = [a.get("loan_amount", 0) for a in applications if a.get("loan_amount")]
    average_loan_amount = round(sum(loan_amounts) / len(loan_amounts) if loan_amounts else 0, 2)

    # Average processing days (from submitted to decision)
    processing_days = []
    for a in applications:
        if a.get("decision") and a.get("created_at") and a.get("updated_at"):
            created = a["created_at"]
            updated = a["updated_at"]
            if isinstance(created, datetime) and isinstance(updated, datetime):
                days = (updated - created).days
                processing_days.append(days)

    average_processing_days = round(sum(processing_days) / len(processing_days) if processing_days else 0, 2)

    return {
        "total_applications": total_applications,
        "pending_review": pending_review,
        "approved_this_month": approved_this_month,
        "declined_this_month": declined_this_month,
        "approval_rate": approval_rate,
        "total_disbursed_amount": total_disbursed_amount,
        "average_loan_amount": average_loan_amount,
        "average_processing_days": average_processing_days
    }


def seed_data() -> None:
    """Populate the store with sample data only if it is empty."""
    store = get_store()
    if store[APPLICATIONS_COLLECTION]:
        return  # Already seeded

    from src.schemas import ApplicationCreate, DecisionCreate, OfferCreate, DisbursementCreate

    # Sample applications
    app1_data = ApplicationCreate(
        first_name="John",
        last_name="Smith",
        email="john.smith@email.com",
        phone="555-123-4567",
        date_of_birth=date(1985, 6, 15),
        ssn_last_four="1234",
        street_address="123 Main Street",
        city="Austin",
        state="TX",
        zip_code="78701",
        employer_name="Tech Solutions Inc",
        job_title="Software Engineer",
        employment_start_date=date(2019, 3, 1),
        annual_income=95000.00,
        loan_amount=15000.00,
        loan_purpose="debt_consolidation",
        loan_term_months=36
    )
    app1 = create_application(store, app1_data)

    app2_data = ApplicationCreate(
        first_name="Maria",
        last_name="Garcia",
        email="maria.garcia@email.com",
        phone="555-234-5678",
        date_of_birth=date(1990, 9, 22),
        ssn_last_four="5678",
        street_address="456 Oak Avenue",
        city="Denver",
        state="CO",
        zip_code="80202",
        employer_name="Healthcare Partners",
        job_title="Registered Nurse",
        employment_start_date=date(2017, 8, 15),
        annual_income=72000.00,
        loan_amount=25000.00,
        loan_purpose="home_improvement",
        loan_term_months=48
    )
    app2 = create_application(store, app2_data)

    app3_data = ApplicationCreate(
        first_name="Robert",
        last_name="Johnson",
        email="robert.johnson@email.com",
        phone="555-345-6789",
        date_of_birth=date(1978, 2, 8),
        ssn_last_four="9012",
        street_address="789 Pine Road",
        city="Seattle",
        state="WA",
        zip_code="98101",
        employer_name="Financial Services Corp",
        job_title="Accountant",
        employment_start_date=date(2015, 1, 10),
        annual_income=85000.00,
        loan_amount=10000.00,
        loan_purpose="medical",
        loan_term_months=24
    )
    app3 = create_application(store, app3_data)

    app4_data = ApplicationCreate(
        first_name="Emily",
        last_name="Chen",
        email="emily.chen@email.com",
        phone="555-456-7890",
        date_of_birth=date(1992, 11, 30),
        ssn_last_four="3456",
        street_address="321 Elm Street",
        city="Portland",
        state="OR",
        zip_code="97201",
        employer_name="Marketing Solutions LLC",
        job_title="Marketing Manager",
        employment_start_date=date(2020, 5, 1),
        annual_income=68000.00,
        loan_amount=20000.00,
        loan_purpose="auto",
        loan_term_months=60
    )
    app4 = create_application(store, app4_data)

    # Verify and process some applications
    # App1: Verified, approved, offer sent, accepted, disbursed
    app1["credit_score"] = 750
    app1["verification_status"] = "passed"
    app1["dti_ratio"] = 5.26
    app1["status"] = "approved"
    app1["decision"] = "approved"
    app1["updated_at"] = datetime.utcnow()

    offer1_data = OfferCreate(interest_rate=8.5, loan_term_months=36, origination_fee=150.00)
    offer1 = generate_offer(store, app1["id"], offer1_data)
    if isinstance(offer1, dict):
        accept_offer(store, offer1["id"])
        disb1_data = DisbursementCreate(
            offer_id=offer1["id"],
            bank_account_number="123456789012",
            bank_routing_number="021000021"
        )
        disb1 = create_disbursement(store, disb1_data)
        if isinstance(disb1, dict):
            disb1["status"] = "completed"
            disb1["completed_at"] = datetime.utcnow()

    # App2: Verified, approved, offer sent
    app2["credit_score"] = 720
    app2["verification_status"] = "passed"
    app2["dti_ratio"] = 7.29
    app2["status"] = "approved"
    app2["decision"] = "approved"
    app2["updated_at"] = datetime.utcnow()

    offer2_data = OfferCreate(interest_rate=9.5, loan_term_months=48, origination_fee=200.00)
    generate_offer(store, app2["id"], offer2_data)

    # App3: Under review
    app3["credit_score"] = 680
    app3["verification_status"] = "passed"
    app3["dti_ratio"] = 4.90
    app3["status"] = "under_review"
    app3["updated_at"] = datetime.utcnow()

    # App4: Submitted (not yet verified)
    # Leave as is

    # App5: Declined
    app5_data = ApplicationCreate(
        first_name="Michael",
        last_name="Brown",
        email="michael.brown@email.com",
        phone="555-567-8901",
        date_of_birth=date(1995, 4, 12),
        ssn_last_four="7890",
        street_address="555 Cedar Lane",
        city="Phoenix",
        state="AZ",
        zip_code="85001",
        employer_name="Retail Store Inc",
        job_title="Sales Associate",
        employment_start_date=date(2022, 9, 1),
        annual_income=35000.00,
        loan_amount=30000.00,
        loan_purpose="education",
        loan_term_months=60
    )
    app5 = create_application(store, app5_data)
    app5["credit_score"] = 580
    app5["verification_status"] = "failed"
    app5["dti_ratio"] = 14.29
    app5["status"] = "declined"
    app5["decision"] = "declined"
    app5["decline_reason"] = "low_credit_score"
    app5["updated_at"] = datetime.utcnow()