"""
In-memory storage and core business logic for Loan Management Platform.
"""
import uuid
import math
from datetime import datetime, date, timedelta
from typing import Optional

from src.schemas import (
    User, UserCreate, UserRole, UserStatus,
    Customer, CustomerCreate, KYCStatus,
    KYCDocument, KYCDocumentCreate, KYCDocumentStatus, KYCDocumentType,
    LoanProduct, LoanType,
    LoanApplication, LoanApplicationCreate, LoanApplicationUpdate, ApplicationStatus,
    RiskLevel, RiskAssessment,
    ApprovalRecord, ApprovalAction,
    Loan, LoanStatus, EMIScheduleEntry,
    Payment, PaymentCreate, PaymentStatus, PaymentMethod,
    Disbursement,
    ApplicationNote,
    RiskRule,
    AuditLog,
    AddressModel, EmploymentType
)


# =============================================================================
# In-Memory Storage
# =============================================================================

_store: dict = {
    "users": {},
    "customers": {},
    "kyc_documents": {},
    "loan_products": {},
    "applications": {},
    "application_notes": {},
    "risk_assessments": {},
    "approval_records": {},
    "loans": {},
    "emi_schedules": {},
    "payments": {},
    "disbursements": {},
    "risk_rules": {},
    "audit_logs": {},
    "credit_reports": {},
    "gdpr_requests": {},
    # Counters for application/loan numbers
    "_app_counter": 1000,
    "_loan_counter": 1000,
}


# =============================================================================
# Helper Functions
# =============================================================================

def generate_id() -> str:
    """Generate a UUID string."""
    return str(uuid.uuid4())


def now() -> datetime:
    """Get current UTC datetime."""
    return datetime.utcnow()


def today() -> date:
    """Get current date."""
    return date.today()


def generate_application_number() -> str:
    """Generate sequential application number."""
    _store["_app_counter"] += 1
    return f"APP-{datetime.now().year}-{_store['_app_counter']:06d}"


def generate_loan_number() -> str:
    """Generate sequential loan number."""
    _store["_loan_counter"] += 1
    return f"LN-{datetime.now().year}-{_store['_loan_counter']:06d}"


def paginate(items: list, page: int, page_size: int) -> dict:
    """Paginate a list of items."""
    total = len(items)
    total_pages = math.ceil(total / page_size) if page_size > 0 else 1
    start = (page - 1) * page_size
    end = start + page_size
    return {
        "items": items[start:end],
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
    }


# =============================================================================
# EMI Calculation
# =============================================================================

def calculate_emi(principal: float, annual_rate: float, tenure_months: int) -> float:
    """Calculate EMI using reducing balance method."""
    if tenure_months <= 0 or annual_rate <= 0:
        return principal / max(tenure_months, 1)
    
    monthly_rate = annual_rate / 12 / 100
    emi = principal * monthly_rate * pow(1 + monthly_rate, tenure_months)
    emi = emi / (pow(1 + monthly_rate, tenure_months) - 1)
    return round(emi, 2)


def generate_amortization_schedule(
    principal: float,
    annual_rate: float,
    tenure_months: int,
    start_date: date
) -> list[EMIScheduleEntry]:
    """Generate complete amortization schedule."""
    schedule = []
    monthly_rate = annual_rate / 12 / 100
    emi = calculate_emi(principal, annual_rate, tenure_months)
    outstanding = principal
    
    for i in range(1, tenure_months + 1):
        interest = round(outstanding * monthly_rate, 2)
        principal_component = round(emi - interest, 2)
        
        # Adjust last EMI for rounding
        if i == tenure_months:
            principal_component = outstanding
            emi = principal_component + interest
        
        outstanding = max(0, round(outstanding - principal_component, 2))
        
        due_date = start_date + timedelta(days=30 * i)
        
        schedule.append(EMIScheduleEntry(
            emi_number=i,
            due_date=due_date,
            emi_amount=emi,
            principal_component=principal_component,
            interest_component=interest,
            outstanding_principal=outstanding,
            status="PENDING"
        ))
    
    return schedule


# =============================================================================
# Risk Scoring
# =============================================================================

def calculate_risk_score(
    credit_score: Optional[int],
    monthly_income: Optional[float],
    loan_amount: float,
    employment_type: Optional[EmploymentType],
    existing_debt: float = 0
) -> tuple[int, RiskLevel]:
    """Calculate risk score and determine risk level."""
    score = 0
    
    # Credit score component (35%)
    if credit_score:
        if credit_score >= 750:
            score += 35
        elif credit_score >= 700:
            score += 28
        elif credit_score >= 650:
            score += 21
        elif credit_score >= 600:
            score += 14
        else:
            score += 7
    else:
        score += 15  # No credit history
    
    # Debt-to-Income ratio (20%)
    if monthly_income and monthly_income > 0:
        total_debt = existing_debt + (loan_amount / 12)  # Simplified monthly debt
        dti = total_debt / monthly_income
        if dti < 0.3:
            score += 20
        elif dti < 0.4:
            score += 15
        elif dti < 0.5:
            score += 10
        else:
            score += 5
    else:
        score += 10
    
    # Employment component (15%)
    if employment_type:
        if employment_type in [EmploymentType.SALARIED, EmploymentType.BUSINESS_OWNER]:
            score += 15
        elif employment_type == EmploymentType.SELF_EMPLOYED:
            score += 12
        elif employment_type == EmploymentType.RETIRED:
            score += 8
        else:
            score += 3
    else:
        score += 8
    
    # LTV and other factors (30%)
    score += 20  # Simplified
    
    # Determine risk level
    if score >= 80:
        risk_level = RiskLevel.LOW
    elif score >= 60:
        risk_level = RiskLevel.MEDIUM
    elif score >= 40:
        risk_level = RiskLevel.HIGH
    else:
        risk_level = RiskLevel.VERY_HIGH
    
    return score, risk_level


def determine_approval_levels(
    loan_type: LoanType,
    amount: float,
    risk_level: RiskLevel
) -> int:
    """Determine number of approval levels required."""
    if loan_type == LoanType.PERSONAL:
        if amount < 500000 and risk_level in [RiskLevel.LOW, RiskLevel.MEDIUM]:
            return 1
        elif amount < 500000:
            return 2
        else:
            return 2
    elif loan_type == LoanType.HOME:
        if amount < 5000000 and risk_level == RiskLevel.LOW:
            return 2
        elif amount < 20000000:
            return 2
        else:
            return 3
    elif loan_type == LoanType.AUTO:
        if amount < 2500000 and risk_level in [RiskLevel.LOW, RiskLevel.MEDIUM]:
            return 1
        else:
            return 2
    elif loan_type == LoanType.SME:
        if amount < 5000000 and risk_level == RiskLevel.LOW:
            return 2
        else:
            return 3
    return 2


# =============================================================================
# CRUD Operations - Users
# =============================================================================

def create_user(data: UserCreate) -> User:
    """Create a new user."""
    user_id = generate_id()
    user = User(
        id=user_id,
        email=data.email,
        mobile=data.mobile,
        full_name=data.full_name,
        date_of_birth=data.date_of_birth,
        role=data.role,
        status=UserStatus.ACTIVE,  # Skip verification for demo
        created_at=now(),
        updated_at=now(),
        mfa_enabled=False,
    )
    _store["users"][user_id] = user
    return user


def get_user(user_id: str) -> Optional[User]:
    """Get user by ID."""
    return _store["users"].get(user_id)


def get_user_by_email(email: str) -> Optional[User]:
    """Get user by email."""
    for user in _store["users"].values():
        if user.email == email:
            return user
    return None


def list_users(role: Optional[UserRole] = None) -> list[User]:
    """List all users, optionally filtered by role."""
    users = list(_store["users"].values())
    if role:
        users = [u for u in users if u.role == role]
    return users


# =============================================================================
# CRUD Operations - Customers
# =============================================================================

def create_customer(data: CustomerCreate) -> Customer:
    """Create a new customer profile."""
    customer_id = generate_id()
    customer = Customer(
        id=customer_id,
        user_id=data.user_id,
        permanent_address=data.permanent_address,
        current_address=data.current_address,
        employment_type=data.employment_type,
        employer_name=data.employer_name,
        monthly_income=data.monthly_income,
        pan_number=data.pan_number,
        kyc_status=KYCStatus.NOT_STARTED,
        created_at=now(),
        updated_at=now(),
    )
    _store["customers"][customer_id] = customer
    return customer


def get_customer(customer_id: str) -> Optional[Customer]:
    """Get customer by ID."""
    return _store["customers"].get(customer_id)


def get_customer_by_user_id(user_id: str) -> Optional[Customer]:
    """Get customer by user ID."""
    for customer in _store["customers"].values():
        if customer.user_id == user_id:
            return customer
    return None


def list_customers(
    kyc_status: Optional[KYCStatus] = None,
    search: Optional[str] = None
) -> list[Customer]:
    """List all customers with optional filtering."""
    customers = list(_store["customers"].values())
    
    if kyc_status:
        customers = [c for c in customers if c.kyc_status == kyc_status]
    
    if search:
        search_lower = search.lower()
        # Get user info for name search
        filtered = []
        for c in customers:
            user = get_user(c.user_id)
            if user and search_lower in user.full_name.lower():
                filtered.append(c)
            elif c.pan_number and search_lower in c.pan_number.lower():
                filtered.append(c)
        customers = filtered
    
    return customers


def update_customer_kyc_status(customer_id: str, status: KYCStatus) -> Optional[Customer]:
    """Update customer KYC status."""
    customer = _store["customers"].get(customer_id)
    if customer:
        customer.kyc_status = status
        customer.updated_at = now()
        if status == KYCStatus.VERIFIED:
            customer.kyc_verified_at = now()
            customer.kyc_expiry_date = today() + timedelta(days=365)
    return customer


# =============================================================================
# CRUD Operations - KYC Documents
# =============================================================================

def create_kyc_document(data: KYCDocumentCreate) -> KYCDocument:
    """Create a new KYC document record."""
    doc_id = generate_id()
    doc = KYCDocument(
        id=doc_id,
        customer_id=data.customer_id,
        document_type=data.document_type,
        document_number=data.document_number,
        file_name=data.file_name,
        file_size=data.file_size,
        file_url=data.file_url,
        status=KYCDocumentStatus.PENDING,
        created_at=now(),
    )
    _store["kyc_documents"][doc_id] = doc
    return doc


def get_kyc_document(doc_id: str) -> Optional[KYCDocument]:
    """Get KYC document by ID."""
    return _store["kyc_documents"].get(doc_id)


def list_kyc_documents(customer_id: str) -> list[KYCDocument]:
    """List all KYC documents for a customer."""
    return [d for d in _store["kyc_documents"].values() if d.customer_id == customer_id]


def verify_kyc_document(
    doc_id: str,
    action: str,
    verifier_id: str,
    reason: Optional[str] = None
) -> Optional[KYCDocument]:
    """Verify or reject a KYC document."""
    doc = _store["kyc_documents"].get(doc_id)
    if doc:
        if action == "VERIFY":
            doc.status = KYCDocumentStatus.VERIFIED
        elif action == "REJECT":
            doc.status = KYCDocumentStatus.REJECTED
            doc.rejection_reason = reason
        elif action == "REQUEST_RESUBMISSION":
            doc.status = KYCDocumentStatus.RESUBMISSION_REQUIRED
            doc.rejection_reason = reason
        doc.verified_by = verifier_id
        doc.verified_at = now()
    return doc


# =============================================================================
# CRUD Operations - Loan Products
# =============================================================================

def get_loan_product(product_id: str) -> Optional[LoanProduct]:
    """Get loan product by ID."""
    return _store["loan_products"].get(product_id)


def get_loan_product_by_type(loan_type: LoanType) -> Optional[LoanProduct]:
    """Get loan product by type."""
    for product in _store["loan_products"].values():
        if product.loan_type == loan_type:
            return product
    return None


def list_loan_products() -> list[LoanProduct]:
    """List all loan products."""
    return list(_store["loan_products"].values())


# =============================================================================
# CRUD Operations - Loan Applications
# =============================================================================

def create_application(data: LoanApplicationCreate) -> LoanApplication:
    """Create a new loan application."""
    app_id = generate_id()
    product = get_loan_product_by_type(data.loan_type)
    
    # Calculate EMI preview
    interest_rate = (product.min_interest_rate + product.max_interest_rate) / 2 if product else 12.0
    emi = calculate_emi(data.requested_amount, interest_rate, data.tenure_months)
    processing_fee = data.requested_amount * (product.processing_fee_percent / 100) if product else 0
    
    application = LoanApplication(
        id=app_id,
        application_number=generate_application_number(),
        customer_id=data.customer_id,
        loan_type=data.loan_type,
        requested_amount=data.requested_amount,
        tenure_months=data.tenure_months,
        purpose=data.purpose,
        employment_type=data.employment_type,
        monthly_income=data.monthly_income,
        property_details=data.property_details,
        vehicle_details=data.vehicle_details,
        business_details=data.business_details,
        co_applicant=data.co_applicant,
        status=ApplicationStatus.DRAFT,
        interest_rate=interest_rate,
        processing_fee=processing_fee,
        emi_amount=emi,
        required_approval_levels=1,
        created_at=now(),
        updated_at=now(),
    )
    _store["applications"][app_id] = application
    return application


def get_application(app_id: str) -> Optional[LoanApplication]:
    """Get application by ID."""
    return _store["applications"].get(app_id)


def get_application_by_number(app_number: str) -> Optional[LoanApplication]:
    """Get application by application number."""
    for app in _store["applications"].values():
        if app.application_number == app_number:
            return app
    return None


def list_applications(
    customer_id: Optional[str] = None,
    status: Optional[ApplicationStatus] = None,
    loan_type: Optional[LoanType] = None,
    assigned_officer_id: Optional[str] = None,
    search: Optional[str] = None,
) -> list[LoanApplication]:
    """List applications with filtering."""
    apps = list(_store["applications"].values())
    
    if customer_id:
        apps = [a for a in apps if a.customer_id == customer_id]
    if status:
        apps = [a for a in apps if a.status == status]
    if loan_type:
        apps = [a for a in apps if a.loan_type == loan_type]
    if assigned_officer_id:
        apps = [a for a in apps if a.assigned_officer_id == assigned_officer_id]
    if search:
        search_lower = search.lower()
        apps = [a for a in apps if search_lower in a.application_number.lower()]
    
    # Sort by created_at descending
    apps.sort(key=lambda x: x.created_at, reverse=True)
    return apps


def update_application(app_id: str, data: LoanApplicationUpdate) -> Optional[LoanApplication]:
    """Update an application."""
    app = _store["applications"].get(app_id)
    if app and app.status == ApplicationStatus.DRAFT:
        if data.requested_amount is not None:
            app.requested_amount = data.requested_amount
        if data.tenure_months is not None:
            app.tenure_months = data.tenure_months
        if data.purpose is not None:
            app.purpose = data.purpose
        if data.employment_type is not None:
            app.employment_type = data.employment_type
        if data.monthly_income is not None:
            app.monthly_income = data.monthly_income
        if data.property_details is not None:
            app.property_details = data.property_details
        if data.vehicle_details is not None:
            app.vehicle_details = data.vehicle_details
        if data.business_details is not None:
            app.business_details = data.business_details
        if data.co_applicant is not None:
            app.co_applicant = data.co_applicant
        
        # Recalculate EMI
        app.emi_amount = calculate_emi(app.requested_amount, app.interest_rate or 12.0, app.tenure_months)
        app.updated_at = now()
    return app


def submit_application(app_id: str) -> Optional[LoanApplication]:
    """Submit an application for processing."""
    app = _store["applications"].get(app_id)
    if app and app.status == ApplicationStatus.DRAFT:
        app.status = ApplicationStatus.SUBMITTED
        app.submitted_at = now()
        app.updated_at = now()
        
        # Check KYC status
        customer = get_customer(app.customer_id)
        if customer and customer.kyc_status == KYCStatus.VERIFIED:
            app.status = ApplicationStatus.KYC_VERIFIED
        else:
            app.status = ApplicationStatus.KYC_PENDING
    return app


def update_application_status(app_id: str, status: ApplicationStatus) -> Optional[LoanApplication]:
    """Update application status."""
    app = _store["applications"].get(app_id)
    if app:
        app.status = status
        app.updated_at = now()
        
        if status == ApplicationStatus.APPROVED:
            app.approved_at = now()
        elif status == ApplicationStatus.REJECTED:
            app.rejected_at = now()
        elif status == ApplicationStatus.DISBURSED:
            app.disbursed_at = now()
    return app


def assign_application(app_id: str, officer_id: str) -> Optional[LoanApplication]:
    """Assign application to a loan officer."""
    app = _store["applications"].get(app_id)
    if app:
        app.assigned_officer_id = officer_id
        app.updated_at = now()
    return app


# =============================================================================
# CRUD Operations - Application Notes
# =============================================================================

def add_application_note(
    app_id: str,
    author_id: str,
    author_name: str,
    content: str
) -> ApplicationNote:
    """Add a note to an application."""
    note_id = generate_id()
    note = ApplicationNote(
        id=note_id,
        application_id=app_id,
        author_id=author_id,
        author_name=author_name,
        content=content,
        created_at=now(),
    )
    _store["application_notes"][note_id] = note
    return note


def list_application_notes(app_id: str) -> list[ApplicationNote]:
    """List all notes for an application."""
    notes = [n for n in _store["application_notes"].values() if n.application_id == app_id]
    notes.sort(key=lambda x: x.created_at, reverse=True)
    return notes


# =============================================================================
# CRUD Operations - Risk Assessment
# =============================================================================

def create_risk_assessment(app_id: str, assessor_id: Optional[str] = None) -> RiskAssessment:
    """Create risk assessment for an application."""
    app = get_application(app_id)
    customer = get_customer(app.customer_id) if app else None
    
    credit_score = customer.credit_score if customer else None
    monthly_income = app.monthly_income if app else None
    loan_amount = app.requested_amount if app else 0
    employment_type = app.employment_type if app else None
    
    score, risk_level = calculate_risk_score(
        credit_score, monthly_income, loan_amount, employment_type
    )
    
    assessment_id = generate_id()
    assessment = RiskAssessment(
        id=assessment_id,
        application_id=app_id,
        overall_score=score,
        risk_level=risk_level,
        credit_score_component=35.0 if credit_score and credit_score >= 700 else 20.0,
        dti_component=15.0,
        employment_component=12.0,
        ltv_component=10.0,
        banking_component=8.0,
        demographics_component=5.0,
        knockout_flags=[],
        recommendation="APPROVE" if risk_level in [RiskLevel.LOW, RiskLevel.MEDIUM] else "REVIEW",
        assessed_by=assessor_id,
        assessed_at=now(),
    )
    _store["risk_assessments"][assessment_id] = assessment
    
    # Update application
    if app:
        app.risk_score = score
        app.risk_level = risk_level
        app.credit_score = credit_score
        app.required_approval_levels = determine_approval_levels(
            app.loan_type, app.requested_amount, risk_level
        )
        app.status = ApplicationStatus.RISK_ASSESSED
        app.updated_at = now()
    
    return assessment


def get_risk_assessment(app_id: str) -> Optional[RiskAssessment]:
    """Get risk assessment for an application."""
    for assessment in _store["risk_assessments"].values():
        if assessment.application_id == app_id:
            return assessment
    return None


def override_risk_assessment(
    app_id: str,
    new_risk_level: RiskLevel,
    reason: str,
    overrider_id: str
) -> Optional[RiskAssessment]:
    """Override risk assessment."""
    assessment = get_risk_assessment(app_id)
    if assessment:
        assessment.risk_level = new_risk_level
        assessment.override_reason = reason
        assessment.assessed_by = overrider_id
        assessment.assessed_at = now()
        
        # Update application
        app = get_application(app_id)
        if app:
            app.risk_level = new_risk_level
            app.updated_at = now()
    return assessment


# =============================================================================
# CRUD Operations - Approvals
# =============================================================================

def create_approval_record(
    app_id: str,
    level: int,
    approver_id: str,
    approver_name: str,
    action: ApprovalAction,
    comments: Optional[str] = None,
    conditions: Optional[str] = None
) -> ApprovalRecord:
    """Create an approval record."""
    record_id = generate_id()
    record = ApprovalRecord(
        id=record_id,
        application_id=app_id,
        level=level,
        approver_id=approver_id,
        approver_name=approver_name,
        action=action,
        comments=comments,
        conditions=conditions,
        created_at=now(),
    )
    _store["approval_records"][record_id] = record
    
    # Update application status
    app = get_application(app_id)
    if app:
        if action == ApprovalAction.APPROVE:
            app.current_approval_level = level
            if level >= app.required_approval_levels:
                app.status = ApplicationStatus.APPROVED
                app.approved_at = now()
            else:
                app.status = ApplicationStatus.APPROVAL_PENDING
        elif action == ApprovalAction.REJECT:
            app.status = ApplicationStatus.REJECTED
            app.rejected_at = now()
        elif action == ApprovalAction.REFER:
            app.status = ApplicationStatus.REFERRED
        elif action == ApprovalAction.CONDITIONAL_APPROVE:
            app.current_approval_level = level
            app.status = ApplicationStatus.DOCUMENTATION_PENDING
        app.updated_at = now()
    
    return record


def list_approval_records(app_id: str) -> list[ApprovalRecord]:
    """List approval records for an application."""
    records = [r for r in _store["approval_records"].values() if r.application_id == app_id]
    records.sort(key=lambda x: x.created_at)
    return records


def list_pending_approvals(approver_role: Optional[UserRole] = None) -> list[LoanApplication]:
    """List applications pending approval."""
    apps = list_applications(status=ApplicationStatus.APPROVAL_PENDING)
    # Add risk_assessed apps that haven't started approval
    apps.extend(list_applications(status=ApplicationStatus.RISK_ASSESSED))
    return apps


# =============================================================================
# CRUD Operations - Loans
# =============================================================================

def create_loan_from_application(app_id: str) -> Optional[Loan]:
    """Create a loan from an approved application."""
    app = get_application(app_id)
    if not app or app.status != ApplicationStatus.APPROVED:
        return None
    
    loan_id = generate_id()
    principal = app.requested_amount
    interest_rate = app.interest_rate or 12.0
    tenure = app.tenure_months
    
    emi = calculate_emi(principal, interest_rate, tenure)
    total_interest = (emi * tenure) - principal
    total_payable = principal + total_interest
    
    disbursement_date = today()
    first_emi_date = disbursement_date + timedelta(days=30)
    last_emi_date = first_emi_date + timedelta(days=30 * (tenure - 1))
    
    loan = Loan(
        id=loan_id,
        loan_number=generate_loan_number(),
        application_id=app_id,
        customer_id=app.customer_id,
        loan_type=app.loan_type,
        principal_amount=principal,
        interest_rate=interest_rate,
        tenure_months=tenure,
        emi_amount=emi,
        total_interest=round(total_interest, 2),
        total_payable=round(total_payable, 2),
        outstanding_principal=principal,
        outstanding_interest=0,
        dpd=0,
        status=LoanStatus.ACTIVE,
        disbursement_date=disbursement_date,
        first_emi_date=first_emi_date,
        last_emi_date=last_emi_date,
        next_emi_date=first_emi_date,
        created_at=now(),
    )
    _store["loans"][loan_id] = loan
    
    # Generate EMI schedule
    schedule = generate_amortization_schedule(principal, interest_rate, tenure, disbursement_date)
    _store["emi_schedules"][loan_id] = schedule
    
    # Update application status
    app.status = ApplicationStatus.DISBURSED
    app.disbursed_at = now()
    app.updated_at = now()
    
    return loan


def get_loan(loan_id: str) -> Optional[Loan]:
    """Get loan by ID."""
    return _store["loans"].get(loan_id)


def get_loan_by_number(loan_number: str) -> Optional[Loan]:
    """Get loan by loan number."""
    for loan in _store["loans"].values():
        if loan.loan_number == loan_number:
            return loan
    return None


def list_loans(
    customer_id: Optional[str] = None,
    status: Optional[LoanStatus] = None,
    loan_type: Optional[LoanType] = None,
) -> list[Loan]:
    """List loans with filtering."""
    loans = list(_store["loans"].values())
    
    if customer_id:
        loans = [l for l in loans if l.customer_id == customer_id]
    if status:
        loans = [l for l in loans if l.status == status]
    if loan_type:
        loans = [l for l in loans if l.loan_type == loan_type]
    
    loans.sort(key=lambda x: x.created_at, reverse=True)
    return loans


def get_emi_schedule(loan_id: str) -> list[EMIScheduleEntry]:
    """Get EMI schedule for a loan."""
    return _store["emi_schedules"].get(loan_id, [])


# =============================================================================
# CRUD Operations - Payments
# =============================================================================

def create_payment(data: PaymentCreate) -> Payment:
    """Create a new payment."""
    payment_id = generate_id()
    loan = get_loan(data.loan_id)
    
    # Simplified payment allocation
    interest = min(data.amount * 0.3, loan.outstanding_interest if loan else 0)
    principal = data.amount - interest
    
    payment = Payment(
        id=payment_id,
        payment_reference=f"PAY-{datetime.now().strftime('%Y%m%d')}-{payment_id[:8].upper()}",
        loan_id=data.loan_id,
        amount=data.amount,
        payment_method=data.payment_method,
        principal_component=principal,
        interest_component=interest,
        charges_component=0,
        status=PaymentStatus.PROCESSING,
        created_at=now(),
    )
    _store["payments"][payment_id] = payment
    return payment


def process_payment(payment_id: str, success: bool = True, bank_ref: Optional[str] = None) -> Optional[Payment]:
    """Process a payment and update loan."""
    payment = _store["payments"].get(payment_id)
    if not payment:
        return None
    
    if success:
        payment.status = PaymentStatus.SUCCESS
        payment.payment_date = now()
        payment.bank_reference = bank_ref or f"BANK-{generate_id()[:8].upper()}"
        
        # Update loan
        loan = get_loan(payment.loan_id)
        if loan:
            loan.outstanding_principal = max(0, loan.outstanding_principal - payment.principal_component)
            if loan.outstanding_principal <= 0:
                loan.status = LoanStatus.CLOSED
            
            # Update EMI schedule
            schedule = get_emi_schedule(payment.loan_id)
            for entry in schedule:
                if entry.status == "PENDING":
                    entry.status = "PAID"
                    payment.emi_number = entry.emi_number
                    break
    else:
        payment.status = PaymentStatus.FAILED
        payment.failure_reason = "Payment declined by bank"
    
    return payment


def get_payment(payment_id: str) -> Optional[Payment]:
    """Get payment by ID."""
    return _store["payments"].get(payment_id)


def list_payments(
    loan_id: Optional[str] = None,
    status: Optional[PaymentStatus] = None,
) -> list[Payment]:
    """List payments with filtering."""
    payments = list(_store["payments"].values())
    
    if loan_id:
        payments = [p for p in payments if p.loan_id == loan_id]
    if status:
        payments = [p for p in payments if p.status == status]
    
    payments.sort(key=lambda x: x.created_at, reverse=True)
    return payments


# =============================================================================
# CRUD Operations - Risk Rules
# =============================================================================

def create_risk_rule(
    rule_name: str,
    rule_type: str,
    condition: str,
    action: str,
    message: str
) -> RiskRule:
    """Create a new risk rule."""
    rule_id = generate_id()
    rule = RiskRule(
        id=rule_id,
        rule_name=rule_name,
        rule_type=rule_type,
        condition=condition,
        action=action,
        message=message,
        is_active=True,
        created_at=now(),
    )
    _store["risk_rules"][rule_id] = rule
    return rule


def list_risk_rules() -> list[RiskRule]:
    """List all risk rules."""
    return list(_store["risk_rules"].values())


def update_risk_rule(rule_id: str, **kwargs) -> Optional[RiskRule]:
    """Update a risk rule."""
    rule = _store["risk_rules"].get(rule_id)
    if rule:
        for key, value in kwargs.items():
            if hasattr(rule, key):
                setattr(rule, key, value)
    return rule


# =============================================================================
# CRUD Operations - Audit Logs
# =============================================================================

def create_audit_log(
    user_id: str,
    user_role: str,
    action: str,
    resource_type: str,
    resource_id: str,
    details: Optional[dict] = None,
    outcome: str = "SUCCESS",
    ip_address: Optional[str] = None
) -> AuditLog:
    """Create an audit log entry."""
    log_id = generate_id()
    log = AuditLog(
        id=log_id,
        timestamp=now(),
        user_id=user_id,
        user_role=user_role,
        ip_address=ip_address,
        action=action,
        resource_type=resource_type,
        resource_id=resource_id,
        details=details,
        outcome=outcome,
    )
    _store["audit_logs"][log_id] = log
    return log


def list_audit_logs(
    user_id: Optional[str] = None,
    resource_type: Optional[str] = None,
    limit: int = 100
) -> list[AuditLog]:
    """List audit logs with filtering."""
    logs = list(_store["audit_logs"].values())
    
    if user_id:
        logs = [l for l in logs if l.user_id == user_id]
    if resource_type:
        logs = [l for l in logs if l.resource_type == resource_type]
    
    logs.sort(key=lambda x: x.timestamp, reverse=True)
    return logs[:limit]


# =============================================================================
# Dashboard & Reporting
# =============================================================================

def get_dashboard_metrics() -> dict:
    """Get dashboard metrics."""
    apps = list(_store["applications"].values())
    loans = list(_store["loans"].values())
    payments = list(_store["payments"].values())
    
    today_start = datetime.combine(today(), datetime.min.time())
    
    # Applications by status
    status_counts = {}
    for app in apps:
        status_counts[app.status.value] = status_counts.get(app.status.value, 0) + 1
    
    # Applications by type
    type_counts = {}
    for app in apps:
        type_counts[app.loan_type.value] = type_counts.get(app.loan_type.value, 0) + 1
    
    # Risk distribution
    risk_counts = {}
    for app in apps:
        if app.risk_level:
            risk_counts[app.risk_level.value] = risk_counts.get(app.risk_level.value, 0) + 1
    
    # Calculate totals
    total_disbursed = sum(l.principal_amount for l in loans)
    total_outstanding = sum(l.outstanding_principal for l in loans)
    npa_loans = [l for l in loans if l.dpd > 90]
    npa_amount = sum(l.outstanding_principal for l in npa_loans)
    
    # Today's stats
    approved_today = len([a for a in apps if a.approved_at and a.approved_at >= today_start])
    rejected_today = len([a for a in apps if a.rejected_at and a.rejected_at >= today_start])
    collection_today = sum(p.amount for p in payments if p.payment_date and p.payment_date >= today_start and p.status == PaymentStatus.SUCCESS)
    
    pending_statuses = [
        ApplicationStatus.SUBMITTED,
        ApplicationStatus.KYC_PENDING,
        ApplicationStatus.CREDIT_CHECK_PENDING,
        ApplicationStatus.RISK_ASSESSMENT_PENDING,
        ApplicationStatus.APPROVAL_PENDING,
    ]
    pending_apps = len([a for a in apps if a.status in pending_statuses])
    
    return {
        "total_applications": len(apps),
        "pending_applications": pending_apps,
        "approved_today": approved_today,
        "rejected_today": rejected_today,
        "total_disbursed_amount": total_disbursed,
        "total_outstanding": total_outstanding,
        "npa_count": len(npa_loans),
        "npa_amount": npa_amount,
        "collection_today": collection_today,
        "applications_by_status": status_counts,
        "applications_by_type": type_counts,
        "monthly_disbursement_trend": [],
        "risk_distribution": risk_counts,
    }


# =============================================================================
# Seed Data
# =============================================================================

def _seed():
    """Seed initial data for development/demo."""
    if _store["users"]:
        return  # Already seeded
    
    # Create loan products
    products = [
        LoanProduct(
            id=generate_id(),
            loan_type=LoanType.PERSONAL,
            name="Personal Loan",
            min_amount=50000,
            max_amount=2500000,
            min_tenure_months=12,
            max_tenure_months=60,
            min_interest_rate=10.5,
            max_interest_rate=24.0,
            processing_fee_percent=1.5,
            requires_collateral=False,
            description="Quick personal loans for various needs",
        ),
        LoanProduct(
            id=generate_id(),
            loan_type=LoanType.HOME,
            name="Home Loan",
            min_amount=1000000,
            max_amount=50000000,
            min_tenure_months=60,
            max_tenure_months=360,
            min_interest_rate=7.5,
            max_interest_rate=12.0,
            processing_fee_percent=0.75,
            requires_collateral=True,
            description="Finance your dream home",
        ),
        LoanProduct(
            id=generate_id(),
            loan_type=LoanType.AUTO,
            name="Auto Loan",
            min_amount=100000,
            max_amount=10000000,
            min_tenure_months=12,
            max_tenure_months=84,
            min_interest_rate=8.0,
            max_interest_rate=15.0,
            processing_fee_percent=1.25,
            requires_collateral=True,
            description="Drive your dream car home",
        ),
        LoanProduct(
            id=generate_id(),
            loan_type=LoanType.SME,
            name="SME Business Loan",
            min_amount=500000,
            max_amount=20000000,
            min_tenure_months=12,
            max_tenure_months=120,
            min_interest_rate=11.0,
            max_interest_rate=18.0,
            processing_fee_percent=1.5,
            requires_collateral=True,
            description="Grow your business with flexible financing",
        ),
    ]
    for p in products:
        _store["loan_products"][p.id] = p
    
    # Create sample users
    users_data = [
        UserCreate(email="admin@lmp.com", mobile="9876543210", full_name="System Administrator", date_of_birth=date(1985, 5, 15), password="admin123", role=UserRole.SYSTEM_ADMIN),
        UserCreate(email="officer1@lmp.com", mobile="9876543211", full_name="Rajesh Kumar", date_of_birth=date(1990, 3, 20), password="officer123", role=UserRole.LOAN_OFFICER),
        UserCreate(email="officer2@lmp.com", mobile="9876543212", full_name="Priya Sharma", date_of_birth=date(1988, 7, 10), password="officer123", role=UserRole.SENIOR_LOAN_OFFICER),
        UserCreate(email="risk1@lmp.com", mobile="9876543213", full_name="Amit Patel", date_of_birth=date(1982, 11, 5), password="risk123", role=UserRole.RISK_ANALYST),
        UserCreate(email="ops1@lmp.com", mobile="9876543214", full_name="Neha Singh", date_of_birth=date(1987, 9, 25), password="ops123", role=UserRole.OPERATIONS_MANAGER),
        UserCreate(email="customer1@email.com", mobile="9876543220", full_name="Vikram Mehta", date_of_birth=date(1992, 4, 18), password="cust123", role=UserRole.CUSTOMER),
        UserCreate(email="customer2@email.com", mobile="9876543221", full_name="Anjali Reddy", date_of_birth=date(1995, 8, 30), password="cust123", role=UserRole.CUSTOMER),
        UserCreate(email="customer3@email.com", mobile="9876543222", full_name="Suresh Iyer", date_of_birth=date(1980, 12, 12), password="cust123", role=UserRole.CUSTOMER),
        UserCreate(email="customer4@email.com", mobile="9876543223", full_name="Kavita Desai", date_of_birth=date(1988, 6, 8), password="cust123", role=UserRole.CUSTOMER),
        UserCreate(email="customer5@email.com", mobile="9876543224", full_name="Rahul Gupta", date_of_birth=date(1991, 2, 14), password="cust123", role=UserRole.CUSTOMER),
    ]
    
    created_users = []
    for u_data in users_data:
        user = create_user(u_data)
        created_users.append(user)
    
    # Get officer IDs for assignment
    officers = [u for u in created_users if u.role in [UserRole.LOAN_OFFICER, UserRole.SENIOR_LOAN_OFFICER]]
    
    # Create customer profiles for customer users
    customer_users = [u for u in created_users if u.role == UserRole.CUSTOMER]
    customers = []
    
    addresses = [
        AddressModel(line1="123 MG Road", city="Mumbai", state="Maharashtra", postal_code="400001", country="India"),
        AddressModel(line1="456 Brigade Road", city="Bangalore", state="Karnataka", postal_code="560001", country="India"),
        AddressModel(line1="789 Anna Salai", city="Chennai", state="Tamil Nadu", postal_code="600001", country="India"),
        AddressModel(line1="321 Park Street", city="Kolkata", state="West Bengal", postal_code="700001", country="India"),
        AddressModel(line1="654 Connaught Place", city="Delhi", state="Delhi", postal_code="110001", country="India"),
    ]
    
    incomes = [85000, 120000, 150000, 95000, 200000]
    credit_scores = [750, 680, 720, 640, 780]
    
    for i, user in enumerate(customer_users):
        cust_data = CustomerCreate(
            user_id=user.id,
            permanent_address=addresses[i % len(addresses)],
            current_address=addresses[i % len(addresses)],
            employment_type=EmploymentType.SALARIED if i % 2 == 0 else EmploymentType.SELF_EMPLOYED,
            employer_name=f"Tech Corp {i+1}",
            monthly_income=incomes[i % len(incomes)],
            pan_number=f"ABCDE{1234+i}F",
        )
        customer = create_customer(cust_data)
        customer.kyc_status = KYCStatus.VERIFIED if i < 3 else KYCStatus.IN_PROGRESS
        customer.credit_score = credit_scores[i % len(credit_scores)]
        if customer.kyc_status == KYCStatus.VERIFIED:
            customer.kyc_verified_at = now() - timedelta(days=30)
            customer.kyc_expiry_date = today() + timedelta(days=335)
        customers.append(customer)
    
    # Create sample loan applications
    applications_data = [
        (customers[0].id, LoanType.PERSONAL, 500000, 36, ApplicationStatus.APPROVED, "Home renovation"),
        (customers[0].id, LoanType.HOME, 5000000, 240, ApplicationStatus.RISK_ASSESSED, "New apartment purchase"),
        (customers[1].id, LoanType.AUTO, 800000, 60, ApplicationStatus.APPROVAL_PENDING, "New car purchase"),
        (customers[1].id, LoanType.PERSONAL, 200000, 24, ApplicationStatus.CREDIT_CHECK_COMPLETED, "Medical expenses"),
        (customers[2].id, LoanType.SME, 2500000, 60, ApplicationStatus.SUBMITTED, "Business expansion"),
        (customers[2].id, LoanType.PERSONAL, 300000, 24, ApplicationStatus.DISBURSED, "Education loan"),
        (customers[3].id, LoanType.HOME, 8000000, 300, ApplicationStatus.KYC_PENDING, "House purchase"),
        (customers[3].id, LoanType.AUTO, 1200000, 48, ApplicationStatus.DRAFT, "Premium car"),
        (customers[4].id, LoanType.PERSONAL, 1000000, 48, ApplicationStatus.REJECTED, "Debt consolidation"),
        (customers[4].id, LoanType.SME, 5000000, 84, ApplicationStatus.REFERRED, "Factory setup"),
    ]
    
    for i, (cust_id, loan_type, amount, tenure, status, purpose) in enumerate(applications_data):
        customer = get_customer(cust_id)
        app_data = LoanApplicationCreate(
            customer_id=cust_id,
            loan_type=loan_type,
            requested_amount=amount,
            tenure_months=tenure,
            purpose=purpose,
            employment_type=customer.employment_type if customer else EmploymentType.SALARIED,
            monthly_income=customer.monthly_income if customer else 100000,
        )
        app = create_application(app_data)
        app.status = status
        app.assigned_officer_id = officers[i % len(officers)].id if officers else None
        
        if status in [ApplicationStatus.SUBMITTED, ApplicationStatus.KYC_PENDING]:
            app.submitted_at = now() - timedelta(days=3)
        elif status not in [ApplicationStatus.DRAFT]:
            app.submitted_at = now() - timedelta(days=10)
        
        # Add risk assessment for advanced statuses
        if status in [ApplicationStatus.RISK_ASSESSED, ApplicationStatus.APPROVAL_PENDING, 
                      ApplicationStatus.APPROVED, ApplicationStatus.DISBURSED, 
                      ApplicationStatus.REJECTED, ApplicationStatus.REFERRED]:
            create_risk_assessment(app.id, officers[0].id if officers else None)
        
        # Create loan for disbursed application
        if status == ApplicationStatus.DISBURSED:
            app.status = ApplicationStatus.APPROVED  # Temporarily set to approved
            loan = create_loan_from_application(app.id)
            if loan:
                # Create some payments
                payment1 = create_payment(PaymentCreate(
                    loan_id=loan.id,
                    amount=loan.emi_amount,
                    payment_method=PaymentMethod.NACH,
                ))
                process_payment(payment1.id, success=True)
    
    # Create sample risk rules
    rules = [
        ("Fraud Flag Check", "KNOCKOUT", "creditReport.fraudIndicator == true", "REJECT", "Application rejected due to fraud indicators"),
        ("Minimum Credit Score", "SCORING", "creditScore < 500", "REDUCE_SCORE", "Low credit score reduces overall rating"),
        ("High DTI Ratio", "POLICY", "dtiRatio > 0.5", "REFER", "High debt-to-income ratio requires additional review"),
    ]
    
    for rule_name, rule_type, condition, action, message in rules:
        create_risk_rule(rule_name, rule_type, condition, action, message)
    
    # Create some audit logs
    if created_users:
        admin = created_users[0]
        create_audit_log(admin.id, admin.role.value, "SEED_DATA", "SYSTEM", "INIT", {"message": "System seeded with demo data"})


# Run seed on module load
_seed()
