"""
API routes for Loan Management Platform.
All routes carry the /api prefix.
"""
from typing import Optional
from fastapi import APIRouter, HTTPException, Query

from src.schemas import (
    # User & Auth
    UserCreate, User, UserRole, LoginRequest, LoginResponse,
    # Customer & KYC
    CustomerCreate, Customer, CustomerListResponse, KYCStatus,
    KYCDocumentCreate, KYCDocument, KYCVerifyRequest,
    # Loan Products
    LoanProduct, LoanType,
    # Applications
    LoanApplicationCreate, LoanApplicationUpdate, LoanApplication,
    ApplicationListResponse, ApplicationStatus, ApplicationNoteCreate, ApplicationNote,
    # Risk
    RiskAssessment, RiskOverrideRequest, RiskLevel, RiskRule, RiskRuleCreate,
    # Approvals
    ApprovalRequest, ApprovalRecord, ApprovalAction, PendingApproval,
    # Loans
    Loan, LoanListResponse, LoanWithSchedule, LoanStatus, EMIScheduleEntry,
    PrepaymentRequest, LoanRestructureRequest,
    # Payments
    PaymentCreate, Payment, PaymentListResponse, PaymentStatus,
    # Disbursements
    DisbursementCreate, Disbursement,
    # Reporting
    DashboardMetrics, LoanOfficerStats, CollectionReport, NPAReport,
    # Audit
    AuditLog, AuditLogFilter,
    # GDPR
    GDPRExportRequest, GDPRDeleteRequest, GDPRRequestStatus,
)

from src.services.core import (
    # User operations
    create_user, get_user, get_user_by_email, list_users,
    # Customer operations
    create_customer, get_customer, get_customer_by_user_id, list_customers,
    update_customer_kyc_status,
    # KYC operations
    create_kyc_document, get_kyc_document, list_kyc_documents, verify_kyc_document,
    # Product operations
    list_loan_products, get_loan_product, get_loan_product_by_type,
    # Application operations
    create_application, get_application, list_applications,
    update_application, submit_application, update_application_status,
    assign_application,
    add_application_note, list_application_notes,
    # Risk operations
    create_risk_assessment, get_risk_assessment, override_risk_assessment,
    list_risk_rules, create_risk_rule, update_risk_rule,
    # Approval operations
    create_approval_record, list_approval_records, list_pending_approvals,
    # Loan operations
    create_loan_from_application, get_loan, get_loan_by_number, list_loans,
    get_emi_schedule, calculate_emi, generate_amortization_schedule,
    # Payment operations
    create_payment, process_payment, get_payment, list_payments,
    # Audit operations
    create_audit_log, list_audit_logs,
    # Dashboard
    get_dashboard_metrics,
    # Helpers
    paginate, generate_id, now, today,
)

router = APIRouter()


# =============================================================================
# Health Check
# =============================================================================

@router.get("/api/health")
async def health_check():
    """Health check endpoint."""
    return {"status": "healthy", "service": "loan-management-platform", "version": "1.0.0"}


# =============================================================================
# Authentication Endpoints
# =============================================================================

@router.post("/api/auth/register", response_model=User)
async def register_user(data: UserCreate):
    """Register a new user."""
    # Check if email already exists
    existing = get_user_by_email(data.email)
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user = create_user(data)
    
    # Auto-create customer profile for customer role
    if user.role == UserRole.CUSTOMER:
        create_customer(CustomerCreate(user_id=user.id))
    
    return user


@router.post("/api/auth/login", response_model=LoginResponse)
async def login(data: LoginRequest):
    """Login user and return tokens."""
    user = get_user_by_email(data.email)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    # In production, verify password hash
    # For demo, accept any password
    
    return LoginResponse(
        access_token=f"access_{generate_id()}",
        refresh_token=f"refresh_{generate_id()}",
        token_type="bearer",
        user=user,
    )


@router.get("/api/users", response_model=list[User])
async def get_users(role: Optional[UserRole] = None):
    """List all users, optionally filtered by role."""
    return list_users(role)


@router.get("/api/users/{user_id}", response_model=User)
async def get_user_by_id(user_id: str):
    """Get user by ID."""
    user = get_user(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


# =============================================================================
# Customer Endpoints
# =============================================================================

@router.get("/api/customers", response_model=CustomerListResponse)
async def get_customers(
    kyc_status: Optional[KYCStatus] = None,
    search: Optional[str] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
):
    """List all customers with filtering and pagination."""
    customers = list_customers(kyc_status=kyc_status, search=search)
    result = paginate(customers, page, page_size)
    return CustomerListResponse(**result)


@router.get("/api/customers/{customer_id}", response_model=Customer)
async def get_customer_by_id(customer_id: str):
    """Get customer by ID."""
    customer = get_customer(customer_id)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    return customer


@router.put("/api/customers/{customer_id}", response_model=Customer)
async def update_customer(customer_id: str, data: CustomerCreate):
    """Update customer profile."""
    customer = get_customer(customer_id)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    
    # Update fields
    customer.permanent_address = data.permanent_address
    customer.current_address = data.current_address
    customer.employment_type = data.employment_type
    customer.employer_name = data.employer_name
    customer.monthly_income = data.monthly_income
    customer.pan_number = data.pan_number
    customer.updated_at = now()
    
    return customer


@router.get("/api/customers/{customer_id}/kyc/status")
async def get_customer_kyc_status(customer_id: str):
    """Get customer KYC status and documents."""
    customer = get_customer(customer_id)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    
    documents = list_kyc_documents(customer_id)
    
    return {
        "customer_id": customer_id,
        "kyc_status": customer.kyc_status,
        "kyc_verified_at": customer.kyc_verified_at,
        "kyc_expiry_date": customer.kyc_expiry_date,
        "documents": documents,
    }


@router.post("/api/customers/{customer_id}/kyc/documents", response_model=KYCDocument)
async def upload_kyc_document(customer_id: str, data: KYCDocumentCreate):
    """Upload a KYC document."""
    customer = get_customer(customer_id)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    
    # Ensure customer_id matches
    data.customer_id = customer_id
    document = create_kyc_document(data)
    
    # Update customer KYC status
    if customer.kyc_status == KYCStatus.NOT_STARTED:
        update_customer_kyc_status(customer_id, KYCStatus.IN_PROGRESS)
    
    return document


@router.post("/api/kyc/documents/{document_id}/verify", response_model=KYCDocument)
async def verify_document(document_id: str, data: KYCVerifyRequest):
    """Verify or reject a KYC document."""
    document = get_kyc_document(document_id)
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    
    # For demo, use a system verifier
    verified_doc = verify_kyc_document(
        document_id,
        data.action,
        "system_verifier",
        data.reason
    )
    
    # Check if all documents are verified
    customer = get_customer(document.customer_id)
    if customer:
        docs = list_kyc_documents(document.customer_id)
        all_verified = all(d.status.value == "VERIFIED" for d in docs) and len(docs) >= 2
        if all_verified:
            update_customer_kyc_status(document.customer_id, KYCStatus.VERIFIED)
    
    return verified_doc


@router.post("/api/customers/{customer_id}/gdpr/export")
async def request_gdpr_export(customer_id: str, data: GDPRExportRequest):
    """Request GDPR data export."""
    customer = get_customer(customer_id)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    
    user = get_user(customer.user_id)
    
    return {
        "request_id": generate_id(),
        "request_type": "EXPORT",
        "status": "COMPLETED",
        "requested_at": now(),
        "data": {
            "customer": customer.model_dump(),
            "user": user.model_dump() if user else None,
            "kyc_documents": [d.model_dump() for d in list_kyc_documents(customer_id)],
        }
    }


@router.post("/api/customers/{customer_id}/gdpr/delete")
async def request_gdpr_delete(customer_id: str, data: GDPRDeleteRequest):
    """Request GDPR data deletion."""
    if data.confirmation != "DELETE_MY_DATA":
        raise HTTPException(status_code=400, detail="Invalid confirmation")
    
    customer = get_customer(customer_id)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    
    return {
        "request_id": generate_id(),
        "request_type": "DELETE",
        "status": "PENDING",
        "requested_at": now(),
        "message": "Your deletion request has been received and will be processed within 30 days.",
    }


# =============================================================================
# Loan Product Endpoints
# =============================================================================

@router.get("/api/products", response_model=list[LoanProduct])
async def get_loan_products():
    """List all loan products."""
    return list_loan_products()


@router.get("/api/products/{product_id}", response_model=LoanProduct)
async def get_product(product_id: str):
    """Get loan product by ID."""
    product = get_loan_product(product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return product


# =============================================================================
# Loan Application Endpoints
# =============================================================================

@router.post("/api/applications", response_model=LoanApplication)
async def create_loan_application(data: LoanApplicationCreate):
    """Create a new loan application."""
    customer = get_customer(data.customer_id)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    
    # Validate loan amount against product limits
    product = get_loan_product_by_type(data.loan_type)
    if product:
        if data.requested_amount < product.min_amount or data.requested_amount > product.max_amount:
            raise HTTPException(
                status_code=400,
                detail=f"Loan amount must be between {product.min_amount} and {product.max_amount}"
            )
        if data.tenure_months < product.min_tenure_months or data.tenure_months > product.max_tenure_months:
            raise HTTPException(
                status_code=400,
                detail=f"Tenure must be between {product.min_tenure_months} and {product.max_tenure_months} months"
            )
    
    application = create_application(data)
    return application


@router.get("/api/applications", response_model=ApplicationListResponse)
async def get_applications(
    customer_id: Optional[str] = None,
    status: Optional[ApplicationStatus] = None,
    loan_type: Optional[LoanType] = None,
    assigned_officer_id: Optional[str] = None,
    search: Optional[str] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
):
    """List loan applications with filtering."""
    apps = list_applications(
        customer_id=customer_id,
        status=status,
        loan_type=loan_type,
        assigned_officer_id=assigned_officer_id,
        search=search,
    )
    result = paginate(apps, page, page_size)
    return ApplicationListResponse(**result)


@router.get("/api/applications/{application_id}", response_model=LoanApplication)
async def get_application_by_id(application_id: str):
    """Get application by ID."""
    app = get_application(application_id)
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")
    return app


@router.put("/api/applications/{application_id}", response_model=LoanApplication)
async def update_loan_application(application_id: str, data: LoanApplicationUpdate):
    """Update a loan application (only in DRAFT status)."""
    app = get_application(application_id)
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")
    if app.status != ApplicationStatus.DRAFT:
        raise HTTPException(status_code=400, detail="Can only update draft applications")
    
    updated = update_application(application_id, data)
    return updated


@router.get("/api/applications/{application_id}/status")
async def get_application_status(application_id: str):
    """Get application status with timeline."""
    app = get_application(application_id)
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")
    
    customer = get_customer(app.customer_id)
    user = get_user(customer.user_id) if customer else None
    
    timeline = []
    if app.created_at:
        timeline.append({"stage": "Created", "timestamp": app.created_at, "status": "completed"})
    if app.submitted_at:
        timeline.append({"stage": "Submitted", "timestamp": app.submitted_at, "status": "completed"})
    
    # Add current status
    status_stage_map = {
        ApplicationStatus.KYC_PENDING: "KYC Verification",
        ApplicationStatus.KYC_VERIFIED: "KYC Verified",
        ApplicationStatus.CREDIT_CHECK_PENDING: "Credit Check",
        ApplicationStatus.CREDIT_CHECK_COMPLETED: "Credit Check Completed",
        ApplicationStatus.RISK_ASSESSMENT_PENDING: "Risk Assessment",
        ApplicationStatus.RISK_ASSESSED: "Risk Assessment Completed",
        ApplicationStatus.APPROVAL_PENDING: "Approval",
        ApplicationStatus.APPROVED: "Approved",
        ApplicationStatus.REJECTED: "Rejected",
        ApplicationStatus.DISBURSED: "Disbursed",
    }
    
    return {
        "application_id": application_id,
        "application_number": app.application_number,
        "status": app.status,
        "customer_name": user.full_name if user else "Unknown",
        "loan_type": app.loan_type,
        "requested_amount": app.requested_amount,
        "timeline": timeline,
        "current_stage": status_stage_map.get(app.status, app.status.value),
    }


@router.post("/api/applications/{application_id}/submit", response_model=LoanApplication)
async def submit_loan_application(application_id: str):
    """Submit a draft application for processing."""
    app = get_application(application_id)
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")
    if app.status != ApplicationStatus.DRAFT:
        raise HTTPException(status_code=400, detail="Application already submitted")
    
    submitted = submit_application(application_id)
    return submitted


@router.post("/api/applications/{application_id}/assign")
async def assign_application_to_officer(application_id: str, officer_id: str):
    """Assign application to a loan officer."""
    app = get_application(application_id)
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")
    
    officer = get_user(officer_id)
    if not officer or officer.role not in [UserRole.LOAN_OFFICER, UserRole.SENIOR_LOAN_OFFICER]:
        raise HTTPException(status_code=400, detail="Invalid officer")
    
    assign_application(application_id, officer_id)
    return {"message": "Application assigned successfully", "officer_id": officer_id}


@router.get("/api/applications/{application_id}/documents")
async def get_application_documents(application_id: str):
    """Get documents related to an application."""
    app = get_application(application_id)
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")
    
    documents = list_kyc_documents(app.customer_id)
    return {"application_id": application_id, "documents": documents}


@router.get("/api/applications/{application_id}/notes", response_model=list[ApplicationNote])
async def get_application_notes(application_id: str):
    """Get notes for an application."""
    app = get_application(application_id)
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")
    
    return list_application_notes(application_id)


@router.post("/api/applications/{application_id}/notes", response_model=ApplicationNote)
async def add_note_to_application(application_id: str, data: ApplicationNoteCreate):
    """Add a note to an application."""
    app = get_application(application_id)
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")
    
    # For demo, use system user
    note = add_application_note(
        application_id,
        "system_user",
        "System User",
        data.content
    )
    return note


# =============================================================================
# Risk Assessment Endpoints
# =============================================================================

@router.post("/api/applications/{application_id}/credit-check")
async def initiate_credit_check(application_id: str):
    """Initiate credit check for an application."""
    app = get_application(application_id)
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")
    
    # Update status
    update_application_status(application_id, ApplicationStatus.CREDIT_CHECK_PENDING)
    
    # Simulate credit check (in production, call Experian API)
    customer = get_customer(app.customer_id)
    credit_score = customer.credit_score if customer else 650
    
    # Update to completed
    app = update_application_status(application_id, ApplicationStatus.CREDIT_CHECK_COMPLETED)
    app.credit_score = credit_score
    
    return {
        "application_id": application_id,
        "credit_score": credit_score,
        "score_band": "GOOD" if credit_score >= 700 else "FAIR" if credit_score >= 600 else "POOR",
        "status": "COMPLETED",
    }


@router.get("/api/applications/{application_id}/risk-score", response_model=RiskAssessment)
async def get_risk_score(application_id: str):
    """Get risk assessment for an application."""
    assessment = get_risk_assessment(application_id)
    if not assessment:
        raise HTTPException(status_code=404, detail="Risk assessment not found. Run risk assessment first.")
    return assessment


@router.post("/api/applications/{application_id}/risk-assessment", response_model=RiskAssessment)
async def run_risk_assessment(application_id: str):
    """Run risk assessment for an application."""
    app = get_application(application_id)
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")
    
    # Update status
    update_application_status(application_id, ApplicationStatus.RISK_ASSESSMENT_PENDING)
    
    # Create assessment
    assessment = create_risk_assessment(application_id)
    
    return assessment


@router.post("/api/applications/{application_id}/risk-override", response_model=RiskAssessment)
async def override_risk(application_id: str, data: RiskOverrideRequest):
    """Override risk assessment (requires justification)."""
    app = get_application(application_id)
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")
    
    if not data.reason or len(data.reason) < 10:
        raise HTTPException(status_code=400, detail="Override reason must be at least 10 characters")
    
    assessment = override_risk_assessment(
        application_id,
        data.new_risk_level,
        data.reason,
        "risk_manager"
    )
    
    if not assessment:
        raise HTTPException(status_code=404, detail="Risk assessment not found")
    
    return assessment


@router.get("/api/risk/rules", response_model=list[RiskRule])
async def get_risk_rules():
    """Get all risk rules."""
    return list_risk_rules()


@router.post("/api/risk/rules", response_model=RiskRule)
async def create_new_risk_rule(data: RiskRuleCreate):
    """Create a new risk rule."""
    rule = create_risk_rule(
        data.rule_name,
        data.rule_type,
        data.condition,
        data.action,
        data.message,
    )
    return rule


@router.put("/api/risk/rules/{rule_id}", response_model=RiskRule)
async def update_existing_risk_rule(rule_id: str, data: RiskRuleCreate):
    """Update an existing risk rule."""
    rule = update_risk_rule(
        rule_id,
        rule_name=data.rule_name,
        rule_type=data.rule_type,
        condition=data.condition,
        action=data.action,
        message=data.message,
    )
    if not rule:
        raise HTTPException(status_code=404, detail="Rule not found")
    return rule


# =============================================================================
# Approval Endpoints
# =============================================================================

@router.get("/api/approvals/pending")
async def get_pending_approvals():
    """Get applications pending approval."""
    apps = list_pending_approvals()
    
    result = []
    for app in apps:
        customer = get_customer(app.customer_id)
        user = get_user(customer.user_id) if customer else None
        
        result.append({
            "application": app,
            "customer_name": user.full_name if user else "Unknown",
            "pending_since": app.updated_at,
            "sla_remaining_hours": 24.0,  # Simplified
        })
    
    return result


@router.post("/api/applications/{application_id}/approve", response_model=ApprovalRecord)
async def approve_application(application_id: str, data: ApprovalRequest):
    """Process approval action on an application."""
    app = get_application(application_id)
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")
    
    if app.status not in [ApplicationStatus.RISK_ASSESSED, ApplicationStatus.APPROVAL_PENDING, ApplicationStatus.REFERRED]:
        raise HTTPException(status_code=400, detail=f"Application cannot be approved in {app.status} status")
    
    # Determine next approval level
    next_level = app.current_approval_level + 1
    
    record = create_approval_record(
        application_id,
        next_level,
        "approver_user",
        "Approver User",
        data.action,
        data.comments,
        data.conditions,
    )
    
    return record


@router.post("/api/applications/{application_id}/reject", response_model=ApprovalRecord)
async def reject_application(application_id: str, data: ApprovalRequest):
    """Reject an application."""
    app = get_application(application_id)
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")
    
    if not data.comments:
        raise HTTPException(status_code=400, detail="Rejection reason is required")
    
    record = create_approval_record(
        application_id,
        app.current_approval_level + 1,
        "approver_user",
        "Approver User",
        ApprovalAction.REJECT,
        data.comments,
    )
    
    return record


@router.post("/api/applications/{application_id}/refer", response_model=ApprovalRecord)
async def refer_application(application_id: str, data: ApprovalRequest):
    """Refer application to higher authority."""
    app = get_application(application_id)
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")
    
    record = create_approval_record(
        application_id,
        app.current_approval_level + 1,
        "approver_user",
        "Approver User",
        ApprovalAction.REFER,
        data.comments,
    )
    
    return record


@router.get("/api/approvals/history/{application_id}", response_model=list[ApprovalRecord])
async def get_approval_history(application_id: str):
    """Get approval history for an application."""
    app = get_application(application_id)
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")
    
    return list_approval_records(application_id)


# =============================================================================
# Loan Management Endpoints
# =============================================================================

@router.get("/api/loans", response_model=LoanListResponse)
async def get_loans(
    customer_id: Optional[str] = None,
    status: Optional[LoanStatus] = None,
    loan_type: Optional[LoanType] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
):
    """List loans with filtering."""
    loans = list_loans(customer_id=customer_id, status=status, loan_type=loan_type)
    result = paginate(loans, page, page_size)
    return LoanListResponse(**result)


@router.get("/api/loans/{loan_id}", response_model=Loan)
async def get_loan_by_id(loan_id: str):
    """Get loan by ID."""
    loan = get_loan(loan_id)
    if not loan:
        raise HTTPException(status_code=404, detail="Loan not found")
    return loan


@router.get("/api/loans/{loan_id}/schedule", response_model=list[EMIScheduleEntry])
async def get_loan_schedule(loan_id: str):
    """Get EMI schedule for a loan."""
    loan = get_loan(loan_id)
    if not loan:
        raise HTTPException(status_code=404, detail="Loan not found")
    
    return get_emi_schedule(loan_id)


@router.get("/api/loans/{loan_id}/payments", response_model=list[Payment])
async def get_loan_payments(loan_id: str):
    """Get payment history for a loan."""
    loan = get_loan(loan_id)
    if not loan:
        raise HTTPException(status_code=404, detail="Loan not found")
    
    return list_payments(loan_id=loan_id)


@router.post("/api/loans/{loan_id}/prepayment")
async def make_prepayment(loan_id: str, data: PrepaymentRequest):
    """Make a prepayment on a loan."""
    loan = get_loan(loan_id)
    if not loan:
        raise HTTPException(status_code=404, detail="Loan not found")
    
    if data.amount > loan.outstanding_principal:
        raise HTTPException(status_code=400, detail="Prepayment amount exceeds outstanding principal")
    
    # Create payment
    from src.schemas import PaymentCreate
    payment = create_payment(PaymentCreate(
        loan_id=loan_id,
        amount=data.amount,
        payment_method=data.payment_method,
    ))
    
    # Process payment
    processed = process_payment(payment.id, success=True)
    
    # Recalculate schedule (simplified)
    new_outstanding = loan.outstanding_principal - data.amount
    
    return {
        "payment_id": payment.id,
        "amount": data.amount,
        "new_outstanding_principal": new_outstanding,
        "message": "Prepayment processed successfully",
    }


@router.get("/api/loans/{loan_id}/statement")
async def get_loan_statement(loan_id: str):
    """Get loan statement."""
    loan = get_loan(loan_id)
    if not loan:
        raise HTTPException(status_code=404, detail="Loan not found")
    
    customer = get_customer(loan.customer_id)
    user = get_user(customer.user_id) if customer else None
    payments = list_payments(loan_id=loan_id)
    schedule = get_emi_schedule(loan_id)
    
    return {
        "loan": loan,
        "customer_name": user.full_name if user else "Unknown",
        "payments": payments,
        "schedule": schedule,
        "generated_at": now(),
    }


@router.post("/api/loans/{loan_id}/restructure")
async def restructure_loan(loan_id: str, data: LoanRestructureRequest):
    """Restructure a loan with new terms."""
    loan = get_loan(loan_id)
    if not loan:
        raise HTTPException(status_code=404, detail="Loan not found")
    
    # Validate new tenure
    if data.new_tenure_months < 6:
        raise HTTPException(status_code=400, detail="Minimum tenure is 6 months")
    
    # Calculate new EMI
    new_rate = data.new_interest_rate if data.new_interest_rate else loan.interest_rate
    new_emi = calculate_emi(loan.outstanding_principal, new_rate, data.new_tenure_months)
    
    return {
        "loan_id": loan_id,
        "original_emi": loan.emi_amount,
        "new_emi": new_emi,
        "new_tenure_months": data.new_tenure_months,
        "new_interest_rate": new_rate,
        "message": "Restructure request submitted for approval",
    }


# =============================================================================
# Payment Endpoints
# =============================================================================

@router.post("/api/payments", response_model=Payment)
async def create_new_payment(data: PaymentCreate):
    """Create a new payment."""
    loan = get_loan(data.loan_id)
    if not loan:
        raise HTTPException(status_code=404, detail="Loan not found")
    
    payment = create_payment(data)
    
    # Auto-process for demo
    process_payment(payment.id, success=True)
    
    return get_payment(payment.id)


@router.get("/api/payments/{payment_id}", response_model=Payment)
async def get_payment_by_id(payment_id: str):
    """Get payment by ID."""
    payment = get_payment(payment_id)
    if not payment:
        raise HTTPException(status_code=404, detail="Payment not found")
    return payment


@router.get("/api/payments", response_model=PaymentListResponse)
async def get_all_payments(
    loan_id: Optional[str] = None,
    status: Optional[PaymentStatus] = None,
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
):
    """List all payments with filtering."""
    payments = list_payments(loan_id=loan_id, status=status)
    result = paginate(payments, page, page_size)
    return PaymentListResponse(**result)


@router.post("/api/payments/reconcile")
async def reconcile_payments():
    """Run payment reconciliation (daily batch)."""
    all_payments = list_payments()
    
    matched = 0
    unmatched = 0
    
    for payment in all_payments:
        if payment.status == PaymentStatus.SUCCESS and payment.bank_reference:
            matched += 1
        elif payment.status == PaymentStatus.PROCESSING:
            unmatched += 1
    
    return {
        "date": today(),
        "total_payments": len(all_payments),
        "matched": matched,
        "unmatched": unmatched,
        "status": "COMPLETED",
    }


# =============================================================================
# Disbursement Endpoints
# =============================================================================

@router.post("/api/disbursements", response_model=Disbursement)
async def create_disbursement(data: DisbursementCreate):
    """Create a disbursement for an approved loan."""
    # Find application for the loan
    apps = list_applications(status=ApplicationStatus.APPROVED)
    
    # Create loan from first approved application
    for app in apps:
        loan = create_loan_from_application(app.id)
        if loan:
            disbursement = Disbursement(
                id=generate_id(),
                loan_id=loan.id,
                amount=loan.principal_amount,
                beneficiary_account=data.beneficiary_account,
                beneficiary_ifsc=data.beneficiary_ifsc,
                disbursement_date=now(),
                bank_reference=f"NEFT{generate_id()[:10].upper()}",
                status="COMPLETED",
                created_at=now(),
            )
            return disbursement
    
    raise HTTPException(status_code=400, detail="No approved applications available for disbursement")


# =============================================================================
# Reporting & Analytics Endpoints
# =============================================================================

@router.get("/api/dashboard/metrics", response_model=DashboardMetrics)
async def get_dashboard():
    """Get dashboard metrics."""
    metrics = get_dashboard_metrics()
    return DashboardMetrics(**metrics)


@router.get("/api/reports/loan-officers")
async def get_loan_officer_stats():
    """Get loan officer performance statistics."""
    officers = list_users(role=UserRole.LOAN_OFFICER)
    officers.extend(list_users(role=UserRole.SENIOR_LOAN_OFFICER))
    
    stats = []
    for officer in officers:
        assigned = list_applications(assigned_officer_id=officer.id)
        pending_kyc = len([a for a in assigned if a.status == ApplicationStatus.KYC_PENDING])
        pending_approval = len([a for a in assigned if a.status == ApplicationStatus.APPROVAL_PENDING])
        
        stats.append({
            "officer_id": officer.id,
            "officer_name": officer.full_name,
            "assigned_applications": len(assigned),
            "completed_today": 0,  # Simplified
            "pending_kyc": pending_kyc,
            "pending_approval": pending_approval,
            "avg_processing_days": 3.5,  # Simplified
        })
    
    return stats


@router.get("/api/reports/collections")
async def get_collection_report():
    """Get collection report."""
    payments = list_payments(status=PaymentStatus.SUCCESS)
    total_collected = sum(p.amount for p in payments)
    
    loans = list_loans()
    total_due = sum(l.emi_amount for l in loans if l.status == LoanStatus.ACTIVE)
    
    return {
        "date": today(),
        "total_due": total_due,
        "total_collected": total_collected,
        "collection_rate": (total_collected / total_due * 100) if total_due > 0 else 0,
        "overdue_buckets": {
            "0": sum(l.outstanding_principal for l in loans if l.dpd == 0),
            "1-30": sum(l.outstanding_principal for l in loans if 1 <= l.dpd <= 30),
            "31-60": sum(l.outstanding_principal for l in loans if 31 <= l.dpd <= 60),
            "61-90": sum(l.outstanding_principal for l in loans if 61 <= l.dpd <= 90),
            "90+": sum(l.outstanding_principal for l in loans if l.dpd > 90),
        }
    }


@router.get("/api/reports/npa")
async def get_npa_report():
    """Get NPA (Non-Performing Assets) report."""
    loans = list_loans()
    npa_loans = [l for l in loans if l.dpd > 90]
    
    npa_by_type = {}
    for loan in npa_loans:
        loan_type = loan.loan_type.value
        npa_by_type[loan_type] = npa_by_type.get(loan_type, 0) + loan.outstanding_principal
    
    return {
        "total_npa_accounts": len(npa_loans),
        "total_npa_amount": sum(l.outstanding_principal for l in npa_loans),
        "npa_by_loan_type": npa_by_type,
        "aging_analysis": {
            "91-180": len([l for l in npa_loans if 91 <= l.dpd <= 180]),
            "181-365": len([l for l in npa_loans if 181 <= l.dpd <= 365]),
            "365+": len([l for l in npa_loans if l.dpd > 365]),
        }
    }


@router.get("/api/reports/disbursements")
async def get_disbursement_report():
    """Get disbursement report."""
    loans = list_loans()
    
    return {
        "total_disbursed": len(loans),
        "total_amount": sum(l.principal_amount for l in loans),
        "by_loan_type": {
            lt.value: sum(l.principal_amount for l in loans if l.loan_type == lt)
            for lt in LoanType
        },
        "generated_at": now(),
    }


# =============================================================================
# EMI Calculator Endpoint
# =============================================================================

@router.get("/api/calculator/emi")
async def calculate_emi_preview(
    principal: float = Query(..., gt=0),
    annual_rate: float = Query(..., gt=0, le=50),
    tenure_months: int = Query(..., gt=0, le=360),
):
    """Calculate EMI for given parameters."""
    emi = calculate_emi(principal, annual_rate, tenure_months)
    total_amount = emi * tenure_months
    total_interest = total_amount - principal
    
    return {
        "principal": principal,
        "annual_rate": annual_rate,
        "tenure_months": tenure_months,
        "emi": emi,
        "total_amount": round(total_amount, 2),
        "total_interest": round(total_interest, 2),
    }


# =============================================================================
# Audit Log Endpoints
# =============================================================================

@router.get("/api/audit-logs", response_model=list[AuditLog])
async def get_audit_logs(
    user_id: Optional[str] = None,
    resource_type: Optional[str] = None,
    limit: int = Query(100, ge=1, le=1000),
):
    """Get audit logs with filtering."""
    return list_audit_logs(user_id=user_id, resource_type=resource_type, limit=limit)
