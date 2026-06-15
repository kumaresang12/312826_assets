from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, Optional, List
from datetime import datetime, date

from src.database import get_store
from src.services import core
from src.schemas import (
    CustomerCreate, CustomerUpdate, CustomerResponse, PaginatedCustomerResponse,
    KycCreate, KycUpdate, KycVerify, KycResponse,
    LoanApplicationCreate, LoanApplicationUpdate, LoanApplicationResponse, PaginatedLoanApplicationResponse,
    DocumentCreate, DocumentResponse, DocumentListResponse,
    RiskAssessmentCreate, RiskAssessmentResponse, PaginatedRiskAssessmentResponse,
    ApprovalDecision, ApprovalEscalate, ApprovalAssign, ApprovalResponse, PaginatedApprovalResponse,
    DisbursementCreate, DisbursementReverse, DisbursementResponse, PaginatedDisbursementResponse, AccountVerificationResponse,
    EmiScheduleCreate, EmiScheduleResponse, PaginatedEmiScheduleResponse,
    EmiInstallmentResponse, EmiInstallmentListResponse, EmiCalculateRequest, EmiCalculateResponse,
    PaymentCreate, PaymentResponse, PaginatedPaymentResponse, PaymentReceiptResponse,
    LoanResponse, PaginatedLoanResponse, LoanStatementResponse, ForeclosureQuoteResponse,
    AuditLogResponse, PaginatedAuditLogResponse,
    DashboardStats, ApplicationsTrendResponse, RiskDistributionResponse,
    NotificationCreate, NotificationResponse, PaginatedNotificationResponse,
    UserCreate, UserUpdate, UserResponse, PaginatedUserResponse,
    DisbursementSummaryReport, CollectionSummaryReport, DelinquencyReport, PortfolioSummaryReport,
)

router = APIRouter()


# Health Check
@router.get("/health")
def health_check():
    return {"status": "healthy", "timestamp": datetime.utcnow().isoformat() + "Z"}


# Customer Endpoints
@router.get("/customers", response_model=PaginatedCustomerResponse)
def list_customers(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    kyc_status: Optional[str] = Query(default=None),
    sort_by: Optional[str] = Query(default="created_at"),
    order: Optional[str] = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_customers(store, search, status, kyc_status, sort_by, order, page, page_size)


@router.post("/customers", response_model=CustomerResponse, status_code=201)
def create_customer(body: CustomerCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_customer(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/customers/{customer_id}", response_model=CustomerResponse)
def get_customer(customer_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_customer(store, customer_id)
    if not result:
        raise HTTPException(status_code=404, detail="Customer not found")
    return result


@router.put("/customers/{customer_id}", response_model=CustomerResponse)
def update_customer(customer_id: str, body: CustomerUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_customer(store, customer_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Customer not found")
    return result


@router.delete("/customers/{customer_id}", status_code=204)
def delete_customer(customer_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_customer(store, customer_id)
    if not result:
        raise HTTPException(status_code=404, detail="Customer not found")
    return None


# KYC Endpoints
@router.get("/customers/{customer_id}/kyc", response_model=KycResponse)
def get_customer_kyc(customer_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_customer_kyc(store, customer_id)
    if not result:
        raise HTTPException(status_code=404, detail="KYC not found")
    return result


@router.post("/customers/{customer_id}/kyc", response_model=KycResponse, status_code=201)
def submit_customer_kyc(customer_id: str, body: KycCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.submit_customer_kyc(store, customer_id, body)
    if "error" in result:
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.put("/customers/{customer_id}/kyc", response_model=KycResponse)
def update_customer_kyc(customer_id: str, body: KycUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_customer_kyc(store, customer_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="KYC not found")
    return result


@router.post("/customers/{customer_id}/kyc/verify", response_model=KycResponse)
def verify_customer_kyc(customer_id: str, body: KycVerify, store: dict[str, Any] = Depends(get_store)):
    result = core.verify_customer_kyc(store, customer_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="KYC not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Loan Application Endpoints
@router.get("/loan-applications", response_model=PaginatedLoanApplicationResponse)
def list_loan_applications(
    search: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    channel: Optional[str] = Query(default=None),
    customer_id: Optional[str] = Query(default=None),
    min_amount: Optional[float] = Query(default=None, ge=0),
    max_amount: Optional[float] = Query(default=None, ge=0),
    from_date: Optional[date] = Query(default=None),
    to_date: Optional[date] = Query(default=None),
    sort_by: Optional[str] = Query(default="created_at"),
    order: Optional[str] = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_loan_applications(
        store, search, status, channel, customer_id,
        min_amount, max_amount, from_date, to_date,
        sort_by, order, page, page_size
    )


@router.post("/loan-applications", response_model=LoanApplicationResponse, status_code=201)
def create_loan_application(body: LoanApplicationCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_loan_application(store, body)
    if "error" in result:
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/loan-applications/{application_id}", response_model=LoanApplicationResponse)
def get_loan_application(application_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_loan_application(store, application_id)
    if not result:
        raise HTTPException(status_code=404, detail="Loan application not found")
    return result


@router.put("/loan-applications/{application_id}", response_model=LoanApplicationResponse)
def update_loan_application(application_id: str, body: LoanApplicationUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_loan_application(store, application_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Loan application not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.delete("/loan-applications/{application_id}", status_code=204)
def delete_loan_application(application_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_loan_application(store, application_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Loan application not found")
    if result is False:
        raise HTTPException(status_code=422, detail="Only draft applications can be deleted")
    return None


@router.post("/loan-applications/{application_id}/submit", response_model=LoanApplicationResponse)
def submit_loan_application(application_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.submit_loan_application(store, application_id)
    if not result:
        raise HTTPException(status_code=404, detail="Loan application not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Document Endpoints
@router.get("/loan-applications/{application_id}/documents", response_model=DocumentListResponse)
def list_application_documents(application_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.list_application_documents(store, application_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Loan application not found")
    return result


@router.post("/loan-applications/{application_id}/documents", response_model=DocumentResponse, status_code=201)
def upload_application_document(application_id: str, body: DocumentCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.upload_application_document(store, application_id, body)
    if "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])
    return result


@router.get("/loan-applications/{application_id}/documents/{document_id}", response_model=DocumentResponse)
def get_application_document(application_id: str, document_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_application_document(store, application_id, document_id)
    if not result:
        raise HTTPException(status_code=404, detail="Document not found")
    return result


@router.delete("/loan-applications/{application_id}/documents/{document_id}", status_code=204)
def delete_application_document(application_id: str, document_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_application_document(store, application_id, document_id)
    if not result:
        raise HTTPException(status_code=404, detail="Document not found")
    return None


# Risk Assessment Endpoints
@router.get("/risk-assessments", response_model=PaginatedRiskAssessmentResponse)
def list_risk_assessments(
    application_id: Optional[str] = Query(default=None),
    risk_grade: Optional[str] = Query(default=None),
    recommendation: Optional[str] = Query(default=None),
    fraud_flag: Optional[bool] = Query(default=None),
    min_score: Optional[int] = Query(default=None, ge=0, le=1000),
    max_score: Optional[int] = Query(default=None, ge=0, le=1000),
    from_date: Optional[date] = Query(default=None),
    to_date: Optional[date] = Query(default=None),
    sort_by: Optional[str] = Query(default="created_at"),
    order: Optional[str] = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_risk_assessments(
        store, application_id, risk_grade, recommendation, fraud_flag,
        min_score, max_score, from_date, to_date, sort_by, order, page, page_size
    )


@router.post("/risk-assessments", response_model=RiskAssessmentResponse, status_code=201)
def create_risk_assessment(body: RiskAssessmentCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_risk_assessment(store, body)
    if "error" in result:
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/risk-assessments/{assessment_id}", response_model=RiskAssessmentResponse)
def get_risk_assessment(assessment_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_risk_assessment(store, assessment_id)
    if not result:
        raise HTTPException(status_code=404, detail="Risk assessment not found")
    return result


@router.post("/risk-assessments/{assessment_id}/credit-check", response_model=RiskAssessmentResponse)
def run_credit_check(assessment_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.run_credit_check(store, assessment_id)
    if not result:
        raise HTTPException(status_code=404, detail="Risk assessment not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.post("/risk-assessments/{assessment_id}/fraud-check", response_model=RiskAssessmentResponse)
def run_fraud_check(assessment_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.run_fraud_check(store, assessment_id)
    if not result:
        raise HTTPException(status_code=404, detail="Risk assessment not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Approval Endpoints
@router.get("/approvals", response_model=PaginatedApprovalResponse)
def list_approvals(
    application_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    approval_level: Optional[str] = Query(default=None),
    assigned_to: Optional[str] = Query(default=None),
    from_date: Optional[date] = Query(default=None),
    to_date: Optional[date] = Query(default=None),
    sort_by: Optional[str] = Query(default="created_at"),
    order: Optional[str] = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_approvals(
        store, application_id, status, approval_level, assigned_to,
        from_date, to_date, sort_by, order, page, page_size
    )


@router.get("/approvals/{approval_id}", response_model=ApprovalResponse)
def get_approval(approval_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_approval(store, approval_id)
    if not result:
        raise HTTPException(status_code=404, detail="Approval not found")
    return result


@router.post("/approvals/{approval_id}/decide", response_model=ApprovalResponse)
def submit_approval_decision(approval_id: str, body: ApprovalDecision, store: dict[str, Any] = Depends(get_store)):
    result = core.submit_approval_decision(store, approval_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Approval not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.post("/approvals/{approval_id}/escalate", response_model=ApprovalResponse)
def escalate_approval(approval_id: str, body: ApprovalEscalate, store: dict[str, Any] = Depends(get_store)):
    result = core.escalate_approval(store, approval_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Approval not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.post("/approvals/{approval_id}/assign", response_model=ApprovalResponse)
def assign_approval(approval_id: str, body: ApprovalAssign, store: dict[str, Any] = Depends(get_store)):
    result = core.assign_approval(store, approval_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Approval not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# Disbursement Endpoints
@router.get("/disbursements", response_model=PaginatedDisbursementResponse)
def list_disbursements(
    application_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    channel: Optional[str] = Query(default=None),
    from_date: Optional[date] = Query(default=None),
    to_date: Optional[date] = Query(default=None),
    min_amount: Optional[float] = Query(default=None, ge=0),
    max_amount: Optional[float] = Query(default=None, ge=0),
    sort_by: Optional[str] = Query(default="created_at"),
    order: Optional[str] = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_disbursements(
        store, application_id, status, channel, from_date, to_date,
        min_amount, max_amount, sort_by, order, page, page_size
    )


@router.post("/disbursements", response_model=DisbursementResponse, status_code=201)
def create_disbursement(body: DisbursementCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_disbursement(store, body)
    if "error" in result:
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/disbursements/{disbursement_id}", response_model=DisbursementResponse)
def get_disbursement(disbursement_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_disbursement(store, disbursement_id)
    if not result:
        raise HTTPException(status_code=404, detail="Disbursement not found")
    return result


@router.post("/disbursements/{disbursement_id}/process", response_model=DisbursementResponse)
def process_disbursement(disbursement_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.process_disbursement(store, disbursement_id)
    if not result:
        raise HTTPException(status_code=404, detail="Disbursement not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.post("/disbursements/{disbursement_id}/reverse", response_model=DisbursementResponse)
def reverse_disbursement(disbursement_id: str, body: DisbursementReverse, store: dict[str, Any] = Depends(get_store)):
    result = core.reverse_disbursement(store, disbursement_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="Disbursement not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


@router.post("/disbursements/{disbursement_id}/verify-account", response_model=AccountVerificationResponse)
def verify_beneficiary_account(disbursement_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.verify_beneficiary_account(store, disbursement_id)
    if not result:
        raise HTTPException(status_code=404, detail="Disbursement not found")
    if "error" in result:
        raise HTTPException(status_code=422, detail=result["error"])
    return result


# EMI Schedule Endpoints
@router.get("/emi-schedules", response_model=PaginatedEmiScheduleResponse)
def list_emi_schedules(
    application_id: Optional[str] = Query(default=None),
    customer_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    sort_by: Optional[str] = Query(default="created_at"),
    order: Optional[str] = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_emi_schedules(store, application_id, customer_id, status, sort_by, order, page, page_size)


@router.post("/emi-schedules", response_model=EmiScheduleResponse, status_code=201)
def create_emi_schedule(body: EmiScheduleCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_emi_schedule(store, body)
    if "error" in result:
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/emi-schedules/{schedule_id}", response_model=EmiScheduleResponse)
def get_emi_schedule(schedule_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_emi_schedule(store, schedule_id)
    if not result:
        raise HTTPException(status_code=404, detail="EMI schedule not found")
    return result


@router.get("/emi-schedules/{schedule_id}/installments", response_model=EmiInstallmentListResponse)
def list_emi_installments(
    schedule_id: str,
    status: Optional[str] = Query(default=None),
    from_date: Optional[date] = Query(default=None),
    to_date: Optional[date] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    result = core.list_emi_installments(store, schedule_id, status, from_date, to_date)
    if result is None:
        raise HTTPException(status_code=404, detail="EMI schedule not found")
    return result


@router.post("/emi-schedules/{schedule_id}/calculate", response_model=EmiCalculateResponse)
def calculate_emi(schedule_id: str, body: EmiCalculateRequest, store: dict[str, Any] = Depends(get_store)):
    return core.calculate_emi(body)


# Payment Endpoints
@router.get("/payments", response_model=PaginatedPaymentResponse)
def list_payments(
    application_id: Optional[str] = Query(default=None),
    customer_id: Optional[str] = Query(default=None),
    schedule_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    payment_type: Optional[str] = Query(default=None),
    payment_mode: Optional[str] = Query(default=None),
    from_date: Optional[date] = Query(default=None),
    to_date: Optional[date] = Query(default=None),
    sort_by: Optional[str] = Query(default="created_at"),
    order: Optional[str] = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_payments(
        store, application_id, customer_id, schedule_id, status,
        payment_type, payment_mode, from_date, to_date, sort_by, order, page, page_size
    )


@router.post("/payments", response_model=PaymentResponse, status_code=201)
def record_payment(body: PaymentCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.record_payment(store, body)
    if "error" in result:
        if "not found" in result["error"].lower():
            raise HTTPException(status_code=404, detail=result["error"])
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/payments/{payment_id}", response_model=PaymentResponse)
def get_payment(payment_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_payment(store, payment_id)
    if not result:
        raise HTTPException(status_code=404, detail="Payment not found")
    return result


@router.get("/payments/{payment_id}/receipt", response_model=PaymentReceiptResponse)
def get_payment_receipt(payment_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_payment_receipt(store, payment_id)
    if not result:
        raise HTTPException(status_code=404, detail="Payment not found")
    return result


# Loan Endpoints
@router.get("/loans", response_model=PaginatedLoanResponse)
def list_loans(
    customer_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    min_outstanding: Optional[float] = Query(default=None, ge=0),
    max_outstanding: Optional[float] = Query(default=None, ge=0),
    sort_by: Optional[str] = Query(default="created_at"),
    order: Optional[str] = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_loans(store, customer_id, status, search, min_outstanding, max_outstanding, sort_by, order, page, page_size)


@router.get("/loans/{loan_id}", response_model=LoanResponse)
def get_loan(loan_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_loan(store, loan_id)
    if not result:
        raise HTTPException(status_code=404, detail="Loan not found")
    return result


@router.get("/loans/{loan_id}/statement", response_model=LoanStatementResponse)
def get_loan_statement(
    loan_id: str,
    from_date: Optional[date] = Query(default=None),
    to_date: Optional[date] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_loan_statement(store, loan_id, from_date, to_date)
    if not result:
        raise HTTPException(status_code=404, detail="Loan not found")
    return result


@router.get("/loans/{loan_id}/foreclosure-quote", response_model=ForeclosureQuoteResponse)
def get_foreclosure_quote(
    loan_id: str,
    as_of_date: Optional[date] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    result = core.get_foreclosure_quote(store, loan_id, as_of_date)
    if not result:
        raise HTTPException(status_code=404, detail="Loan not found")
    return result


# Audit Log Endpoints
@router.get("/audit-logs", response_model=PaginatedAuditLogResponse)
def list_audit_logs(
    entity_type: Optional[str] = Query(default=None),
    entity_id: Optional[str] = Query(default=None),
    action: Optional[str] = Query(default=None),
    performed_by: Optional[str] = Query(default=None),
    from_date: Optional[datetime] = Query(default=None),
    to_date: Optional[datetime] = Query(default=None),
    sort_by: Optional[str] = Query(default="created_at"),
    order: Optional[str] = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_audit_logs(
        store, entity_type, entity_id, action, performed_by,
        from_date, to_date, sort_by, order, page, page_size
    )


@router.get("/audit-logs/{log_id}", response_model=AuditLogResponse)
def get_audit_log(log_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_audit_log(store, log_id)
    if not result:
        raise HTTPException(status_code=404, detail="Audit log not found")
    return result


# Dashboard Endpoints
@router.get("/dashboard/stats", response_model=DashboardStats)
def get_dashboard_stats(
    from_date: Optional[date] = Query(default=None),
    to_date: Optional[date] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_dashboard_stats(store, from_date, to_date)


@router.get("/dashboard/applications-trend", response_model=ApplicationsTrendResponse)
def get_applications_trend(
    period: str = Query(...),
    from_date: Optional[date] = Query(default=None),
    to_date: Optional[date] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_applications_trend(store, period, from_date, to_date)


@router.get("/dashboard/risk-distribution", response_model=RiskDistributionResponse)
def get_risk_distribution(
    from_date: Optional[date] = Query(default=None),
    to_date: Optional[date] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_risk_distribution(store, from_date, to_date)


# Notification Endpoints
@router.get("/notifications", response_model=PaginatedNotificationResponse)
def list_notifications(
    recipient_id: Optional[str] = Query(default=None),
    type: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    channel: Optional[str] = Query(default=None),
    from_date: Optional[date] = Query(default=None),
    to_date: Optional[date] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_notifications(store, recipient_id, type, status, channel, from_date, to_date, page, page_size)


@router.post("/notifications", response_model=NotificationResponse, status_code=201)
def create_notification(body: NotificationCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_notification(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/notifications/{notification_id}", response_model=NotificationResponse)
def get_notification(notification_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_notification(store, notification_id)
    if not result:
        raise HTTPException(status_code=404, detail="Notification not found")
    return result


@router.post("/notifications/{notification_id}/mark-read", response_model=NotificationResponse)
def mark_notification_read(notification_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.mark_notification_read(store, notification_id)
    if not result:
        raise HTTPException(status_code=404, detail="Notification not found")
    return result


# User Endpoints
@router.get("/users", response_model=PaginatedUserResponse)
def list_users(
    search: Optional[str] = Query(default=None),
    role: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_users(store, search, role, status, page, page_size)


@router.post("/users", response_model=UserResponse, status_code=201)
def create_user(body: UserCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_user(store, body)
    if "error" in result:
        raise HTTPException(status_code=400, detail=result["error"])
    return result


@router.get("/users/{user_id}", response_model=UserResponse)
def get_user(user_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_user(store, user_id)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return result


@router.put("/users/{user_id}", response_model=UserResponse)
def update_user(user_id: str, body: UserUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_user(store, user_id, body)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return result


@router.delete("/users/{user_id}", status_code=204)
def delete_user(user_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_user(store, user_id)
    if not result:
        raise HTTPException(status_code=404, detail="User not found")
    return None


# Report Endpoints
@router.get("/reports/disbursement-summary", response_model=DisbursementSummaryReport)
def get_disbursement_summary_report(
    from_date: date = Query(...),
    to_date: date = Query(...),
    group_by: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_disbursement_summary_report(store, from_date, to_date, group_by)


@router.get("/reports/collection-summary", response_model=CollectionSummaryReport)
def get_collection_summary_report(
    from_date: date = Query(...),
    to_date: date = Query(...),
    group_by: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_collection_summary_report(store, from_date, to_date, group_by)


@router.get("/reports/delinquency", response_model=DelinquencyReport)
def get_delinquency_report(
    as_of_date: Optional[date] = Query(default=None),
    bucket: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_delinquency_report(store, as_of_date, bucket)


@router.get("/reports/portfolio-summary", response_model=PortfolioSummaryReport)
def get_portfolio_summary_report(
    as_of_date: Optional[date] = Query(default=None),
    store: dict[str, Any] = Depends(get_store),
):
    return core.get_portfolio_summary_report(store, as_of_date)