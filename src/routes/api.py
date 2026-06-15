from fastapi import APIRouter, Depends, HTTPException, Query
from typing import Any, List, Optional
from datetime import date

from src.database import get_store
from src.schemas import (
    LoanApplicationCreate, LoanApplicationUpdate, LoanApplicationResponse, ApplicationListResponse,
    DocumentCreate, DocumentResponse, DocumentListResponse,
    RiskAssessmentCreate, RiskAssessmentResponse, RiskAssessmentListResponse, ManualReviewCreate,
    ApprovalResponse, ApprovalListResponse, ApprovalDecision, EscalationRequest, AppealRequest,
    DisbursementCreate, DisbursementResponse, DisbursementListResponse, ReversalRequest,
    LoanResponse, LoanListResponse, EMIScheduleListResponse, EMIScheduleItemResponse,
    PaymentCreate, PaymentResponse, PaymentListResponse, PrepaymentRequest,
    ReminderCreate, ReminderResponse, ReminderListResponse,
    AuditLogResponse, AuditLogListResponse,
    UserCreate, UserUpdate, UserResponse, UserListResponse,
    DashboardStatsResponse, PipelineStatsResponse,
    DisbursementReportResponse, CollectionReportResponse, RiskAnalysisReportResponse,
    NotificationResponse, NotificationListResponse
)
from src.services import core

router = APIRouter()


@router.get("/health")
def health_check():
    return {"status": "healthy"}


# ============= Applications =============
@router.get("/applications", response_model=ApplicationListResponse)
def list_applications(
    status: Optional[str] = Query(default=None),
    channel: Optional[str] = Query(default=None),
    applicant_name: Optional[str] = Query(default=None, max_length=200),
    pan_number: Optional[str] = Query(default=None, max_length=10),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_applications(
        store, status=status, channel=channel, applicant_name=applicant_name,
        pan_number=pan_number, date_from=date_from, date_to=date_to,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/applications", response_model=LoanApplicationResponse, status_code=201)
def create_application(body: LoanApplicationCreate, store: dict[str, Any] = Depends(get_store)):
    return core.create_application(store, body)


@router.get("/applications/{application_id}", response_model=LoanApplicationResponse)
def get_application(application_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_application(store, application_id)
    if not result:
        raise HTTPException(status_code=404, detail="Application not found")
    return result


@router.put("/applications/{application_id}", response_model=LoanApplicationResponse)
def update_application(application_id: str, body: LoanApplicationUpdate, store: dict[str, Any] = Depends(get_store)):
    result = core.update_application(store, application_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Application not found")
    if result == "not_draft":
        raise HTTPException(status_code=422, detail="Only draft applications can be updated")
    return result


@router.delete("/applications/{application_id}", status_code=204)
def delete_application(application_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_application(store, application_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Application not found")
    if result == "not_draft":
        raise HTTPException(status_code=422, detail="Only draft applications can be deleted")
    return None


@router.post("/applications/{application_id}/submit", response_model=LoanApplicationResponse)
def submit_application(application_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.submit_application(store, application_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Application not found")
    if result == "not_draft":
        raise HTTPException(status_code=422, detail="Only draft applications can be submitted")
    return result


# ============= Documents =============
@router.get("/applications/{application_id}/documents", response_model=DocumentListResponse)
def list_application_documents(application_id: str, store: dict[str, Any] = Depends(get_store)):
    app = core.get_application(store, application_id)
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")
    return core.get_application_documents(store, application_id)


@router.post("/applications/{application_id}/documents", response_model=DocumentResponse, status_code=201)
def upload_document(application_id: str, body: DocumentCreate, store: dict[str, Any] = Depends(get_store)):
    app = core.get_application(store, application_id)
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")
    return core.create_document(store, application_id, body)


@router.get("/documents/{document_id}", response_model=DocumentResponse)
def get_document(document_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_document(store, document_id)
    if not result:
        raise HTTPException(status_code=404, detail="Document not found")
    return result


@router.delete("/documents/{document_id}", status_code=204)
def delete_document(document_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.delete_document(store, document_id)
    if not result:
        raise HTTPException(status_code=404, detail="Document not found")
    return None


# ============= Risk Assessments =============
@router.get("/risk-assessments", response_model=RiskAssessmentListResponse)
def list_risk_assessments(
    application_id: Optional[str] = Query(default=None),
    risk_grade: Optional[str] = Query(default=None),
    fraud_flag: Optional[bool] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_risk_assessments(
        store, application_id=application_id, risk_grade=risk_grade,
        fraud_flag=fraud_flag, date_from=date_from, date_to=date_to,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.post("/risk-assessments", response_model=RiskAssessmentResponse, status_code=201)
def create_risk_assessment(body: RiskAssessmentCreate, store: dict[str, Any] = Depends(get_store)):
    app = core.get_application(store, body.application_id)
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")
    result = core.create_risk_assessment(store, body)
    if result == "invalid_status":
        raise HTTPException(status_code=422, detail="Application must be in submitted status")
    return result


@router.get("/risk-assessments/{assessment_id}", response_model=RiskAssessmentResponse)
def get_risk_assessment(assessment_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_risk_assessment(store, assessment_id)
    if not result:
        raise HTTPException(status_code=404, detail="Risk assessment not found")
    return result


@router.post("/risk-assessments/{assessment_id}/manual-review", response_model=RiskAssessmentResponse)
def submit_manual_review(assessment_id: str, body: ManualReviewCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.submit_manual_review(store, assessment_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Risk assessment not found")
    if result == "invalid_status":
        raise HTTPException(status_code=422, detail="Assessment must be in manual_review status")
    return result


# ============= Approvals =============
@router.get("/approvals", response_model=ApprovalListResponse)
def list_approvals(
    application_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    approval_level: Optional[str] = Query(default=None),
    assigned_to: Optional[str] = Query(default=None),
    sla_breached: Optional[bool] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_approvals(
        store, application_id=application_id, status=status,
        approval_level=approval_level, assigned_to=assigned_to,
        sla_breached=sla_breached, date_from=date_from, date_to=date_to,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.get("/approvals/{approval_id}", response_model=ApprovalResponse)
def get_approval(approval_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_approval(store, approval_id)
    if not result:
        raise HTTPException(status_code=404, detail="Approval not found")
    return result


@router.post("/approvals/{approval_id}/decide", response_model=ApprovalResponse)
def make_approval_decision(approval_id: str, body: ApprovalDecision, store: dict[str, Any] = Depends(get_store)):
    result = core.make_approval_decision(store, approval_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Approval not found")
    if result == "not_pending":
        raise HTTPException(status_code=422, detail="Approval must be in pending status")
    return result


@router.post("/approvals/{approval_id}/escalate", response_model=ApprovalResponse)
def escalate_approval(approval_id: str, body: EscalationRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.escalate_approval(store, approval_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Approval not found")
    if result == "already_highest":
        raise HTTPException(status_code=422, detail="Already at highest approval level")
    return result


@router.post("/approvals/{approval_id}/appeal", response_model=ApprovalResponse)
def submit_appeal(approval_id: str, body: AppealRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.submit_appeal(store, approval_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Approval not found")
    if result == "not_rejected":
        raise HTTPException(status_code=422, detail="Only rejected approvals can be appealed")
    return result


# ============= Disbursements =============
@router.get("/disbursements", response_model=DisbursementListResponse)
def list_disbursements(
    application_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    channel: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_disbursements(
        store, application_id=application_id, status=status, channel=channel,
        date_from=date_from, date_to=date_to, sort_by=sort_by, order=order,
        page=page, page_size=page_size
    )


@router.post("/disbursements", response_model=DisbursementResponse, status_code=201)
def create_disbursement(body: DisbursementCreate, store: dict[str, Any] = Depends(get_store)):
    app = core.get_application(store, body.application_id)
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")
    result = core.create_disbursement(store, body)
    if result == "not_approved":
        raise HTTPException(status_code=422, detail="Application must be in approved status")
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
    if result is None:
        raise HTTPException(status_code=404, detail="Disbursement not found")
    if result == "invalid_status":
        raise HTTPException(status_code=422, detail="Disbursement must be in pending or scheduled status with passed checks")
    return result


@router.post("/disbursements/{disbursement_id}/reverse", response_model=DisbursementResponse)
def reverse_disbursement(disbursement_id: str, body: ReversalRequest, store: dict[str, Any] = Depends(get_store)):
    result = core.reverse_disbursement(store, disbursement_id, body)
    if result is None:
        raise HTTPException(status_code=404, detail="Disbursement not found")
    if result == "cannot_reverse":
        raise HTTPException(status_code=422, detail="Disbursement cannot be reversed")
    return result


# ============= Loans =============
@router.get("/loans", response_model=LoanListResponse)
def list_loans(
    application_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    customer_name: Optional[str] = Query(default=None, max_length=200),
    loan_number: Optional[str] = Query(default=None, max_length=20),
    overdue: Optional[bool] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_loans(
        store, application_id=application_id, status=status,
        customer_name=customer_name, loan_number=loan_number, overdue=overdue,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


@router.get("/loans/{loan_id}", response_model=LoanResponse)
def get_loan(loan_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_loan(store, loan_id)
    if not result:
        raise HTTPException(status_code=404, detail="Loan not found")
    return result


@router.get("/loans/{loan_id}/emi-schedule", response_model=EMIScheduleListResponse)
def get_emi_schedule(loan_id: str, store: dict[str, Any] = Depends(get_store)):
    loan = core.get_loan(store, loan_id)
    if not loan:
        raise HTTPException(status_code=404, detail="Loan not found")
    return core.get_emi_schedule(store, loan_id)


@router.get("/loans/{loan_id}/payments", response_model=PaymentListResponse)
def list_loan_payments(
    loan_id: str,
    status: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    loan = core.get_loan(store, loan_id)
    if not loan:
        raise HTTPException(status_code=404, detail="Loan not found")
    return core.get_loan_payments(store, loan_id, status=status, page=page, page_size=page_size)


@router.post("/loans/{loan_id}/payments", response_model=PaymentResponse, status_code=201)
def record_payment(loan_id: str, body: PaymentCreate, store: dict[str, Any] = Depends(get_store)):
    loan = core.get_loan(store, loan_id)
    if not loan:
        raise HTTPException(status_code=404, detail="Loan not found")
    return core.record_payment(store, loan_id, body)


@router.post("/loans/{loan_id}/prepay", response_model=LoanResponse)
def prepay_loan(loan_id: str, body: PrepaymentRequest, store: dict[str, Any] = Depends(get_store)):
    loan = core.get_loan(store, loan_id)
    if not loan:
        raise HTTPException(status_code=404, detail="Loan not found")
    result = core.prepay_loan(store, loan_id, body)
    if result == "invalid_amount":
        raise HTTPException(status_code=422, detail="Invalid prepayment amount")
    return result


@router.get("/payments/{payment_id}", response_model=PaymentResponse)
def get_payment(payment_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.get_payment(store, payment_id)
    if not result:
        raise HTTPException(status_code=404, detail="Payment not found")
    return result


# ============= Reminders =============
@router.get("/reminders", response_model=ReminderListResponse)
def list_reminders(
    loan_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    reminder_type: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_reminders(
        store, loan_id=loan_id, status=status, reminder_type=reminder_type,
        page=page, page_size=page_size
    )


@router.post("/reminders", response_model=ReminderResponse, status_code=201)
def create_reminder(body: ReminderCreate, store: dict[str, Any] = Depends(get_store)):
    loan = core.get_loan(store, body.loan_id)
    if not loan:
        raise HTTPException(status_code=404, detail="Loan not found")
    emi = core.get_emi_schedule_item(store, body.emi_schedule_id)
    if not emi:
        raise HTTPException(status_code=404, detail="EMI schedule item not found")
    return core.create_reminder(store, body)


@router.post("/reminders/{reminder_id}/send", response_model=ReminderResponse)
def send_reminder(reminder_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.send_reminder(store, reminder_id)
    if result is None:
        raise HTTPException(status_code=404, detail="Reminder not found")
    if result == "already_sent":
        raise HTTPException(status_code=422, detail="Reminder already sent")
    return result


# ============= Audit Logs =============
@router.get("/audit-logs", response_model=AuditLogListResponse)
def list_audit_logs(
    entity_type: Optional[str] = Query(default=None),
    entity_id: Optional[str] = Query(default=None),
    action: Optional[str] = Query(default=None),
    user_id: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    sort_by: str = Query(default="created_at"),
    order: str = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_audit_logs(
        store, entity_type=entity_type, entity_id=entity_id, action=action,
        user_id=user_id, date_from=date_from, date_to=date_to,
        sort_by=sort_by, order=order, page=page, page_size=page_size
    )


# ============= Users =============
@router.get("/users", response_model=UserListResponse)
def list_users(
    role: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=200),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_users(
        store, role=role, status=status, search=search,
        page=page, page_size=page_size
    )


@router.post("/users", response_model=UserResponse, status_code=201)
def create_user(body: UserCreate, store: dict[str, Any] = Depends(get_store)):
    result = core.create_user(store, body)
    if result == "email_exists":
        raise HTTPException(status_code=400, detail="Email already exists")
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


# ============= Dashboard & Reports =============
@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_dashboard_stats(store)


@router.get("/dashboard/pipeline", response_model=PipelineStatsResponse)
def get_pipeline_stats(store: dict[str, Any] = Depends(get_store)):
    return core.get_pipeline_stats(store)


@router.get("/reports/disbursement-summary", response_model=DisbursementReportResponse)
def get_disbursement_report(
    date_from: date = Query(...),
    date_to: date = Query(...),
    channel: Optional[str] = Query(default=None),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_disbursement_report(store, date_from, date_to, channel)


@router.get("/reports/collection-summary", response_model=CollectionReportResponse)
def get_collection_report(
    date_from: date = Query(...),
    date_to: date = Query(...),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_collection_report(store, date_from, date_to)


@router.get("/reports/risk-analysis", response_model=RiskAnalysisReportResponse)
def get_risk_analysis_report(
    date_from: date = Query(...),
    date_to: date = Query(...),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_risk_analysis_report(store, date_from, date_to)


# ============= Notifications =============
@router.get("/notifications", response_model=NotificationListResponse)
def list_notifications(
    user_id: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    notification_type: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    store: dict[str, Any] = Depends(get_store)
):
    return core.get_notifications(
        store, user_id=user_id, status=status, notification_type=notification_type,
        page=page, page_size=page_size
    )


@router.post("/notifications/{notification_id}/read", response_model=NotificationResponse)
def mark_notification_read(notification_id: str, store: dict[str, Any] = Depends(get_store)):
    result = core.mark_notification_read(store, notification_id)
    if not result:
        raise HTTPException(status_code=404, detail="Notification not found")
    return result