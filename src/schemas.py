from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime, date


class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Loan Application Schemas
class LoanApplicationCreate(BaseModel):
    applicant_name: str = Field(max_length=200)
    pan_number: str = Field(max_length=10, pattern=r"^[A-Z]{5}[0-9]{4}[A-Z]{1}$")
    aadhaar_number: str = Field(max_length=12, pattern=r"^[0-9]{12}$")
    mobile_number: str = Field(max_length=10, pattern=r"^[0-9]{10}$")
    email: str = Field(max_length=255)
    date_of_birth: date
    gender: Optional[Literal["male", "female", "other"]] = None
    marital_status: Optional[Literal["single", "married", "divorced", "widowed"]] = None
    current_address: Optional[str] = Field(default=None, max_length=500)
    current_city: Optional[str] = Field(default=None, max_length=100)
    current_state: Optional[str] = Field(default=None, max_length=100)
    current_pincode: Optional[str] = Field(default=None, max_length=6, pattern=r"^[0-9]{6}$")
    permanent_address: Optional[str] = Field(default=None, max_length=500)
    permanent_city: Optional[str] = Field(default=None, max_length=100)
    permanent_state: Optional[str] = Field(default=None, max_length=100)
    permanent_pincode: Optional[str] = Field(default=None, max_length=6, pattern=r"^[0-9]{6}$")
    employment_type: Literal["salaried", "self_employed", "business", "professional", "retired", "student"]
    employer_name: Optional[str] = Field(default=None, max_length=200)
    designation: Optional[str] = Field(default=None, max_length=100)
    work_experience_years: Optional[int] = Field(default=None, ge=0, le=60)
    monthly_income: float = Field(ge=0)
    other_income: Optional[float] = Field(default=0, ge=0)
    existing_emi_amount: Optional[float] = Field(default=0, ge=0)
    requested_amount: float = Field(ge=10000, le=5000000)
    tenure_months: int = Field(ge=6, le=84)
    loan_purpose: Literal["medical", "education", "wedding", "travel", "home_improvement", "debt_consolidation", "business", "other"]
    channel: Literal["web", "mobile", "api"]
    bank_name: Optional[str] = Field(default=None, max_length=100)
    bank_account_number: Optional[str] = Field(default=None, max_length=20)
    ifsc_code: Optional[str] = Field(default=None, max_length=11, pattern=r"^[A-Z]{4}0[A-Z0-9]{6}$")
    is_draft: Optional[bool] = False


class LoanApplicationUpdate(BaseModel):
    applicant_name: Optional[str] = Field(default=None, max_length=200)
    mobile_number: Optional[str] = Field(default=None, max_length=10, pattern=r"^[0-9]{10}$")
    email: Optional[str] = Field(default=None, max_length=255)
    gender: Optional[Literal["male", "female", "other"]] = None
    marital_status: Optional[Literal["single", "married", "divorced", "widowed"]] = None
    current_address: Optional[str] = Field(default=None, max_length=500)
    current_city: Optional[str] = Field(default=None, max_length=100)
    current_state: Optional[str] = Field(default=None, max_length=100)
    current_pincode: Optional[str] = Field(default=None, max_length=6, pattern=r"^[0-9]{6}$")
    permanent_address: Optional[str] = Field(default=None, max_length=500)
    permanent_city: Optional[str] = Field(default=None, max_length=100)
    permanent_state: Optional[str] = Field(default=None, max_length=100)
    permanent_pincode: Optional[str] = Field(default=None, max_length=6, pattern=r"^[0-9]{6}$")
    employment_type: Optional[Literal["salaried", "self_employed", "business", "professional", "retired", "student"]] = None
    employer_name: Optional[str] = Field(default=None, max_length=200)
    designation: Optional[str] = Field(default=None, max_length=100)
    work_experience_years: Optional[int] = Field(default=None, ge=0, le=60)
    monthly_income: Optional[float] = Field(default=None, ge=0)
    other_income: Optional[float] = Field(default=None, ge=0)
    existing_emi_amount: Optional[float] = Field(default=None, ge=0)
    requested_amount: Optional[float] = Field(default=None, ge=10000, le=5000000)
    tenure_months: Optional[int] = Field(default=None, ge=6, le=84)
    loan_purpose: Optional[Literal["medical", "education", "wedding", "travel", "home_improvement", "debt_consolidation", "business", "other"]] = None
    bank_name: Optional[str] = Field(default=None, max_length=100)
    bank_account_number: Optional[str] = Field(default=None, max_length=20)
    ifsc_code: Optional[str] = Field(default=None, max_length=11, pattern=r"^[A-Z]{4}0[A-Z0-9]{6}$")


class LoanApplicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_number: str
    applicant_name: str
    pan_number_masked: Optional[str] = None
    aadhaar_number_masked: Optional[str] = None
    mobile_number: str
    email: str
    date_of_birth: date
    gender: Optional[Literal["male", "female", "other"]] = None
    marital_status: Optional[Literal["single", "married", "divorced", "widowed"]] = None
    current_address: Optional[str] = None
    current_city: Optional[str] = None
    current_state: Optional[str] = None
    current_pincode: Optional[str] = None
    permanent_address: Optional[str] = None
    permanent_city: Optional[str] = None
    permanent_state: Optional[str] = None
    permanent_pincode: Optional[str] = None
    employment_type: Literal["salaried", "self_employed", "business", "professional", "retired", "student"]
    employer_name: Optional[str] = None
    designation: Optional[str] = None
    work_experience_years: Optional[int] = None
    monthly_income: float
    other_income: Optional[float] = None
    existing_emi_amount: Optional[float] = None
    requested_amount: float
    approved_amount: Optional[float] = None
    tenure_months: int
    interest_rate: Optional[float] = None
    emi_amount: Optional[float] = None
    loan_purpose: Literal["medical", "education", "wedding", "travel", "home_improvement", "debt_consolidation", "business", "other"]
    channel: Literal["web", "mobile", "api"]
    status: Literal["draft", "submitted", "under_review", "approved", "rejected", "disbursed", "closed"]
    bank_name: Optional[str] = None
    bank_account_number_masked: Optional[str] = None
    ifsc_code: Optional[str] = None
    rejection_reason: Optional[str] = None
    submitted_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class ApplicationListResponse(BaseModel):
    items: List[LoanApplicationResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Document Schemas
class DocumentCreate(BaseModel):
    document_type: Literal["pan_card", "aadhaar_card", "address_proof", "income_proof", "bank_statement", "salary_slip", "employment_letter", "photo", "signature", "other"]
    file_name: str = Field(max_length=255)
    file_url: str = Field(max_length=500)
    file_size: int = Field(ge=1)
    mime_type: Optional[str] = Field(default=None, max_length=100)


class DocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_id: str
    document_type: Literal["pan_card", "aadhaar_card", "address_proof", "income_proof", "bank_statement", "salary_slip", "employment_letter", "photo", "signature", "other"]
    file_name: str
    file_url: str
    file_size: int
    mime_type: Optional[str] = None
    verification_status: Literal["pending", "verified", "rejected"]
    verification_notes: Optional[str] = None
    uploaded_at: datetime
    created_at: datetime


class DocumentListResponse(BaseModel):
    items: List[DocumentResponse]


# Risk Assessment Schemas
class RiskAssessmentCreate(BaseModel):
    application_id: str


class ManualReviewCreate(BaseModel):
    decision: Literal["approve", "reject", "escalate"]
    reviewer_notes: str = Field(max_length=1000)
    adjusted_risk_score: Optional[int] = Field(default=None, ge=0, le=1000)
    adjusted_risk_grade: Optional[Literal["A", "B", "C", "D", "E", "F"]] = None


class RiskAssessmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_id: str
    credit_score: Optional[int] = None
    credit_score_source: Optional[Literal["equifax", "manual"]] = None
    credit_report_id: Optional[str] = None
    risk_score: int
    risk_grade: Literal["A", "B", "C", "D", "E", "F"]
    debt_to_income_ratio: float
    employment_stability_score: int
    fraud_flags: Optional[List[str]] = None
    fraud_score: int
    is_duplicate: bool
    duplicate_application_ids: Optional[List[str]] = None
    income_verified: bool
    employment_verified: bool
    assessment_status: Literal["pending", "completed", "manual_review", "failed"]
    manual_review_required: bool
    manual_review_reason: Optional[str] = None
    reviewed_by: Optional[str] = None
    reviewer_notes: Optional[str] = None
    assessed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class RiskAssessmentListResponse(BaseModel):
    items: List[RiskAssessmentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Approval Schemas
class ApprovalDecision(BaseModel):
    decision: Literal["approve", "reject", "conditional_approve"]
    approved_amount: Optional[float] = Field(default=None, ge=0)
    approved_tenure_months: Optional[int] = Field(default=None, ge=6, le=84)
    interest_rate: Optional[float] = Field(default=None, ge=0, le=50)
    conditions: Optional[List[str]] = None
    rejection_reason: Optional[str] = Field(default=None, max_length=500)
    decision_notes: Optional[str] = Field(default=None, max_length=1000)


class EscalationRequest(BaseModel):
    escalation_reason: str = Field(max_length=500)
    target_level: Optional[Literal["manager", "director", "committee"]] = None


class AppealRequest(BaseModel):
    appeal_reason: str = Field(max_length=1000)
    supporting_documents: Optional[List[str]] = None


class ApprovalResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_id: str
    risk_assessment_id: str
    approval_level: Literal["auto", "manager", "director", "committee"]
    status: Literal["pending", "approved", "rejected", "escalated", "appealed"]
    assigned_to: Optional[str] = None
    assigned_to_name: Optional[str] = None
    approved_amount: Optional[float] = None
    approved_tenure_months: Optional[int] = None
    interest_rate: Optional[float] = None
    emi_amount: Optional[float] = None
    conditions: Optional[List[str]] = None
    rejection_reason: Optional[str] = None
    decision_notes: Optional[str] = None
    escalation_reason: Optional[str] = None
    appeal_reason: Optional[str] = None
    sla_deadline: datetime
    sla_breached: bool
    decided_at: Optional[datetime] = None
    decided_by: Optional[str] = None
    decided_by_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ApprovalListResponse(BaseModel):
    items: List[ApprovalResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Disbursement Schemas
class DisbursementCreate(BaseModel):
    application_id: str
    channel: Literal["neft", "rtgs", "imps"]
    beneficiary_account_number: str = Field(max_length=20)
    beneficiary_ifsc: str = Field(max_length=11, pattern=r"^[A-Z]{4}0[A-Z0-9]{6}$")
    beneficiary_name: str = Field(max_length=200)
    scheduled_date: Optional[date] = None


class ReversalRequest(BaseModel):
    reversal_reason: str = Field(max_length=500)


class DisbursementResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_id: str
    loan_id: Optional[str] = None
    disbursement_reference: str
    amount: float
    channel: Literal["neft", "rtgs", "imps"]
    beneficiary_account_number_masked: str
    beneficiary_ifsc: str
    beneficiary_name: str
    account_verified: bool
    aml_check_status: Literal["pending", "passed", "failed", "review"]
    kyc_check_status: Literal["pending", "passed", "failed", "review"]
    status: Literal["pending", "scheduled", "processing", "completed", "failed", "reversed"]
    scheduled_date: Optional[date] = None
    processed_date: Optional[datetime] = None
    bank_reference_number: Optional[str] = None
    failure_reason: Optional[str] = None
    reversal_reason: Optional[str] = None
    reversed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class DisbursementListResponse(BaseModel):
    items: List[DisbursementResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Loan Schemas
class LoanResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_id: str
    loan_number: str
    customer_name: str
    principal_amount: float
    interest_rate: float
    tenure_months: int
    emi_amount: float
    total_interest: float
    total_amount: float
    outstanding_principal: float
    outstanding_interest: float
    outstanding_penalty: float
    total_outstanding: float
    emis_paid: int
    emis_remaining: int
    next_emi_date: Optional[date] = None
    next_emi_amount: Optional[float] = None
    last_payment_date: Optional[date] = None
    last_payment_amount: Optional[float] = None
    overdue_amount: float
    overdue_days: int
    is_overdue: bool
    status: Literal["active", "closed", "defaulted", "written_off"]
    disbursement_date: date
    first_emi_date: date
    last_emi_date: date
    closure_date: Optional[date] = None
    auto_debit_enabled: bool
    auto_debit_account_masked: Optional[str] = None
    auto_debit_ifsc: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class LoanListResponse(BaseModel):
    items: List[LoanResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# EMI Schedule Schemas
class EMIScheduleItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    loan_id: str
    emi_number: int
    due_date: date
    emi_amount: float
    principal_component: float
    interest_component: float
    opening_balance: float
    closing_balance: float
    status: Literal["upcoming", "due", "paid", "partially_paid", "overdue"]
    paid_amount: float
    paid_date: Optional[date] = None
    penalty_amount: float
    waiver_amount: float


class EMIScheduleListResponse(BaseModel):
    items: List[EMIScheduleItemResponse]


# Payment Schemas
class PaymentCreate(BaseModel):
    amount: float = Field(ge=1)
    payment_mode: Literal["auto_debit", "neft", "rtgs", "imps", "upi", "cash", "cheque"]
    payment_reference: Optional[str] = Field(default=None, max_length=100)
    payment_date: Optional[date] = None
    remarks: Optional[str] = Field(default=None, max_length=500)


class PrepaymentRequest(BaseModel):
    amount: float = Field(ge=1)
    prepayment_type: Literal["partial", "full_closure"]
    payment_mode: Optional[Literal["neft", "rtgs", "imps", "upi", "cash", "cheque"]] = None
    payment_reference: Optional[str] = Field(default=None, max_length=100)
    reduce_tenure: Optional[bool] = True


class PaymentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    loan_id: str
    emi_schedule_id: Optional[str] = None
    payment_reference: str
    amount: float
    principal_component: float
    interest_component: float
    penalty_component: float
    payment_mode: Literal["auto_debit", "neft", "rtgs", "imps", "upi", "cash", "cheque"]
    payment_type: Literal["emi", "partial_prepayment", "full_closure", "penalty"]
    status: Literal["pending", "completed", "failed", "reversed"]
    payment_date: date
    processed_at: Optional[datetime] = None
    bank_reference: Optional[str] = None
    failure_reason: Optional[str] = None
    remarks: Optional[str] = None
    created_at: datetime


class PaymentListResponse(BaseModel):
    items: List[PaymentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Reminder Schemas
class ReminderCreate(BaseModel):
    loan_id: str
    emi_schedule_id: str
    reminder_type: Literal["upcoming", "due", "overdue"]
    scheduled_date: date
    channel: Optional[Literal["email", "sms", "push", "all"]] = "all"


class ReminderResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    loan_id: str
    emi_schedule_id: str
    reminder_type: Literal["upcoming", "due", "overdue"]
    channel: Literal["email", "sms", "push", "all"]
    status: Literal["pending", "sent", "failed"]
    scheduled_date: date
    sent_at: Optional[datetime] = None
    failure_reason: Optional[str] = None
    created_at: datetime


class ReminderListResponse(BaseModel):
    items: List[ReminderResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Audit Log Schemas
class AuditLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    entity_type: Literal["application", "risk_assessment", "approval", "disbursement", "loan", "payment"]
    entity_id: str
    action: Literal["create", "update", "delete", "submit", "approve", "reject", "disburse", "payment"]
    user_id: Optional[str] = None
    user_name: Optional[str] = None
    ip_address: Optional[str] = None
    user_agent: Optional[str] = None
    old_values: Optional[dict[str, Any]] = None
    new_values: Optional[dict[str, Any]] = None
    description: str
    created_at: datetime


class AuditLogListResponse(BaseModel):
    items: List[AuditLogResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# User Schemas
class UserCreate(BaseModel):
    email: str = Field(max_length=255)
    full_name: str = Field(max_length=200)
    mobile_number: Optional[str] = Field(default=None, max_length=10)
    role: Literal["admin", "manager", "director", "officer", "customer"]
    department: Optional[str] = Field(default=None, max_length=100)
    employee_id: Optional[str] = Field(default=None, max_length=20)


class UserUpdate(BaseModel):
    full_name: Optional[str] = Field(default=None, max_length=200)
    mobile_number: Optional[str] = Field(default=None, max_length=10)
    role: Optional[Literal["admin", "manager", "director", "officer", "customer"]] = None
    department: Optional[str] = Field(default=None, max_length=100)
    status: Optional[Literal["active", "inactive", "locked"]] = None


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    full_name: str
    mobile_number: Optional[str] = None
    role: Literal["admin", "manager", "director", "officer", "customer"]
    department: Optional[str] = None
    employee_id: Optional[str] = None
    status: Literal["active", "inactive", "locked"]
    last_login_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class UserListResponse(BaseModel):
    items: List[UserResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class DashboardStatsResponse(BaseModel):
    total_applications: int
    pending_applications: int
    approved_applications: int
    rejected_applications: int
    total_disbursed_amount: float
    total_outstanding_amount: float
    total_collected_amount: float
    active_loans: int
    overdue_loans: int
    npa_amount: float
    avg_processing_time_hours: float
    approval_rate_percentage: float
    collection_efficiency_percentage: float


class PipelineStatsResponse(BaseModel):
    draft: int
    submitted: int
    under_review: int
    pending_approval: int
    approved: int
    pending_disbursement: int
    disbursed: int
    rejected: int


class ChannelBreakdown(BaseModel):
    channel: str
    count: int
    amount: float


class DateBreakdown(BaseModel):
    date: date
    count: int
    amount: float


class DisbursementReportResponse(BaseModel):
    date_from: date
    date_to: date
    total_disbursements: int
    total_amount: float
    by_channel: List[ChannelBreakdown]
    by_date: List[DateBreakdown]


class CollectionReportResponse(BaseModel):
    date_from: date
    date_to: date
    total_collections: int
    total_amount: float
    principal_collected: float
    interest_collected: float
    penalty_collected: float
    on_time_payments: int
    late_payments: int
    collection_efficiency: float
    by_date: List[DateBreakdown]


class RiskGradeBreakdown(BaseModel):
    grade: str
    count: int
    percentage: float


class RiskAnalysisReportResponse(BaseModel):
    date_from: date
    date_to: date
    total_assessments: int
    avg_credit_score: float
    avg_risk_score: float
    by_risk_grade: List[RiskGradeBreakdown]
    fraud_flags_count: int
    duplicate_applications_count: int
    manual_review_count: int


# Notification Schemas
class NotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    notification_type: Literal["application", "approval", "disbursement", "payment", "system"]
    title: str
    message: str
    entity_type: Optional[str] = None
    entity_id: Optional[str] = None
    status: Literal["unread", "read"]
    read_at: Optional[datetime] = None
    created_at: datetime


class NotificationListResponse(BaseModel):
    items: List[NotificationResponse]
    total: int
    page: int
    page_size: int
    total_pages: int