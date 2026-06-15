from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime, date


class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Customer Schemas
class CustomerCreate(BaseModel):
    full_name: str = Field(max_length=200)
    email: str = Field(max_length=255)
    mobile_number: str = Field(max_length=15)
    date_of_birth: date
    gender: Optional[Literal["male", "female", "other"]] = None
    address_line1: Optional[str] = Field(default=None, max_length=500)
    address_line2: Optional[str] = Field(default=None, max_length=500)
    city: Optional[str] = Field(default=None, max_length=100)
    state: Optional[str] = Field(default=None, max_length=100)
    pincode: Optional[str] = Field(default=None, max_length=10)
    employment_type: Optional[Literal["salaried", "self_employed", "business", "professional", "retired", "student", "homemaker"]] = None
    employer_name: Optional[str] = Field(default=None, max_length=200)
    monthly_income: Optional[float] = Field(default=None, ge=0)


class CustomerUpdate(BaseModel):
    full_name: Optional[str] = Field(default=None, max_length=200)
    email: Optional[str] = Field(default=None, max_length=255)
    mobile_number: Optional[str] = Field(default=None, max_length=15)
    address_line1: Optional[str] = Field(default=None, max_length=500)
    address_line2: Optional[str] = Field(default=None, max_length=500)
    city: Optional[str] = Field(default=None, max_length=100)
    state: Optional[str] = Field(default=None, max_length=100)
    pincode: Optional[str] = Field(default=None, max_length=10)
    employment_type: Optional[Literal["salaried", "self_employed", "business", "professional", "retired", "student", "homemaker"]] = None
    employer_name: Optional[str] = Field(default=None, max_length=200)
    monthly_income: Optional[float] = Field(default=None, ge=0)
    status: Optional[Literal["active", "inactive", "blocked"]] = None


class CustomerResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    customer_number: str
    full_name: str
    email: str
    mobile_number_masked: str
    date_of_birth: date
    gender: Optional[Literal["male", "female", "other"]] = None
    address_line1: Optional[str] = None
    address_line2: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    pincode: Optional[str] = None
    employment_type: Optional[str] = None
    employer_name: Optional[str] = None
    monthly_income: Optional[float] = None
    status: Literal["active", "inactive", "blocked"]
    kyc_status: Literal["pending", "verified", "rejected"]
    created_at: datetime
    updated_at: datetime


# KYC Schemas
class KycCreate(BaseModel):
    pan_number: str = Field(max_length=10)
    aadhaar_number: str = Field(max_length=12)
    pan_name: Optional[str] = Field(default=None, max_length=200)
    aadhaar_name: Optional[str] = Field(default=None, max_length=200)
    address_as_per_aadhaar: Optional[str] = Field(default=None, max_length=1000)


class KycUpdate(BaseModel):
    pan_name: Optional[str] = Field(default=None, max_length=200)
    aadhaar_name: Optional[str] = Field(default=None, max_length=200)
    address_as_per_aadhaar: Optional[str] = Field(default=None, max_length=1000)


class KycVerify(BaseModel):
    verification_status: Literal["verified", "rejected"]
    rejection_reason: Optional[str] = Field(default=None, max_length=500)


class KycResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    customer_id: str
    pan_number_masked: str
    aadhaar_number_masked: str
    pan_name: Optional[str] = None
    aadhaar_name: Optional[str] = None
    pan_verified: bool
    aadhaar_verified: bool
    verification_status: Literal["pending", "verified", "rejected"]
    rejection_reason: Optional[str] = None
    verified_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


# Loan Application Schemas
class LoanApplicationCreate(BaseModel):
    customer_id: str
    requested_amount: float = Field(ge=10000, le=5000000)
    tenure_months: int = Field(ge=3, le=84)
    purpose: Literal["medical", "education", "wedding", "travel", "home_renovation", "debt_consolidation", "business", "other"]
    purpose_details: Optional[str] = Field(default=None, max_length=1000)
    channel: Literal["web", "mobile", "api"]
    is_draft: Optional[bool] = False


class LoanApplicationUpdate(BaseModel):
    requested_amount: Optional[float] = Field(default=None, ge=10000, le=5000000)
    tenure_months: Optional[int] = Field(default=None, ge=3, le=84)
    purpose: Optional[Literal["medical", "education", "wedding", "travel", "home_renovation", "debt_consolidation", "business", "other"]] = None
    purpose_details: Optional[str] = Field(default=None, max_length=1000)


class LoanApplicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_number: str
    customer_id: str
    customer_name: Optional[str] = None
    requested_amount: float
    approved_amount: Optional[float] = None
    tenure_months: int
    interest_rate: Optional[float] = None
    purpose: str
    purpose_details: Optional[str] = None
    channel: str
    status: Literal["draft", "submitted", "under_review", "approved", "rejected", "disbursed", "closed"]
    rejection_reason: Optional[str] = None
    submitted_at: Optional[datetime] = None
    approved_at: Optional[datetime] = None
    documents_count: Optional[int] = None
    created_at: datetime
    updated_at: datetime


# Document Schemas
class DocumentCreate(BaseModel):
    document_type: Literal["pan_card", "aadhaar_card", "salary_slip", "bank_statement", "address_proof", "photo", "signature", "other"]
    file_name: str = Field(max_length=255)
    file_url: str = Field(max_length=1000)
    file_size: int = Field(ge=1, le=10485760)
    mime_type: Optional[Literal["application/pdf", "image/jpeg", "image/png"]] = None


class DocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_id: str
    document_type: str
    file_name: str
    file_url: str
    file_size: int
    mime_type: Optional[str] = None
    verification_status: Literal["pending", "verified", "rejected"]
    rejection_reason: Optional[str] = None
    uploaded_at: datetime


# Risk Assessment Schemas
class RiskAssessmentCreate(BaseModel):
    application_id: str


class RiskAssessmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_id: str
    application_number: Optional[str] = None
    credit_score: Optional[int] = None
    credit_score_source: Optional[str] = None
    risk_score: Optional[int] = None
    risk_grade: Optional[Literal["A", "B", "C", "D", "E", "F"]] = None
    debt_to_income_ratio: Optional[float] = None
    existing_obligations: Optional[float] = None
    fraud_flag: bool
    fraud_indicators: Optional[List[str]] = None
    duplicate_application_flag: bool
    income_verified: bool
    employment_verified: bool
    recommendation: Optional[Literal["approve", "review", "reject"]] = None
    recommended_amount: Optional[float] = None
    recommended_rate: Optional[float] = None
    risk_factors: Optional[List[str]] = None
    assessment_notes: Optional[str] = None
    assessed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


# Approval Schemas
class ApprovalDecision(BaseModel):
    decision: Literal["approved", "rejected", "conditional"]
    approved_amount: Optional[float] = Field(default=None, ge=0)
    approved_rate: Optional[float] = Field(default=None, ge=0, le=50)
    approved_tenure: Optional[int] = Field(default=None, ge=1, le=84)
    conditions: Optional[List[str]] = None
    rejection_reason: Optional[str] = Field(default=None, max_length=1000)
    decision_notes: Optional[str] = Field(default=None, max_length=2000)


class ApprovalEscalate(BaseModel):
    escalation_reason: str = Field(max_length=500)
    target_level: Optional[Literal["manager", "director", "committee"]] = None


class ApprovalAssign(BaseModel):
    assigned_to: str


class ApprovalResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_id: str
    application_number: Optional[str] = None
    customer_name: Optional[str] = None
    requested_amount: Optional[float] = None
    approval_level: Literal["auto", "manager", "director", "committee"]
    status: Literal["pending", "approved", "rejected", "escalated", "conditional"]
    assigned_to: Optional[str] = None
    assigned_to_name: Optional[str] = None
    approved_amount: Optional[float] = None
    approved_rate: Optional[float] = None
    approved_tenure: Optional[int] = None
    conditions: Optional[List[str]] = None
    rejection_reason: Optional[str] = None
    decision_notes: Optional[str] = None
    sla_due_date: Optional[datetime] = None
    sla_breached: bool
    decided_at: Optional[datetime] = None
    decided_by: Optional[str] = None
    decided_by_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime


# Disbursement Schemas
class DisbursementCreate(BaseModel):
    application_id: str
    amount: float = Field(ge=1)
    channel: Literal["neft", "rtgs", "imps"]
    beneficiary_account_number: str = Field(max_length=20)
    beneficiary_ifsc: str = Field(max_length=11)
    beneficiary_name: str = Field(max_length=200)
    scheduled_date: Optional[date] = None


class DisbursementReverse(BaseModel):
    reversal_reason: str = Field(max_length=500)


class DisbursementResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    disbursement_number: str
    application_id: str
    application_number: Optional[str] = None
    customer_name: Optional[str] = None
    amount: float
    channel: str
    beneficiary_account_masked: str
    beneficiary_ifsc: str
    beneficiary_name: str
    status: Literal["pending", "processing", "completed", "failed", "reversed"]
    bank_reference_number: Optional[str] = None
    failure_reason: Optional[str] = None
    reversal_reason: Optional[str] = None
    scheduled_date: Optional[date] = None
    processed_at: Optional[datetime] = None
    aml_check_passed: bool
    account_verified: bool
    created_at: datetime
    updated_at: datetime


class AccountVerificationResponse(BaseModel):
    verified: bool
    account_holder_name: Optional[str] = None
    verification_status: Literal["verified", "failed", "pending"]


# EMI Schedule Schemas
class EmiScheduleCreate(BaseModel):
    application_id: str
    principal_amount: float = Field(ge=1)
    interest_rate: float = Field(ge=0, le=50)
    tenure_months: int = Field(ge=1, le=84)
    start_date: date
    emi_day: Optional[int] = Field(default=5, ge=1, le=28)


class EmiCalculateRequest(BaseModel):
    principal: float = Field(ge=0)
    interest_rate: float = Field(ge=0, le=100)
    tenure_months: int = Field(ge=1, le=360)


class EmiCalculateResponse(BaseModel):
    emi_amount: float
    total_interest: float
    total_payment: float


class EmiScheduleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_id: str
    loan_number: Optional[str] = None
    customer_name: Optional[str] = None
    principal_amount: float
    interest_rate: float
    tenure_months: int
    emi_amount: float
    total_interest: float
    total_payment: float
    start_date: date
    end_date: date
    emi_day: int
    status: Literal["active", "completed", "defaulted"]
    emis_paid: int
    emis_remaining: int
    principal_paid: float
    interest_paid: float
    principal_outstanding: float
    nach_mandate_id: Optional[str] = None
    nach_status: Optional[Literal["pending", "active", "cancelled", "failed"]] = None
    created_at: datetime
    updated_at: datetime


class EmiInstallmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    schedule_id: str
    installment_number: int
    due_date: date
    emi_amount: float
    principal_component: float
    interest_component: float
    opening_balance: float
    closing_balance: float
    amount_paid: float
    penalty_amount: float
    status: Literal["pending", "paid", "overdue", "partially_paid"]
    paid_date: Optional[date] = None
    days_overdue: int


# Payment Schemas
class PaymentCreate(BaseModel):
    application_id: str
    schedule_id: Optional[str] = None
    installment_id: Optional[str] = None
    amount: float = Field(ge=1)
    payment_type: Literal["emi", "prepayment", "foreclosure", "penalty"]
    payment_mode: Literal["nach", "upi", "neft", "rtgs", "cash", "cheque"]
    payment_reference: Optional[str] = Field(default=None, max_length=100)
    payment_date: date


class PaymentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    payment_number: str
    application_id: str
    loan_number: Optional[str] = None
    customer_name: Optional[str] = None
    schedule_id: Optional[str] = None
    installment_id: Optional[str] = None
    installment_number: Optional[int] = None
    amount: float
    principal_component: Optional[float] = None
    interest_component: Optional[float] = None
    penalty_component: Optional[float] = None
    payment_type: str
    payment_mode: str
    payment_reference: Optional[str] = None
    status: Literal["pending", "completed", "failed", "reversed"]
    failure_reason: Optional[str] = None
    payment_date: date
    processed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class PaymentReceiptResponse(BaseModel):
    receipt_number: str
    payment_id: str
    loan_number: Optional[str] = None
    customer_name: Optional[str] = None
    payment_date: date
    amount: float
    payment_mode: str
    payment_reference: Optional[str] = None
    principal_component: Optional[float] = None
    interest_component: Optional[float] = None
    penalty_component: Optional[float] = None
    outstanding_after_payment: float
    generated_at: datetime


# Loan Schemas
class LoanResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    loan_number: str
    application_id: str
    customer_id: str
    customer_name: Optional[str] = None
    disbursed_amount: float
    interest_rate: float
    tenure_months: int
    emi_amount: float
    disbursement_date: date
    first_emi_date: date
    last_emi_date: date
    status: Literal["active", "closed", "defaulted", "written_off"]
    principal_outstanding: float
    interest_outstanding: float
    penalty_outstanding: float
    total_outstanding: float
    emis_paid: int
    emis_remaining: int
    next_emi_date: Optional[date] = None
    next_emi_amount: Optional[float] = None
    dpd: int
    created_at: datetime
    updated_at: datetime


class LoanStatementTransaction(BaseModel):
    date: date
    description: str
    debit: Optional[float] = None
    credit: Optional[float] = None
    balance: float
    reference: Optional[str] = None


class LoanStatementResponse(BaseModel):
    loan_id: str
    loan_number: str
    customer_name: Optional[str] = None
    statement_from: date
    statement_to: date
    opening_balance: float
    closing_balance: float
    total_debits: float
    total_credits: float
    transactions: List[LoanStatementTransaction]
    generated_at: datetime


class ForeclosureQuoteResponse(BaseModel):
    loan_id: str
    quote_date: date
    principal_outstanding: float
    interest_due: float
    penalty_due: float
    foreclosure_charges: float
    total_amount: float
    valid_until: date


# Audit Log Schemas
class AuditLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    entity_type: str
    entity_id: str
    action: str
    performed_by: Optional[str] = None
    performed_by_name: Optional[str] = None
    old_values: Optional[dict[str, Any]] = None
    new_values: Optional[dict[str, Any]] = None
    ip_address: Optional[str] = None
    user_agent: Optional[str] = None
    created_at: datetime


# Dashboard Schemas
class DashboardStats(BaseModel):
    total_applications: int
    pending_applications: int
    approved_applications: int
    rejected_applications: int
    total_disbursed_amount: float
    total_outstanding: float
    total_collections_mtd: float
    active_loans: int
    delinquent_loans: int
    npa_amount: float
    approval_rate: float
    average_ticket_size: float
    average_processing_time_hours: float
    pending_approvals: int
    pending_disbursements: int
    overdue_emis: int


class TrendDataPoint(BaseModel):
    period: str
    applications: int
    approved: int
    rejected: int
    disbursed_amount: float


class ApplicationsTrendResponse(BaseModel):
    data: List[TrendDataPoint]


class RiskDistributionItem(BaseModel):
    grade: str
    count: int
    percentage: float


class RiskDistributionResponse(BaseModel):
    distribution: List[RiskDistributionItem]


# Notification Schemas
class NotificationCreate(BaseModel):
    recipient_id: str
    type: Literal["payment_reminder", "payment_overdue", "application_status", "approval_required", "disbursement_complete"]
    channel: Literal["email", "sms", "push", "in_app"]
    subject: str = Field(max_length=200)
    content: str = Field(max_length=2000)
    scheduled_at: Optional[datetime] = None


class NotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    recipient_id: str
    recipient_name: Optional[str] = None
    type: str
    channel: str
    subject: str
    content: str
    status: Literal["pending", "sent", "failed", "read"]
    failure_reason: Optional[str] = None
    scheduled_at: Optional[datetime] = None
    sent_at: Optional[datetime] = None
    read_at: Optional[datetime] = None
    created_at: datetime


# User Schemas
class UserCreate(BaseModel):
    email: str = Field(max_length=255)
    full_name: str = Field(max_length=200)
    role: Literal["admin", "manager", "director", "officer", "viewer"]
    department: Optional[str] = Field(default=None, max_length=100)
    mobile_number: Optional[str] = Field(default=None, max_length=15)


class UserUpdate(BaseModel):
    full_name: Optional[str] = Field(default=None, max_length=200)
    role: Optional[Literal["admin", "manager", "director", "officer", "viewer"]] = None
    department: Optional[str] = Field(default=None, max_length=100)
    mobile_number: Optional[str] = Field(default=None, max_length=15)
    status: Optional[Literal["active", "inactive", "suspended"]] = None


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    full_name: str
    role: str
    department: Optional[str] = None
    mobile_number: Optional[str] = None
    status: Literal["active", "inactive", "suspended"]
    last_login_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


# Report Schemas
class ChannelBreakdown(BaseModel):
    channel: str
    count: int
    amount: float


class PeriodBreakdown(BaseModel):
    period: str
    count: int
    amount: float


class DisbursementSummaryReport(BaseModel):
    from_date: date
    to_date: date
    total_disbursements: int
    total_amount: float
    by_channel: List[ChannelBreakdown]
    by_period: List[PeriodBreakdown]


class ModeBreakdown(BaseModel):
    mode: str
    count: int
    amount: float


class CollectionSummaryReport(BaseModel):
    from_date: date
    to_date: date
    total_collections: int
    total_amount: float
    principal_collected: float
    interest_collected: float
    penalty_collected: float
    by_mode: List[ModeBreakdown]
    by_period: List[PeriodBreakdown]


class BucketBreakdown(BaseModel):
    bucket: str
    loan_count: int
    principal_outstanding: float
    percentage_of_portfolio: float


class DelinquencyReport(BaseModel):
    as_of_date: date
    total_delinquent_loans: int
    total_delinquent_amount: float
    by_bucket: List[BucketBreakdown]


class PortfolioSummaryReport(BaseModel):
    as_of_date: date
    total_loans: int
    active_loans: int
    total_portfolio_value: float
    total_outstanding: float
    average_loan_size: float
    average_interest_rate: float
    average_tenure_months: int
    npa_percentage: float
    collection_efficiency: float


# Paginated Response Schemas
class PaginatedCustomerResponse(BaseModel):
    items: List[CustomerResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedLoanApplicationResponse(BaseModel):
    items: List[LoanApplicationResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedRiskAssessmentResponse(BaseModel):
    items: List[RiskAssessmentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedApprovalResponse(BaseModel):
    items: List[ApprovalResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedDisbursementResponse(BaseModel):
    items: List[DisbursementResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedEmiScheduleResponse(BaseModel):
    items: List[EmiScheduleResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedPaymentResponse(BaseModel):
    items: List[PaymentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedLoanResponse(BaseModel):
    items: List[LoanResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedAuditLogResponse(BaseModel):
    items: List[AuditLogResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedNotificationResponse(BaseModel):
    items: List[NotificationResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedUserResponse(BaseModel):
    items: List[UserResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class DocumentListResponse(BaseModel):
    items: List[DocumentResponse]


class EmiInstallmentListResponse(BaseModel):
    items: List[EmiInstallmentResponse]