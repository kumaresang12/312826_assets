"""In-memory store and business logic for Loan Management Platform."""

import uuid
from datetime import date, datetime, timedelta
from decimal import Decimal
from typing import Optional

from src.schemas import (
    Application,
    ApplicationCreate,
    ApplicationListItem,
    ApplicationStatus,
    ApplicationUpdate,
    CreditCheck,
    Customer,
    CustomerCreate,
    CustomerDashboard,
    CustomerUpdate,
    Document,
    DocumentCategory,
    DocumentCreate,
    DocumentRequest,
    DocumentRequestCreate,
    DocumentStatus,
    DocumentUpdate,
    EMIScheduleItem,
    EmploymentType,
    Loan,
    LoanAcceptRequest,
    LoanCalculatorInput,
    LoanCalculatorResult,
    LoanOfficer,
    LoanOfficerCreate,
    LoanType,
    Note,
    NoteCreate,
    OfficerDashboard,
    OfficerRole,
    RejectionReason,
    RiskRecommendation,
    ScoreBand,
    StatusLog,
    StatusLogCreate,
)


# ============== In-Memory Store ==============

_store: dict[str, dict] = {
    "customers": {},
    "loan_officers": {},
    "applications": {},
    "documents": {},
    "document_requests": {},
    "status_logs": {},
    "notes": {},
    "credit_checks": {},
    "loans": {},
    "emi_schedules": {},
}


# ============== Loan Product Configuration ==============

LOAN_PRODUCTS = {
    LoanType.PERSONAL: {
        "min_amount": Decimal("1000"),
        "max_amount": Decimal("50000"),
        "min_tenure": 12,
        "max_tenure": 60,
        "min_rate": Decimal("8.99"),
        "max_rate": Decimal("24.99"),
        "indicative_rate": Decimal("12.99"),
    },
    LoanType.HOME: {
        "min_amount": Decimal("50000"),
        "max_amount": Decimal("1000000"),
        "min_tenure": 60,
        "max_tenure": 360,
        "min_rate": Decimal("5.99"),
        "max_rate": Decimal("12.99"),
        "indicative_rate": Decimal("7.99"),
    },
    LoanType.AUTO: {
        "min_amount": Decimal("5000"),
        "max_amount": Decimal("100000"),
        "min_tenure": 12,
        "max_tenure": 84,
        "min_rate": Decimal("4.99"),
        "max_rate": Decimal("18.99"),
        "indicative_rate": Decimal("8.99"),
    },
    LoanType.SME: {
        "min_amount": Decimal("10000"),
        "max_amount": Decimal("500000"),
        "min_tenure": 12,
        "max_tenure": 120,
        "min_rate": Decimal("7.99"),
        "max_rate": Decimal("22.99"),
        "indicative_rate": Decimal("11.99"),
    },
}


# ============== Helper Functions ==============

def _generate_id() -> str:
    return str(uuid.uuid4())


def _now() -> datetime:
    return datetime.utcnow()


def _calculate_emi(principal: Decimal, annual_rate: Decimal, tenure_months: int) -> Decimal:
    """Calculate EMI using standard formula."""
    if annual_rate == 0:
        return principal / tenure_months
    monthly_rate = annual_rate / Decimal("1200")
    emi = principal * monthly_rate * ((1 + monthly_rate) ** tenure_months) / (((1 + monthly_rate) ** tenure_months) - 1)
    return round(emi, 2)


def _calculate_risk_score(credit_score: int, income: Decimal, emi: Decimal, employment_stable: bool) -> tuple[float, RiskRecommendation]:
    """Calculate risk score and recommendation."""
    # Credit Score component (40%)
    credit_component = min(100, max(0, (credit_score - 300) / 5.5)) * 0.4
    
    # Income to EMI ratio (25%)
    if emi > 0 and income > 0:
        ratio = float(income / emi)
        income_component = min(100, ratio * 20) * 0.25
    else:
        income_component = 50 * 0.25
    
    # Employment stability (20%)
    employment_component = 100 * 0.2 if employment_stable else 40 * 0.2
    
    # Document quality placeholder (15%) - assume good
    doc_component = 80 * 0.15
    
    risk_score = credit_component + income_component + employment_component + doc_component
    
    if risk_score >= 70:
        recommendation = RiskRecommendation.APPROVE
    elif risk_score >= 50:
        recommendation = RiskRecommendation.MANUAL_REVIEW
    else:
        recommendation = RiskRecommendation.REJECT
    
    return round(risk_score, 2), recommendation


def _get_score_band(score: int) -> ScoreBand:
    if score >= 750:
        return ScoreBand.EXCELLENT
    elif score >= 670:
        return ScoreBand.GOOD
    elif score >= 580:
        return ScoreBand.FAIR
    else:
        return ScoreBand.POOR


# ============== Customer Functions ==============

def create_customer(data: CustomerCreate) -> Customer:
    customer_id = _generate_id()
    now = _now()
    customer = Customer(
        id=customer_id,
        email=data.email,
        phone=data.phone,
        first_name=data.first_name,
        last_name=data.last_name,
        created_at=now,
        updated_at=now,
    )
    _store["customers"][customer_id] = customer
    return customer


def get_customer(customer_id: str) -> Optional[Customer]:
    return _store["customers"].get(customer_id)


def get_customer_by_email(email: str) -> Optional[Customer]:
    for customer in _store["customers"].values():
        if customer.email == email:
            return customer
    return None


def update_customer(customer_id: str, data: CustomerUpdate) -> Optional[Customer]:
    customer = _store["customers"].get(customer_id)
    if not customer:
        return None
    
    update_dict = data.model_dump(exclude_unset=True)
    for key, value in update_dict.items():
        setattr(customer, key, value)
    customer.updated_at = _now()
    _store["customers"][customer_id] = customer
    return customer


def get_customer_dashboard(customer_id: str) -> CustomerDashboard:
    applications = [a for a in _store["applications"].values() if a.customer_id == customer_id]
    loans = [l for l in _store["loans"].values() if l.customer_id == customer_id]
    
    pending_statuses = [
        ApplicationStatus.DRAFT, ApplicationStatus.SUBMITTED, ApplicationStatus.UNDER_REVIEW,
        ApplicationStatus.DOCS_REQUESTED, ApplicationStatus.CREDIT_CHECK, ApplicationStatus.ESCALATED,
        ApplicationStatus.RISK_ASSESSED
    ]
    
    return CustomerDashboard(
        total_applications=len(applications),
        active_loans=len([l for l in loans if l.disbursed_at]),
        pending_applications=len([a for a in applications if a.status in pending_statuses]),
        total_outstanding=sum((l.total_repayment for l in loans if l.disbursed_at), Decimal("0")),
    )


# ============== Loan Officer Functions ==============

def create_loan_officer(data: LoanOfficerCreate) -> LoanOfficer:
    officer_id = _generate_id()
    officer = LoanOfficer(
        id=officer_id,
        email=data.email,
        first_name=data.first_name,
        last_name=data.last_name,
        role=data.role,
        created_at=_now(),
    )
    _store["loan_officers"][officer_id] = officer
    return officer


def get_loan_officer(officer_id: str) -> Optional[LoanOfficer]:
    return _store["loan_officers"].get(officer_id)


def get_all_loan_officers() -> list[LoanOfficer]:
    return list(_store["loan_officers"].values())


def get_officer_dashboard(officer_id: str) -> OfficerDashboard:
    applications = [a for a in _store["applications"].values() if a.assigned_officer_id == officer_id]
    today = date.today()
    
    status_counts: dict[str, int] = {}
    for app in applications:
        status_counts[app.status.value] = status_counts.get(app.status.value, 0) + 1
    
    pending_statuses = [
        ApplicationStatus.UNDER_REVIEW, ApplicationStatus.DOCS_REQUESTED,
        ApplicationStatus.CREDIT_CHECK, ApplicationStatus.ESCALATED, ApplicationStatus.RISK_ASSESSED
    ]
    
    # Calculate reviewed today from status logs
    today_logs = [
        log for log in _store["status_logs"].values()
        if log.changed_by == officer_id and log.changed_at.date() == today
    ]
    
    return OfficerDashboard(
        pending_applications=len([a for a in applications if a.status in pending_statuses]),
        reviewed_today=len(today_logs),
        approved_count=len([a for a in applications if a.status == ApplicationStatus.APPROVED]),
        rejected_count=len([a for a in applications if a.status == ApplicationStatus.REJECTED]),
        average_processing_days=3.5,  # Placeholder
        applications_by_status=status_counts,
    )


# ============== Application Functions ==============

def create_application(data: ApplicationCreate) -> Application:
    app_id = _generate_id()
    now = _now()
    product = LOAN_PRODUCTS[data.loan_type]
    
    application = Application(
        id=app_id,
        customer_id=data.customer_id,
        loan_type=data.loan_type,
        requested_amount=data.requested_amount,
        requested_tenure_months=data.requested_tenure_months,
        indicative_rate=product["indicative_rate"],
        created_at=now,
        updated_at=now,
    )
    _store["applications"][app_id] = application
    return application


def get_application(app_id: str) -> Optional[Application]:
    return _store["applications"].get(app_id)


def update_application(app_id: str, data: ApplicationUpdate) -> Optional[Application]:
    application = _store["applications"].get(app_id)
    if not application:
        return None
    
    update_dict = data.model_dump(exclude_unset=True)
    for key, value in update_dict.items():
        setattr(application, key, value)
    
    if "loan_type" in update_dict:
        product = LOAN_PRODUCTS[application.loan_type]
        application.indicative_rate = product["indicative_rate"]
    
    application.updated_at = _now()
    _store["applications"][app_id] = application
    return application


def submit_application(app_id: str) -> Optional[Application]:
    application = _store["applications"].get(app_id)
    if not application or application.status != ApplicationStatus.DRAFT:
        return None
    
    now = _now()
    application.status = ApplicationStatus.SUBMITTED
    application.submitted_at = now
    application.updated_at = now
    
    # Auto-assign to officer with least workload
    officers = get_all_loan_officers()
    if officers:
        # Simple round-robin based on active count
        min_officer = min(officers, key=lambda o: o.active_applications)
        application.assigned_officer_id = min_officer.id
        min_officer.active_applications += 1
        _store["loan_officers"][min_officer.id] = min_officer
    
    _store["applications"][app_id] = application
    
    # Create status log
    _create_status_log(StatusLogCreate(
        application_id=app_id,
        from_status=ApplicationStatus.DRAFT,
        to_status=ApplicationStatus.SUBMITTED,
        changed_by=application.customer_id,
        comments="Application submitted by customer"
    ))
    
    return application


def list_applications(
    customer_id: Optional[str] = None,
    officer_id: Optional[str] = None,
    status: Optional[ApplicationStatus] = None,
    loan_type: Optional[LoanType] = None,
    search: Optional[str] = None,
) -> list[ApplicationListItem]:
    results = []
    
    for app in _store["applications"].values():
        if customer_id and app.customer_id != customer_id:
            continue
        if officer_id and app.assigned_officer_id != officer_id:
            continue
        if status and app.status != status:
            continue
        if loan_type and app.loan_type != loan_type:
            continue
        
        customer = get_customer(app.customer_id)
        if not customer:
            continue
        
        customer_name = f"{customer.first_name} {customer.last_name}"
        
        if search:
            search_lower = search.lower()
            if (search_lower not in customer_name.lower() and
                search_lower not in customer.email.lower() and
                search_lower not in app.id.lower()):
                continue
        
        # Calculate SLA deadline (5 business days from submission)
        sla_deadline = None
        if app.submitted_at:
            sla_deadline = app.submitted_at + timedelta(days=5)
        
        results.append(ApplicationListItem(
            id=app.id,
            customer_name=customer_name,
            customer_email=customer.email,
            loan_type=app.loan_type,
            requested_amount=app.requested_amount,
            status=app.status,
            created_at=app.created_at,
            submitted_at=app.submitted_at,
            assigned_officer_id=app.assigned_officer_id,
            sla_deadline=sla_deadline,
        ))
    
    # Sort by submission date (most recent first)
    results.sort(key=lambda x: x.submitted_at or x.created_at, reverse=True)
    return results


def start_review(app_id: str, officer_id: str) -> Optional[Application]:
    application = _store["applications"].get(app_id)
    if not application or application.status != ApplicationStatus.SUBMITTED:
        return None
    
    application.status = ApplicationStatus.UNDER_REVIEW
    application.assigned_officer_id = officer_id
    application.updated_at = _now()
    _store["applications"][app_id] = application
    
    _create_status_log(StatusLogCreate(
        application_id=app_id,
        from_status=ApplicationStatus.SUBMITTED,
        to_status=ApplicationStatus.UNDER_REVIEW,
        changed_by=officer_id,
        comments="Review started"
    ))
    
    return application


def approve_application(
    app_id: str,
    officer_id: str,
    approved_amount: Decimal,
    approved_rate: Decimal,
    approved_tenure: int,
    conditions: Optional[str] = None
) -> Optional[Application]:
    application = _store["applications"].get(app_id)
    if not application:
        return None
    
    allowed_statuses = [
        ApplicationStatus.UNDER_REVIEW, ApplicationStatus.RISK_ASSESSED,
        ApplicationStatus.CREDIT_CHECK, ApplicationStatus.ESCALATED
    ]
    if application.status not in allowed_statuses:
        return None
    
    old_status = application.status
    application.status = ApplicationStatus.APPROVED
    application.updated_at = _now()
    _store["applications"][app_id] = application
    
    # Create loan record
    emi = _calculate_emi(approved_amount, approved_rate, approved_tenure)
    total_interest = (emi * approved_tenure) - approved_amount
    total_repayment = approved_amount + total_interest
    
    loan = Loan(
        id=_generate_id(),
        application_id=app_id,
        customer_id=application.customer_id,
        principal_amount=approved_amount,
        interest_rate=approved_rate,
        tenure_months=approved_tenure,
        emi_amount=emi,
        total_interest=total_interest,
        total_repayment=total_repayment,
        created_at=_now(),
    )
    _store["loans"][loan.id] = loan
    
    # Update officer stats
    officer = get_loan_officer(officer_id)
    if officer:
        officer.total_approved += 1
        _store["loan_officers"][officer_id] = officer
    
    _create_status_log(StatusLogCreate(
        application_id=app_id,
        from_status=old_status,
        to_status=ApplicationStatus.APPROVED,
        changed_by=officer_id,
        comments=f"Approved: ${approved_amount}, {approved_rate}% APR, {approved_tenure} months. {conditions or ''}"
    ))
    
    return application


def reject_application(
    app_id: str,
    officer_id: str,
    reason: RejectionReason,
    comments: Optional[str] = None
) -> Optional[Application]:
    application = _store["applications"].get(app_id)
    if not application:
        return None
    
    old_status = application.status
    application.status = ApplicationStatus.REJECTED
    application.updated_at = _now()
    _store["applications"][app_id] = application
    
    # Update officer stats
    officer = get_loan_officer(officer_id)
    if officer:
        officer.total_rejected += 1
        _store["loan_officers"][officer_id] = officer
    
    _create_status_log(StatusLogCreate(
        application_id=app_id,
        from_status=old_status,
        to_status=ApplicationStatus.REJECTED,
        changed_by=officer_id,
        comments=f"Rejected: {reason.value}. {comments or ''}"
    ))
    
    return application


def escalate_application(app_id: str, officer_id: str, reason: str) -> Optional[Application]:
    application = _store["applications"].get(app_id)
    if not application:
        return None
    
    old_status = application.status
    application.status = ApplicationStatus.ESCALATED
    application.updated_at = _now()
    _store["applications"][app_id] = application
    
    _create_status_log(StatusLogCreate(
        application_id=app_id,
        from_status=old_status,
        to_status=ApplicationStatus.ESCALATED,
        changed_by=officer_id,
        comments=f"Escalated: {reason}"
    ))
    
    return application


def accept_loan(app_id: str, data: LoanAcceptRequest) -> Optional[Loan]:
    application = _store["applications"].get(app_id)
    if not application or application.status != ApplicationStatus.APPROVED:
        return None
    
    # Find the loan for this application
    loan = None
    for l in _store["loans"].values():
        if l.application_id == app_id:
            loan = l
            break
    
    if not loan:
        return None
    
    now = _now()
    loan.bank_account_number = data.bank_account_number
    loan.bank_ifsc = data.bank_ifsc
    loan.bank_account_holder = data.bank_account_holder
    loan.auto_debit_enabled = data.auto_debit_enabled
    loan.disbursed_at = now
    loan.first_emi_date = (now + timedelta(days=30)).date()
    _store["loans"][loan.id] = loan
    
    # Update application status
    application.status = ApplicationStatus.DISBURSED
    application.updated_at = now
    _store["applications"][app_id] = application
    
    # Generate EMI schedule
    _generate_emi_schedule(loan)
    
    _create_status_log(StatusLogCreate(
        application_id=app_id,
        from_status=ApplicationStatus.APPROVED,
        to_status=ApplicationStatus.DISBURSED,
        changed_by=application.customer_id,
        comments="Loan accepted and disbursed"
    ))
    
    return loan


def _generate_emi_schedule(loan: Loan) -> list[EMIScheduleItem]:
    schedule = []
    balance = loan.principal_amount
    monthly_rate = loan.interest_rate / Decimal("1200")
    
    for i in range(1, loan.tenure_months + 1):
        interest_component = round(balance * monthly_rate, 2)
        principal_component = loan.emi_amount - interest_component
        balance = balance - principal_component
        
        due_date = loan.first_emi_date + timedelta(days=30 * (i - 1)) if loan.first_emi_date else date.today()
        
        emi_item = EMIScheduleItem(
            id=_generate_id(),
            loan_id=loan.id,
            emi_number=i,
            due_date=due_date,
            principal_component=principal_component,
            interest_component=interest_component,
            emi_amount=loan.emi_amount,
            outstanding_balance=max(balance, Decimal("0")),
        )
        schedule.append(emi_item)
        _store["emi_schedules"][emi_item.id] = emi_item
    
    return schedule


def get_loan_by_application(app_id: str) -> Optional[Loan]:
    for loan in _store["loans"].values():
        if loan.application_id == app_id:
            return loan
    return None


def get_emi_schedule(loan_id: str) -> list[EMIScheduleItem]:
    return sorted(
        [e for e in _store["emi_schedules"].values() if e.loan_id == loan_id],
        key=lambda x: x.emi_number
    )


def get_customer_loans(customer_id: str) -> list[Loan]:
    return [l for l in _store["loans"].values() if l.customer_id == customer_id]


# ============== Document Functions ==============

def create_document(data: DocumentCreate) -> Document:
    doc_id = _generate_id()
    document = Document(
        id=doc_id,
        application_id=data.application_id,
        category=data.category,
        filename=data.filename,
        file_size=data.file_size,
        uploaded_at=_now(),
    )
    _store["documents"][doc_id] = document
    return document


def get_document(doc_id: str) -> Optional[Document]:
    return _store["documents"].get(doc_id)


def get_application_documents(app_id: str) -> list[Document]:
    return [d for d in _store["documents"].values() if d.application_id == app_id]


def update_document_status(doc_id: str, data: DocumentUpdate) -> Optional[Document]:
    document = _store["documents"].get(doc_id)
    if not document:
        return None
    
    document.status = data.status
    document.rejection_reason = data.rejection_reason
    document.verified_by = data.verified_by
    if data.status == DocumentStatus.VERIFIED:
        document.verified_at = _now()
    
    _store["documents"][doc_id] = document
    return document


def request_document(app_id: str, officer_id: str, data: DocumentRequestCreate) -> DocumentRequest:
    request_id = _generate_id()
    doc_request = DocumentRequest(
        id=request_id,
        application_id=app_id,
        category=data.category,
        instructions=data.instructions,
        deadline=data.deadline,
        requested_by=officer_id,
        requested_at=_now(),
    )
    _store["document_requests"][request_id] = doc_request
    
    # Update application status
    application = _store["applications"].get(app_id)
    if application and application.status == ApplicationStatus.UNDER_REVIEW:
        application.status = ApplicationStatus.DOCS_REQUESTED
        application.updated_at = _now()
        _store["applications"][app_id] = application
        
        _create_status_log(StatusLogCreate(
            application_id=app_id,
            from_status=ApplicationStatus.UNDER_REVIEW,
            to_status=ApplicationStatus.DOCS_REQUESTED,
            changed_by=officer_id,
            comments=f"Additional documents requested: {data.category.value}"
        ))
    
    return doc_request


def get_application_document_requests(app_id: str) -> list[DocumentRequest]:
    return [r for r in _store["document_requests"].values() if r.application_id == app_id]


# ============== Credit Check Functions ==============

def initiate_credit_check(app_id: str, officer_id: str) -> Optional[CreditCheck]:
    application = _store["applications"].get(app_id)
    if not application:
        return None
    
    customer = get_customer(application.customer_id)
    if not customer:
        return None
    
    # Simulate credit bureau response
    import random
    credit_score = random.randint(580, 820)
    
    emi = _calculate_emi(
        application.requested_amount,
        application.indicative_rate or Decimal("12"),
        application.requested_tenure_months
    )
    
    income = customer.monthly_income or Decimal("5000")
    employment_stable = customer.employment_type in [EmploymentType.SALARIED, EmploymentType.BUSINESS]
    
    risk_score, recommendation = _calculate_risk_score(credit_score, income, emi, employment_stable)
    
    credit_check = CreditCheck(
        id=_generate_id(),
        application_id=app_id,
        credit_score=credit_score,
        score_band=_get_score_band(credit_score),
        active_accounts=random.randint(1, 5),
        total_outstanding=Decimal(str(random.randint(10000, 100000))),
        on_time_percentage=random.uniform(85, 100),
        max_dpd_last_12_months=random.randint(0, 30),
        inquiries_last_6_months=random.randint(0, 4),
        risk_score=risk_score,
        risk_recommendation=recommendation,
        initiated_by=officer_id,
        created_at=_now(),
    )
    _store["credit_checks"][credit_check.id] = credit_check
    
    # Update application status
    old_status = application.status
    application.status = ApplicationStatus.RISK_ASSESSED
    application.updated_at = _now()
    _store["applications"][app_id] = application
    
    _create_status_log(StatusLogCreate(
        application_id=app_id,
        from_status=old_status,
        to_status=ApplicationStatus.RISK_ASSESSED,
        changed_by=officer_id,
        comments=f"Credit check completed. Score: {credit_score}, Risk: {risk_score}"
    ))
    
    return credit_check


def get_credit_check(app_id: str) -> Optional[CreditCheck]:
    for cc in _store["credit_checks"].values():
        if cc.application_id == app_id:
            return cc
    return None


# ============== Note Functions ==============

def create_note(data: NoteCreate) -> Note:
    note_id = _generate_id()
    note = Note(
        id=note_id,
        application_id=data.application_id,
        content=data.content,
        created_by=data.created_by,
        created_at=_now(),
    )
    _store["notes"][note_id] = note
    return note


def get_application_notes(app_id: str) -> list[Note]:
    return sorted(
        [n for n in _store["notes"].values() if n.application_id == app_id],
        key=lambda x: x.created_at,
        reverse=True
    )


# ============== Status Log Functions ==============

def _create_status_log(data: StatusLogCreate) -> StatusLog:
    log_id = _generate_id()
    log = StatusLog(
        id=log_id,
        application_id=data.application_id,
        from_status=data.from_status,
        to_status=data.to_status,
        changed_by=data.changed_by,
        comments=data.comments,
        changed_at=_now(),
    )
    _store["status_logs"][log_id] = log
    return log


def get_application_status_logs(app_id: str) -> list[StatusLog]:
    return sorted(
        [l for l in _store["status_logs"].values() if l.application_id == app_id],
        key=lambda x: x.changed_at
    )


# ============== Loan Calculator ==============

def calculate_loan(data: LoanCalculatorInput) -> LoanCalculatorResult:
    product = LOAN_PRODUCTS[data.loan_type]
    rate = product["indicative_rate"]
    emi = _calculate_emi(data.amount, rate, data.tenure_months)
    total_repayment = emi * data.tenure_months
    total_interest = total_repayment - data.amount
    
    return LoanCalculatorResult(
        loan_type=data.loan_type,
        amount=data.amount,
        tenure_months=data.tenure_months,
        indicative_rate=rate,
        emi_amount=emi,
        total_interest=total_interest,
        total_repayment=total_repayment,
    )


# ============== Seed Data ==============

def _seed():
    """Seed initial data for testing."""
    if _store["customers"]:
        return  # Already seeded
    
    # Create customers
    customers_data = [
        CustomerCreate(email="john.doe@email.com", phone="+1234567890", first_name="John", last_name="Doe", password="hash"),
        CustomerCreate(email="jane.smith@email.com", phone="+1234567891", first_name="Jane", last_name="Smith", password="hash"),
        CustomerCreate(email="mike.johnson@email.com", phone="+1234567892", first_name="Mike", last_name="Johnson", password="hash"),
    ]
    
    customers = []
    for data in customers_data:
        customer = create_customer(data)
        customer.email_verified = True
        customer.phone_verified = True
        customer.employment_type = EmploymentType.SALARIED
        customer.monthly_income = Decimal("7500")
        customer.employer_name = "Tech Corp Inc."
        customer.city = "New York"
        customer.state = "NY"
        _store["customers"][customer.id] = customer
        customers.append(customer)
    
    # Create loan officers
    officers_data = [
        LoanOfficerCreate(email="officer1@lmp.com", first_name="Sarah", last_name="Wilson", role=OfficerRole.SENIOR, password="hash"),
        LoanOfficerCreate(email="officer2@lmp.com", first_name="Tom", last_name="Brown", role=OfficerRole.JUNIOR, password="hash"),
        LoanOfficerCreate(email="manager@lmp.com", first_name="Emily", last_name="Davis", role=OfficerRole.MANAGER, password="hash"),
    ]
    
    officers = []
    for data in officers_data:
        officer = create_loan_officer(data)
        officers.append(officer)
    
    # Create sample applications
    apps_data = [
        (customers[0].id, LoanType.PERSONAL, Decimal("15000"), 36, ApplicationStatus.UNDER_REVIEW),
        (customers[0].id, LoanType.AUTO, Decimal("25000"), 48, ApplicationStatus.SUBMITTED),
        (customers[1].id, LoanType.HOME, Decimal("350000"), 240, ApplicationStatus.RISK_ASSESSED),
        (customers[1].id, LoanType.PERSONAL, Decimal("8000"), 24, ApplicationStatus.APPROVED),
        (customers[2].id, LoanType.SME, Decimal("75000"), 60, ApplicationStatus.DOCS_REQUESTED),
        (customers[2].id, LoanType.AUTO, Decimal("40000"), 60, ApplicationStatus.DRAFT),
    ]
    
    for i, (cust_id, loan_type, amount, tenure, status) in enumerate(apps_data):
        app = create_application(ApplicationCreate(
            customer_id=cust_id,
            loan_type=loan_type,
            requested_amount=amount,
            requested_tenure_months=tenure,
        ))
        app.status = status
        app.purpose = f"Sample application {i + 1}"
        
        if status != ApplicationStatus.DRAFT:
            app.submitted_at = _now() - timedelta(days=5 - i)
            app.assigned_officer_id = officers[i % len(officers)].id
        
        _store["applications"][app.id] = app
        
        # Add some documents
        for cat in [DocumentCategory.ID_PROOF, DocumentCategory.INCOME_PROOF]:
            create_document(DocumentCreate(
                application_id=app.id,
                category=cat,
                filename=f"{cat.value.lower()}.pdf",
                file_size=1024 * 500,
            ))
        
        # Add status log
        _create_status_log(StatusLogCreate(
            application_id=app.id,
            from_status=None,
            to_status=ApplicationStatus.DRAFT,
            changed_by=cust_id,
            comments="Application created"
        ))
        
        if status != ApplicationStatus.DRAFT:
            _create_status_log(StatusLogCreate(
                application_id=app.id,
                from_status=ApplicationStatus.DRAFT,
                to_status=ApplicationStatus.SUBMITTED,
                changed_by=cust_id,
                comments="Application submitted"
            ))
        
        # Create credit check for risk assessed application
        if status == ApplicationStatus.RISK_ASSESSED:
            initiate_credit_check(app.id, officers[0].id)
        
        # Create loan for approved application
        if status == ApplicationStatus.APPROVED:
            emi = _calculate_emi(amount, Decimal("12.99"), tenure)
            total_interest = (emi * tenure) - amount
            loan = Loan(
                id=_generate_id(),
                application_id=app.id,
                customer_id=cust_id,
                principal_amount=amount,
                interest_rate=Decimal("12.99"),
                tenure_months=tenure,
                emi_amount=emi,
                total_interest=total_interest,
                total_repayment=amount + total_interest,
                created_at=_now(),
            )
            _store["loans"][loan.id] = loan


# Run seed on module load
_seed()
