from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime, date


class PaginationMeta(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    page: int
    page_size: int
    total_items: int
    total_pages: int


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Customer Schemas
class CustomerCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    full_name: str = Field(max_length=200)
    email: str = Field(max_length=255)
    mobile_number: str = Field(max_length=15)
    date_of_birth: date
    pan_number: str = Field(max_length=10)
    aadhaar_number_hash: Optional[str] = Field(default=None, max_length=64)
    gender: Optional[Literal["MALE", "FEMALE", "OTHER"]] = None


class CustomerUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    full_name: Optional[str] = Field(default=None, max_length=200)
    email: Optional[str] = Field(default=None, max_length=255)
    mobile_number: Optional[str] = Field(default=None, max_length=15)
    gender: Optional[Literal["MALE", "FEMALE", "OTHER"]] = None
    kyc_status: Optional[Literal["PENDING", "VERIFIED", "REJECTED"]] = None


class CustomerResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    customer_number: str
    full_name: str
    email: str
    mobile_number_masked: str
    date_of_birth: date
    pan_number_masked: str
    gender: Optional[Literal["MALE", "FEMALE", "OTHER"]] = None
    kyc_status: Literal["PENDING", "VERIFIED", "REJECTED"]
    created_at: datetime
    updated_at: datetime


class CustomerListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[CustomerResponse]
    pagination: PaginationMeta


# Customer Address Schemas
class CustomerAddressCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    address_type: Literal["PERMANENT", "CURRENT", "OFFICE"]
    address_line1: str = Field(max_length=500)
    address_line2: Optional[str] = Field(default=None, max_length=500)
    city: str = Field(max_length=100)
    state: str = Field(max_length=100)
    pincode: str = Field(max_length=10)
    is_primary: bool = False


class CustomerAddressResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    customer_id: str
    address_type: Literal["PERMANENT", "CURRENT", "OFFICE"]
    address_line1: str
    address_line2: Optional[str] = None
    city: str
    state: str
    pincode: str
    is_primary: bool
    created_at: datetime


# Customer Employment Schemas
class CustomerEmploymentCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    employment_type: Literal["SALARIED", "SELF_EMPLOYED", "BUSINESS", "PROFESSIONAL", "RETIRED", "UNEMPLOYED"]
    employer_name: str = Field(max_length=200)
    designation: Optional[str] = Field(default=None, max_length=100)
    employment_start_date: Optional[date] = None
    monthly_income: float = Field(ge=0)
    office_email: Optional[str] = None
    office_phone: Optional[str] = Field(default=None, max_length=15)


class CustomerEmploymentUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    employment_type: Optional[Literal["SALARIED", "SELF_EMPLOYED", "BUSINESS", "PROFESSIONAL", "RETIRED", "UNEMPLOYED"]] = None
    employer_name: Optional[str] = Field(default=None, max_length=200)
    designation: Optional[str] = Field(default=None, max_length=100)
    employment_start_date: Optional[date] = None
    monthly_income: Optional[float] = Field(default=None, ge=0)
    office_email: Optional[str] = None
    office_phone: Optional[str] = Field(default=None, max_length=15)


class CustomerEmploymentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    customer_id: str
    employment_type: Literal["SALARIED", "SELF_EMPLOYED", "BUSINESS", "PROFESSIONAL", "RETIRED", "UNEMPLOYED"]
    employer_name: str
    designation: Optional[str] = None
    employment_start_date: Optional[date] = None
    monthly_income: float
    office_email: Optional[str] = None
    office_phone: Optional[str] = None
    years_in_current_job: float
    created_at: datetime
    updated_at: datetime


# Customer Financial Details Schemas
class CustomerFinancialDetailsCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    bank_name: str = Field(max_length=200)
    account_number: str = Field(max_length=20)
    ifsc_code: str = Field(max_length=11)
    existing_loans_count: int = Field(default=0, ge=0)
    existing_emi_amount: float = Field(default=0, ge=0)
    credit_card_limit: Optional[float] = Field(default=None, ge=0)
    credit_card_outstanding: Optional[float] = Field(default=None, ge=0)


class CustomerFinancialDetailsUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    bank_name: Optional[str] = Field(default=None, max_length=200)
    account_number: Optional[str] = Field(default=None, max_length=20)
    ifsc_code: Optional[str] = Field(default=None, max_length=11)
    existing_loans_count: Optional[int] = Field(default=None, ge=0)
    existing_emi_amount: Optional[float] = Field(default=None, ge=0)
    credit_card_limit: Optional[float] = Field(default=None, ge=0)
    credit_card_outstanding: Optional[float] = Field(default=None, ge=0)


class CustomerFinancialDetailsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    customer_id: str
    bank_name: str
    account_number_masked: str
    ifsc_code: str
    existing_loans_count: int
    existing_emi_amount: float
    credit_card_limit: Optional[float] = None
    credit_card_outstanding: Optional[float] = None
    debt_to_income_ratio: float
    created_at: datetime
    updated_at: datetime


# Loan Application Schemas
class LoanApplicationCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    customer_id: str
    requested_amount: float = Field(ge=10000, le=5000000)
    tenure_months: int = Field(ge=6, le=84)
    purpose: Literal["MEDICAL", "EDUCATION", "WEDDING", "HOME_RENOVATION", "TRAVEL", "DEBT_CONSOLIDATION", "BUSINESS", "OTHER"]
    channel: Literal["WEB", "MOBILE", "API", "BRANCH"]
    is_draft: bool = False


class LoanApplicationUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    requested_amount: Optional[float] = Field(default=None, ge=10000, le=5000000)
    tenure_months: Optional[int] = Field(default=None, ge=6, le=84)
    purpose: Optional[Literal["MEDICAL", "EDUCATION", "WEDDING", "HOME_RENOVATION", "TRAVEL", "DEBT_CONSOLIDATION", "BUSINESS", "OTHER"]] = None


class LoanApplicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_number: str
    customer_id: str
    customer_name: str
    requested_amount: float
    approved_amount: Optional[float] = None
    tenure_months: int
    interest_rate: Optional[float] = None
    purpose: Literal["MEDICAL", "EDUCATION", "WEDDING", "HOME_RENOVATION", "TRAVEL", "DEBT_CONSOLIDATION", "BUSINESS", "OTHER"]
    channel: Literal["WEB", "MOBILE", "API", "BRANCH"]
    status: Literal["DRAFT", "SUBMITTED", "UNDER_REVIEW", "PENDING_DOCUMENTS", "APPROVED", "REJECTED", "CANCELLED"]
    created_at: datetime
    updated_at: datetime


class LoanApplicationDocumentCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    document_type: Literal["PAN_CARD", "AADHAAR_CARD", "SALARY_SLIP", "BANK_STATEMENT", "ITR", "ADDRESS_PROOF", "PHOTO", "OTHER"]
    file_name: str = Field(max_length=255)
    file_size: int = Field(ge=1, le=10485760)
    content_type: str = Field(max_length=100)


class LoanApplicationDocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_id: str
    document_type: Literal["PAN_CARD", "AADHAAR_CARD", "SALARY_SLIP", "BANK_STATEMENT", "ITR", "ADDRESS_PROOF", "PHOTO", "OTHER"]
    file_name: str
    file_size: int
    content_type: str
    s3_key: str
    verification_status: Literal["PENDING", "VERIFIED", "REJECTED"]
    upload_url: Optional[str] = None
    created_at: datetime


class RiskAssessmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_id: str
    risk_score: int
    risk_grade: Literal["A", "B", "C", "D", "E", "F"]
    credit_score_component: float
    income_stability_component: float
    debt_burden_component: float
    behavioral_component: float
    fraud_risk_component: float
    fraud_flag: bool
    duplicate_application_flag: bool
    assessment_status: Literal["PENDING", "IN_PROGRESS", "COMPLETED", "FAILED"]
    recommendation: Optional[Literal["APPROVE", "REJECT", "MANUAL_REVIEW"]] = None
    created_at: datetime


class ApprovalWorkflowResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_id: str
    application_number: str
    requested_amount: float
    status: Literal["PENDING", "IN_PROGRESS", "APPROVED", "REJECTED", "ESCALATED", "CANCELLED"]
    current_level: Literal["AUTO", "JUNIOR_OFFICER", "SENIOR_OFFICER", "BRANCH_MANAGER", "REGIONAL_HEAD"]
    required_level: Literal["AUTO", "JUNIOR_OFFICER", "SENIOR_OFFICER", "BRANCH_MANAGER", "REGIONAL_HEAD"]
    approved_amount: Optional[float] = None
    approved_interest_rate: Optional[float] = None
    created_at: datetime
    updated_at: datetime


class LoanApplicationDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_number: str
    customer: CustomerResponse
    requested_amount: float
    approved_amount: Optional[float] = None
    tenure_months: int
    interest_rate: Optional[float] = None
    calculated_emi: Optional[float] = None
    purpose: str
    channel: str
    status: str
    rejection_reason: Optional[str] = None
    documents: List[LoanApplicationDocumentResponse]
    risk_assessment: Optional[RiskAssessmentResponse] = None
    approval_workflow: Optional[ApprovalWorkflowResponse] = None
    created_at: datetime
    updated_at: datetime


class LoanApplicationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[LoanApplicationResponse]
    pagination: PaginationMeta


# Risk Assessment Schemas
class RiskAssessmentCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    application_id: str


class CreditScoreResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    customer_id: str
    bureau: Literal["EQUIFAX", "EXPERIAN", "CIBIL", "CRIF"]
    score: int
    score_band: Literal["EXCELLENT", "GOOD", "FAIR", "POOR", "VERY_POOR"]
    active_accounts: int
    total_outstanding: float
    overdue_accounts: int
    enquiries_last_6_months: int
    fetched_at: datetime
    expires_at: datetime
    created_at: datetime


class RiskAssessmentDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_id: str
    application_number: str
    customer_name: str
    risk_score: int
    risk_grade: str
    credit_score_component: float
    income_stability_component: float
    debt_burden_component: float
    behavioral_component: float
    fraud_risk_component: float
    fraud_flag: bool
    fraud_indicators: List[str]
    duplicate_application_flag: bool
    assessment_status: str
    recommendation: Optional[str] = None
    credit_score: Optional[CreditScoreResponse] = None
    created_at: datetime


class RiskAssessmentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[RiskAssessmentResponse]
    pagination: PaginationMeta


# Credit Score Schemas
class CreditScoreFetchRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    customer_id: str
    bureau: Literal["EQUIFAX", "EXPERIAN", "CIBIL", "CRIF"]


class CreditScoreListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[CreditScoreResponse]
    pagination: PaginationMeta


# Approval Rule Schemas
class ApprovalRuleCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    rule_name: str = Field(max_length=200)
    description: Optional[str] = Field(default=None, max_length=500)
    approval_level: Literal["AUTO", "JUNIOR_OFFICER", "SENIOR_OFFICER", "BRANCH_MANAGER", "REGIONAL_HEAD"]
    min_amount: float = Field(ge=0)
    max_amount: float = Field(ge=0)
    min_credit_score: Optional[int] = Field(default=None, ge=300, le=900)
    max_risk_grade: Optional[Literal["A", "B", "C", "D", "E", "F"]] = None
    is_active: bool = True
    priority: int = Field(default=100, ge=1)


class ApprovalRuleUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    rule_name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=500)
    min_amount: Optional[float] = Field(default=None, ge=0)
    max_amount: Optional[float] = Field(default=None, ge=0)
    min_credit_score: Optional[int] = Field(default=None, ge=300, le=900)
    max_risk_grade: Optional[Literal["A", "B", "C", "D", "E", "F"]] = None
    is_active: Optional[bool] = None
    priority: Optional[int] = Field(default=None, ge=1)


class ApprovalRuleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    rule_name: str
    description: Optional[str] = None
    approval_level: Literal["AUTO", "JUNIOR_OFFICER", "SENIOR_OFFICER", "BRANCH_MANAGER", "REGIONAL_HEAD"]
    min_amount: float
    max_amount: float
    min_credit_score: Optional[int] = None
    max_risk_grade: Optional[str] = None
    is_active: bool
    priority: int
    created_at: datetime
    updated_at: datetime


class ApprovalRuleListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ApprovalRuleResponse]
    pagination: PaginationMeta


# Approval Workflow Schemas
class ApprovalWorkflowCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    application_id: str


class ApprovalStepResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    workflow_id: str
    step_number: int
    approval_level: Literal["AUTO", "JUNIOR_OFFICER", "SENIOR_OFFICER", "BRANCH_MANAGER", "REGIONAL_HEAD"]
    status: Literal["PENDING", "APPROVED", "REJECTED", "SKIPPED"]
    approver_id: Optional[str] = None
    approver_name: Optional[str] = None
    comments: Optional[str] = None
    decided_at: Optional[datetime] = None
    created_at: datetime


class ApprovalWorkflowDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_id: str
    application_number: str
    customer_name: str
    requested_amount: float
    status: str
    current_level: str
    required_level: str
    approved_amount: Optional[float] = None
    approved_interest_rate: Optional[float] = None
    steps: List[ApprovalStepResponse]
    risk_assessment: Optional[RiskAssessmentResponse] = None
    created_at: datetime
    updated_at: datetime


class ApprovalWorkflowListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ApprovalWorkflowResponse]
    pagination: PaginationMeta


class ApprovalDecisionRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    approver_id: str
    approved_amount: Optional[float] = Field(default=None, ge=0)
    approved_interest_rate: Optional[float] = Field(default=None, ge=0, le=50)
    comments: Optional[str] = Field(default=None, max_length=1000)


class RejectionRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    approver_id: str
    rejection_reason: Literal["LOW_CREDIT_SCORE", "HIGH_DEBT_BURDEN", "INSUFFICIENT_INCOME", "EMPLOYMENT_INSTABILITY", "FRAUD_DETECTED", "INCOMPLETE_DOCUMENTS", "POLICY_VIOLATION", "OTHER"]
    comments: Optional[str] = Field(default=None, max_length=1000)


class EscalationRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    escalated_by: str
    escalation_reason: str = Field(max_length=1000)


# Beneficiary Schemas
class BeneficiaryCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    customer_id: str
    account_holder_name: str = Field(max_length=200)
    account_number: str = Field(max_length=20)
    ifsc_code: str = Field(max_length=11)
    bank_name: str = Field(max_length=200)
    branch_name: Optional[str] = Field(default=None, max_length=200)
    account_type: Literal["SAVINGS", "CURRENT"] = "SAVINGS"


class BeneficiaryUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    account_holder_name: Optional[str] = Field(default=None, max_length=200)
    branch_name: Optional[str] = Field(default=None, max_length=200)


class BeneficiaryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    customer_id: str
    account_holder_name: str
    account_number_masked: str
    ifsc_code: str
    bank_name: str
    branch_name: Optional[str] = None
    account_type: Literal["SAVINGS", "CURRENT"]
    is_verified: bool
    verification_status: Literal["PENDING", "VERIFIED", "FAILED"]
    verified_at: Optional[datetime] = None
    created_at: datetime


class BeneficiaryListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[BeneficiaryResponse]
    pagination: PaginationMeta


# Disbursement Schemas
class DisbursementCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    application_id: str
    beneficiary_id: str
    amount: float = Field(ge=1)
    preferred_channel: Optional[Literal["NEFT", "RTGS", "IMPS"]] = None


class DisbursementResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    transaction_reference: str
    application_id: str
    application_number: str
    beneficiary_id: str
    amount: float
    channel: Literal["NEFT", "RTGS", "IMPS"]
    status: Literal["PENDING", "PROCESSING", "COMPLETED", "FAILED", "REVERSED"]
    bank_reference_number: Optional[str] = None
    failure_reason: Optional[str] = None
    retry_count: int
    initiated_at: datetime
    completed_at: Optional[datetime] = None
    created_at: datetime


class DisbursementDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    transaction_reference: str
    application_id: str
    application_number: str
    customer_name: str
    beneficiary: BeneficiaryResponse
    amount: float
    channel: str
    status: str
    bank_reference_number: Optional[str] = None
    failure_reason: Optional[str] = None
    retry_count: int
    aml_check_status: Literal["PENDING", "PASSED", "FAILED"]
    kyc_check_status: Literal["PENDING", "PASSED", "FAILED"]
    initiated_at: datetime
    completed_at: Optional[datetime] = None
    created_at: datetime


class DisbursementListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[DisbursementResponse]
    pagination: PaginationMeta


# EMI Schedule Schemas
class EMIScheduleGenerateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    loan_id: str
    principal_amount: float = Field(ge=1)
    interest_rate: float = Field(ge=0, le=50)
    tenure_months: int = Field(ge=1, le=84)
    start_date: date


class EMIScheduleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    loan_id: str
    installment_number: int
    due_date: date
    emi_amount: float
    principal_component: float
    interest_component: float
    outstanding_principal: float
    status: Literal["SCHEDULED", "PENDING", "PROCESSING", "PAID", "FAILED", "OVERDUE", "WAIVED"]
    paid_amount: Optional[float] = None
    paid_date: Optional[date] = None
    penalty_amount: float
    days_overdue: int
    created_at: datetime


class EMIScheduleListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[EMIScheduleResponse]
    pagination: PaginationMeta


# EMI Payment Schemas
class EMIPaymentCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    schedule_id: str
    amount: float = Field(ge=1)
    payment_mode: Literal["NACH", "UPI", "NETBANKING", "CASH", "CHEQUE"]
    payment_reference: Optional[str] = Field(default=None, max_length=100)


class EMIPaymentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    schedule_id: str
    loan_id: str
    amount: float
    payment_mode: Literal["NACH", "UPI", "NETBANKING", "CASH", "CHEQUE"]
    payment_reference: Optional[str] = None
    status: Literal["INITIATED", "PROCESSING", "SUCCESS", "FAILED", "REVERSED"]
    failure_reason: Optional[str] = None
    payment_date: datetime
    created_at: datetime


class EMIPaymentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[EMIPaymentResponse]
    pagination: PaginationMeta


# Loan Schemas
class LoanResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    loan_number: str
    application_id: str
    customer_id: str
    customer_name: str
    principal_amount: float
    interest_rate: float
    tenure_months: int
    emi_amount: float
    outstanding_balance: float
    status: Literal["ACTIVE", "CLOSED", "DEFAULTED", "WRITTEN_OFF"]
    disbursement_date: date
    next_emi_date: Optional[date] = None
    emis_paid: int
    emis_remaining: int
    created_at: datetime


class LoanDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    loan_number: str
    application_id: str
    customer: CustomerResponse
    principal_amount: float
    interest_rate: float
    tenure_months: int
    emi_amount: float
    total_interest_payable: float
    total_amount_payable: float
    outstanding_balance: float
    principal_paid: float
    interest_paid: float
    status: str
    disbursement_date: date
    maturity_date: date
    next_emi_date: Optional[date] = None
    emis_paid: int
    emis_remaining: int
    overdue_amount: float
    dpd: int
    emi_schedule: List[EMIScheduleResponse]
    created_at: datetime


class LoanListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[LoanResponse]
    pagination: PaginationMeta


class PrepaymentRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    amount: float = Field(ge=1)
    payment_mode: Literal["NACH", "UPI", "NETBANKING", "CASH", "CHEQUE"]
    payment_reference: Optional[str] = Field(default=None, max_length=100)
    prepayment_type: Literal["PARTIAL", "FULL"] = "PARTIAL"


class PrepaymentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    loan_id: str
    amount: float
    prepayment_type: str
    principal_reduced: float
    new_outstanding_balance: float
    new_emi_amount: Optional[float] = None
    new_tenure_months: Optional[int] = None
    foreclosure_charges: float
    status: Literal["PROCESSING", "COMPLETED", "FAILED"]
    created_at: datetime


class LoanStatusHistoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    loan_id: str
    from_status: Optional[str] = None
    to_status: str
    reason: Optional[str] = None
    changed_by: Optional[str] = None
    created_at: datetime


# Notification Schemas
class NotificationCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    customer_id: str
    type: Literal["EMAIL", "SMS", "PUSH", "IN_APP"]
    template_code: str = Field(max_length=50)
    subject: Optional[str] = Field(default=None, max_length=500)
    variables: Optional[dict[str, str]] = None


class NotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    customer_id: str
    type: Literal["EMAIL", "SMS", "PUSH", "IN_APP"]
    template_code: str
    subject: Optional[str] = None
    content: str
    status: Literal["PENDING", "SENT", "DELIVERED", "FAILED", "READ"]
    is_read: bool
    read_at: Optional[datetime] = None
    sent_at: Optional[datetime] = None
    created_at: datetime


class NotificationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[NotificationResponse]
    pagination: PaginationMeta


# Dashboard Schemas
class DashboardSummaryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_applications: int
    pending_applications: int
    approved_applications: int
    rejected_applications: int
    total_disbursed_amount: float
    total_outstanding_amount: float
    total_active_loans: int
    total_customers: int
    average_loan_amount: float
    approval_rate: float
    npa_percentage: float
    collection_efficiency: float
    pending_disbursements: int
    overdue_emis: int


class ApplicationTrendDataPoint(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    date: date
    total_applications: int
    approved: int
    rejected: int
    pending: int


class ApplicationTrendsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    period: str
    data_points: List[ApplicationTrendDataPoint]


class DisbursementByChannel(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    channel: str
    amount: float
    count: int


class DisbursementDataPoint(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    date: date
    amount: float
    count: int


class DisbursementStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    period: str
    total_disbursed: float
    total_transactions: int
    average_disbursement: float
    by_channel: List[DisbursementByChannel]
    data_points: List[DisbursementDataPoint]


class DPDBucket(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    bucket: str
    count: int
    amount: float


class CollectionPerformanceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    period: str
    total_due: float
    total_collected: float
    collection_rate: float
    overdue_amount: float
    dpd_buckets: List[DPDBucket]


class PortfolioByStatus(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: str
    count: int
    amount: float


class PortfolioByTenure(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    tenure_range: str
    count: int
    amount: float


class LoanPortfolioReportResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    as_of_date: date
    total_portfolio_value: float
    total_active_loans: int
    average_loan_size: float
    weighted_average_rate: float
    by_status: List[PortfolioByStatus]
    by_tenure: List[PortfolioByTenure]


class DelinquencyBucket(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    bucket: str
    loans_count: int
    principal_outstanding: float
    overdue_amount: float


class DelinquencyReportResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    as_of_date: date
    total_delinquent_loans: int
    total_delinquent_amount: float
    delinquency_rate: float
    npa_loans: int
    npa_amount: float
    npa_rate: float
    dpd_buckets: List[DelinquencyBucket]


class DisbursementReportByChannel(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    channel: str
    count: int
    amount: float
    avg_processing_time_seconds: int


class DisbursementReportResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    from_date: date
    to_date: date
    total_disbursements: int
    total_amount: float
    successful_disbursements: int
    failed_disbursements: int
    by_channel: List[DisbursementReportByChannel]


# Audit Log Schemas
class AuditLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    entity_type: Literal["LOAN_APPLICATION", "APPROVAL_WORKFLOW", "DISBURSEMENT", "EMI_PAYMENT", "CUSTOMER"]
    entity_id: str
    action: Literal["CREATE", "UPDATE", "DELETE", "STATUS_CHANGE", "APPROVAL", "REJECTION"]
    actor_id: Optional[str] = None
    actor_name: Optional[str] = None
    old_values: Optional[dict[str, Any]] = None
    new_values: Optional[dict[str, Any]] = None
    ip_address: Optional[str] = None
    user_agent: Optional[str] = None
    created_at: datetime


class AuditLogListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AuditLogResponse]
    pagination: PaginationMeta