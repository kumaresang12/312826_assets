"""API routes for Loan Management Platform."""

from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from src.schemas import (
    Application,
    ApplicationCreate,
    ApplicationDetail,
    ApplicationListItem,
    ApplicationStatus,
    ApplicationUpdate,
    ApprovalRequest,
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
    EscalationRequest,
    HealthResponse,
    Loan,
    LoanAcceptRequest,
    LoanCalculatorInput,
    LoanCalculatorResult,
    LoanOfficer,
    LoanType,
    Note,
    NoteCreate,
    OfficerDashboard,
    RejectionRequest,
    StatusLog,
)
from src.services.core import (
    accept_loan,
    approve_application,
    calculate_loan,
    create_application,
    create_customer,
    create_document,
    create_note,
    escalate_application,
    get_all_loan_officers,
    get_application,
    get_application_document_requests,
    get_application_documents,
    get_application_notes,
    get_application_status_logs,
    get_credit_check,
    get_customer,
    get_customer_by_email,
    get_customer_dashboard,
    get_customer_loans,
    get_document,
    get_emi_schedule,
    get_loan_by_application,
    get_loan_officer,
    get_officer_dashboard,
    initiate_credit_check,
    list_applications,
    reject_application,
    request_document,
    start_review,
    submit_application,
    update_application,
    update_customer,
    update_document_status,
)

router = APIRouter()


# ============== Health Check ==============

@router.get("/api/health", response_model=HealthResponse)
async def health_check() -> HealthResponse:
    """Health check endpoint."""
    return HealthResponse()


# ============== Customer Endpoints ==============

@router.post("/api/customers", response_model=Customer, status_code=201)
async def create_customer_endpoint(data: CustomerCreate) -> Customer:
    """Create a new customer account."""
    existing = get_customer_by_email(data.email)
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    return create_customer(data)


@router.get("/api/customers/{customer_id}", response_model=Customer)
async def get_customer_endpoint(customer_id: str) -> Customer:
    """Get customer by ID."""
    customer = get_customer(customer_id)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    return customer


@router.patch("/api/customers/{customer_id}", response_model=Customer)
async def update_customer_endpoint(customer_id: str, data: CustomerUpdate) -> Customer:
    """Update customer profile."""
    customer = update_customer(customer_id, data)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    return customer


@router.get("/api/customers/{customer_id}/dashboard", response_model=CustomerDashboard)
async def get_customer_dashboard_endpoint(customer_id: str) -> CustomerDashboard:
    """Get customer dashboard summary."""
    customer = get_customer(customer_id)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    return get_customer_dashboard(customer_id)


@router.get("/api/customers/{customer_id}/loans", response_model=list[Loan])
async def get_customer_loans_endpoint(customer_id: str) -> list[Loan]:
    """Get all loans for a customer."""
    customer = get_customer(customer_id)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    return get_customer_loans(customer_id)


# ============== Loan Officer Endpoints ==============

@router.get("/api/officers", response_model=list[LoanOfficer])
async def get_officers_endpoint() -> list[LoanOfficer]:
    """Get all loan officers."""
    return get_all_loan_officers()


@router.get("/api/officers/{officer_id}", response_model=LoanOfficer)
async def get_officer_endpoint(officer_id: str) -> LoanOfficer:
    """Get loan officer by ID."""
    officer = get_loan_officer(officer_id)
    if not officer:
        raise HTTPException(status_code=404, detail="Officer not found")
    return officer


@router.get("/api/officers/{officer_id}/dashboard", response_model=OfficerDashboard)
async def get_officer_dashboard_endpoint(officer_id: str) -> OfficerDashboard:
    """Get officer dashboard summary."""
    officer = get_loan_officer(officer_id)
    if not officer:
        raise HTTPException(status_code=404, detail="Officer not found")
    return get_officer_dashboard(officer_id)


# ============== Application Endpoints ==============

@router.post("/api/applications", response_model=Application, status_code=201)
async def create_application_endpoint(data: ApplicationCreate) -> Application:
    """Create a new loan application (draft)."""
    customer = get_customer(data.customer_id)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    return create_application(data)


@router.get("/api/applications", response_model=list[ApplicationListItem])
async def list_applications_endpoint(
    customer_id: Optional[str] = Query(None),
    officer_id: Optional[str] = Query(None),
    status: Optional[ApplicationStatus] = Query(None),
    loan_type: Optional[LoanType] = Query(None),
    search: Optional[str] = Query(None),
) -> list[ApplicationListItem]:
    """List applications with optional filters."""
    return list_applications(
        customer_id=customer_id,
        officer_id=officer_id,
        status=status,
        loan_type=loan_type,
        search=search,
    )


@router.get("/api/applications/{app_id}", response_model=ApplicationDetail)
async def get_application_endpoint(app_id: str) -> ApplicationDetail:
    """Get application with full details."""
    application = get_application(app_id)
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
    
    customer = get_customer(application.customer_id)
    documents = get_application_documents(app_id)
    document_requests = get_application_document_requests(app_id)
    notes = get_application_notes(app_id)
    status_logs = get_application_status_logs(app_id)
    credit_check = get_credit_check(app_id)
    
    return ApplicationDetail(
        **application.model_dump(),
        customer=customer,
        documents=documents,
        document_requests=document_requests,
        notes=notes,
        status_logs=status_logs,
        credit_check=credit_check,
    )


@router.patch("/api/applications/{app_id}", response_model=Application)
async def update_application_endpoint(app_id: str, data: ApplicationUpdate) -> Application:
    """Update application (only allowed for drafts)."""
    application = get_application(app_id)
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
    if application.status != ApplicationStatus.DRAFT:
        raise HTTPException(status_code=400, detail="Only draft applications can be updated")
    
    updated = update_application(app_id, data)
    if not updated:
        raise HTTPException(status_code=500, detail="Update failed")
    return updated


@router.post("/api/applications/{app_id}/submit", response_model=Application)
async def submit_application_endpoint(app_id: str) -> Application:
    """Submit a draft application for review."""
    application = submit_application(app_id)
    if not application:
        raise HTTPException(status_code=400, detail="Application cannot be submitted")
    return application


@router.post("/api/applications/{app_id}/start-review", response_model=Application)
async def start_review_endpoint(app_id: str, officer_id: str = Query(...)) -> Application:
    """Start reviewing an application (officer action)."""
    application = start_review(app_id, officer_id)
    if not application:
        raise HTTPException(status_code=400, detail="Application cannot be reviewed")
    return application


# ============== Document Endpoints ==============

@router.post("/api/applications/{app_id}/documents", response_model=Document, status_code=201)
async def upload_document_endpoint(app_id: str, data: DocumentCreate) -> Document:
    """Upload a document for an application."""
    application = get_application(app_id)
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
    
    # Override application_id from path
    data.application_id = app_id
    return create_document(data)


@router.get("/api/applications/{app_id}/documents", response_model=list[Document])
async def get_documents_endpoint(app_id: str) -> list[Document]:
    """Get all documents for an application."""
    application = get_application(app_id)
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
    return get_application_documents(app_id)


@router.get("/api/documents/{doc_id}", response_model=Document)
async def get_document_endpoint(doc_id: str) -> Document:
    """Get document by ID."""
    document = get_document(doc_id)
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    return document


@router.patch("/api/documents/{doc_id}", response_model=Document)
async def update_document_endpoint(doc_id: str, data: DocumentUpdate) -> Document:
    """Update document status (verify/reject)."""
    document = update_document_status(doc_id, data)
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
    return document


@router.post("/api/applications/{app_id}/request-documents", response_model=DocumentRequest, status_code=201)
async def request_documents_endpoint(
    app_id: str,
    data: DocumentRequestCreate,
    officer_id: str = Query(...),
) -> DocumentRequest:
    """Request additional documents from customer."""
    application = get_application(app_id)
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
    return request_document(app_id, officer_id, data)


@router.get("/api/applications/{app_id}/document-requests", response_model=list[DocumentRequest])
async def get_document_requests_endpoint(app_id: str) -> list[DocumentRequest]:
    """Get pending document requests for an application."""
    application = get_application(app_id)
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
    return get_application_document_requests(app_id)


# ============== Credit Check Endpoints ==============

@router.post("/api/applications/{app_id}/credit-check", response_model=CreditCheck, status_code=201)
async def initiate_credit_check_endpoint(
    app_id: str,
    officer_id: str = Query(...),
) -> CreditCheck:
    """Initiate credit bureau check for an application."""
    credit_check = initiate_credit_check(app_id, officer_id)
    if not credit_check:
        raise HTTPException(status_code=400, detail="Credit check cannot be initiated")
    return credit_check


@router.get("/api/applications/{app_id}/credit-check", response_model=CreditCheck)
async def get_credit_check_endpoint(app_id: str) -> CreditCheck:
    """Get credit check result for an application."""
    credit_check = get_credit_check(app_id)
    if not credit_check:
        raise HTTPException(status_code=404, detail="Credit check not found")
    return credit_check


# ============== Decision Endpoints ==============

@router.post("/api/applications/{app_id}/approve", response_model=Application)
async def approve_application_endpoint(app_id: str, data: ApprovalRequest) -> Application:
    """Approve a loan application."""
    application = approve_application(
        app_id,
        data.officer_id,
        data.approved_amount,
        data.approved_rate,
        data.approved_tenure_months,
        data.conditions,
    )
    if not application:
        raise HTTPException(status_code=400, detail="Application cannot be approved")
    return application


@router.post("/api/applications/{app_id}/reject", response_model=Application)
async def reject_application_endpoint(app_id: str, data: RejectionRequest) -> Application:
    """Reject a loan application."""
    application = reject_application(app_id, data.officer_id, data.reason, data.additional_comments)
    if not application:
        raise HTTPException(status_code=400, detail="Application cannot be rejected")
    return application


@router.post("/api/applications/{app_id}/escalate", response_model=Application)
async def escalate_application_endpoint(app_id: str, data: EscalationRequest) -> Application:
    """Escalate application to senior officer."""
    application = escalate_application(app_id, data.officer_id, data.reason)
    if not application:
        raise HTTPException(status_code=400, detail="Application cannot be escalated")
    return application


# ============== Loan Endpoints ==============

@router.get("/api/applications/{app_id}/loan", response_model=Loan)
async def get_loan_endpoint(app_id: str) -> Loan:
    """Get loan details for an approved application."""
    loan = get_loan_by_application(app_id)
    if not loan:
        raise HTTPException(status_code=404, detail="Loan not found")
    return loan


@router.post("/api/applications/{app_id}/accept-loan", response_model=Loan)
async def accept_loan_endpoint(app_id: str, data: LoanAcceptRequest) -> Loan:
    """Accept loan offer and provide bank details."""
    loan = accept_loan(app_id, data)
    if not loan:
        raise HTTPException(status_code=400, detail="Loan cannot be accepted")
    return loan


@router.get("/api/loans/{loan_id}/emi-schedule", response_model=list[EMIScheduleItem])
async def get_emi_schedule_endpoint(loan_id: str) -> list[EMIScheduleItem]:
    """Get EMI schedule for a loan."""
    schedule = get_emi_schedule(loan_id)
    if not schedule:
        raise HTTPException(status_code=404, detail="EMI schedule not found")
    return schedule


# ============== Note Endpoints ==============

@router.post("/api/applications/{app_id}/notes", response_model=Note, status_code=201)
async def create_note_endpoint(app_id: str, data: NoteCreate) -> Note:
    """Add internal note to an application."""
    application = get_application(app_id)
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
    
    # Override application_id from path
    data.application_id = app_id
    return create_note(data)


@router.get("/api/applications/{app_id}/notes", response_model=list[Note])
async def get_notes_endpoint(app_id: str) -> list[Note]:
    """Get all notes for an application."""
    application = get_application(app_id)
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
    return get_application_notes(app_id)


# ============== Status Log Endpoints ==============

@router.get("/api/applications/{app_id}/status-logs", response_model=list[StatusLog])
async def get_status_logs_endpoint(app_id: str) -> list[StatusLog]:
    """Get status change history for an application."""
    application = get_application(app_id)
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
    return get_application_status_logs(app_id)


# ============== Loan Calculator ==============

@router.post("/api/loan-calculator", response_model=LoanCalculatorResult)
async def calculate_loan_endpoint(data: LoanCalculatorInput) -> LoanCalculatorResult:
    """Calculate indicative EMI and loan details."""
    return calculate_loan(data)


# ============== Lookup Endpoints ==============

@router.get("/api/loan-types")
async def get_loan_types() -> list[dict]:
    """Get all available loan types with their parameters."""
    from src.services.core import LOAN_PRODUCTS
    
    return [
        {
            "type": lt.value,
            "name": lt.value.title(),
            "min_amount": float(config["min_amount"]),
            "max_amount": float(config["max_amount"]),
            "min_tenure": config["min_tenure"],
            "max_tenure": config["max_tenure"],
            "min_rate": float(config["min_rate"]),
            "max_rate": float(config["max_rate"]),
            "indicative_rate": float(config["indicative_rate"]),
        }
        for lt, config in LOAN_PRODUCTS.items()
    ]


@router.get("/api/document-categories")
async def get_document_categories() -> list[dict]:
    """Get all document categories."""
    return [
        {"value": cat.value, "label": cat.value.replace("_", " ").title()}
        for cat in DocumentCategory
    ]


@router.get("/api/application-statuses")
async def get_application_statuses() -> list[dict]:
    """Get all application statuses."""
    return [
        {"value": status.value, "label": status.value.replace("_", " ").title()}
        for status in ApplicationStatus
    ]
