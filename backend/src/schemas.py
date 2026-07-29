"""
Pydantic models for Loan Management Platform.
All request/response schemas are defined here.
"""
from datetime import date, datetime
from enum import Enum
from typing import Optional
from pydantic import BaseModel, Field


# =============================================================================
# Enums
# =============================================================================

class UserRole(str, Enum):
    CUSTOMER = "CUSTOMER"
    LOAN_OFFICER = "LOAN_OFFICER"
    SENIOR_LOAN_OFFICER = "SENIOR_LOAN_OFFICER"
    RISK_ANALYST = "RISK_ANALYST"
    RISK_MANAGER = "RISK_MANAGER"
    OPERATIONS_EXECUTIVE = "OPERATIONS_EXECUTIVE"
    OPERATIONS_MANAGER = "OPERATIONS_MANAGER"
    FINANCE_ANALYST = "FINANCE_ANALYST"
    FINANCE_MANAGER = "FINANCE_MANAGER"
    SYSTEM_ADMIN = "SYSTEM_ADMIN"


class UserStatus(str, Enum):
    PENDING_VERIFICATION = "PENDING_VERIFICATION"
    ACTIVE = "ACTIVE"
    SUSPENDED = "SUSPENDED"
    DEACTIVATED = "DEACTIVATED"


class KYCDocumentType(str, Enum):
    PASSPORT = "PASSPORT"
    NATIONAL_ID = "NATIONAL_ID"
    DRIVERS_LICENSE = "DRIVERS_LICENSE"
    UTILITY_BILL = "UTILITY_BILL"
    BANK_STATEMENT = "BANK_STATEMENT"
    RENTAL_AGREEMENT = "RENTAL_AGREEMENT"
    SALARY_SLIP = "SALARY_SLIP"
    IT_RETURN = "IT_RETURN"
    BUSINESS_REGISTRATION = "BUSINESS_REGISTRATION"
    FINANCIAL_STATEMENT = "FINANCIAL_STATEMENT"


class KYCDocumentStatus(str, Enum):
    PENDING = "PENDING"
    UNDER_REVIEW = "UNDER_REVIEW"
    VERIFIED = "VERIFIED"
    REJECTED = "REJECTED"
    RESUBMISSION_REQUIRED = "RESUBMISSION_REQUIRED"


class KYCStatus(str, Enum):
    NOT_STARTED = "NOT_STARTED"
    IN_PROGRESS = "IN_PROGRESS"
    VERIFIED = "VERIFIED"
    EXPIRED = "EXPIRED"
    REJECTED = "REJECTED"


class LoanType(str, Enum):
    PERSONAL = "PERSONAL"
    HOME = "HOME"
    AUTO = "AUTO"
    SME = "SME"


class ApplicationStatus(str, Enum):
    DRAFT = "DRAFT"
    SUBMITTED = "SUBMITTED"
    KYC_PENDING = "KYC_PENDING"
    KYC_VERIFIED = "KYC_VERIFIED"
    CREDIT_CHECK_PENDING = "CREDIT_CHECK_PENDING"
    CREDIT_CHECK_COMPLETED = "CREDIT_CHECK_COMPLETED"
    RISK_ASSESSMENT_PENDING = "RISK_ASSESSMENT_PENDING"
    RISK_ASSESSED = "RISK_ASSESSED"
    APPROVAL_PENDING = "APPROVAL_PENDING"
    APPROVED = "APPROVED"
    REJECTED = "REJECTED"
    REFERRED = "REFERRED"
    DOCUMENTATION_PENDING = "DOCUMENTATION_PENDING"
    DISBURSEMENT_PENDING = "DISBURSEMENT_PENDING"
    DISBURSED = "DISBURSED"
    ACTIVE = "ACTIVE"
    CLOSED = "CLOSED"


class RiskLevel(str, Enum):
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"
    VERY_HIGH = "VERY_HIGH"


class ApprovalAction(str, Enum):
    APPROVE = "APPROVE"
    REJECT = "REJECT"
    REFER = "REFER"
    RETURN = "RETURN"
    CONDITIONAL_APPROVE = "CONDITIONAL_APPROVE"


class LoanStatus(str, Enum):
    ACTIVE = "ACTIVE"
    OVERDUE = "OVERDUE"
    CLOSED = "CLOSED"
    WRITTEN_OFF = "WRITTEN_OFF"
    RESTRUCTURED = "RESTRUCTURED"


class PaymentStatus(str, Enum):
    INITIATED = "INITIATED"
    PROCESSING = "PROCESSING"
    SUCCESS = "SUCCESS"
    FAILED = "FAILED"
    REVERSED = "REVERSED"


class PaymentMethod(str, Enum):
    NACH = "NACH"
    NEFT = "NEFT"
    RTGS = "RTGS"
    IMPS = "IMPS"
    UPI = "UPI"
    CARD = "CARD"
    CASH = "CASH"
    CHEQUE = "CHEQUE"


class EmploymentType(str, Enum):
    SALARIED = "SALARIED"
    SELF_EMPLOYED = "SELF_EMPLOYED"
    BUSINESS_OWNER = "BUSINESS_OWNER"
    RETIRED = "RETIRED"
    UNEMPLOYED = "UNEMPLOYED"


# =============================================================================
# User & Authentication Models
# =============================================================================

class UserBase(BaseModel):
    email: str
    mobile: str
    full_name: str
    date_of_birth: date
    role: UserRole = UserRole.CUSTOMER


class UserCreate(UserBase):
    password: str


class User(UserBase):
    id: str
    status: UserStatus = UserStatus.PENDING_VERIFICATION
    created_at: datetime
    updated_at: datetime
    mfa_enabled: bool = False
    last_login: Optional[datetime] = None

    model_config = {"from_attributes": True}


class LoginRequest(BaseModel):
    email: str
    password: str


class LoginResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    user: User


class TokenRefresh(BaseModel):
    refresh_token: str


# =============================================================================
# Customer & KYC Models
# =============================================================================

class AddressModel(BaseModel):
    line1: str
    line2: Optional[str] = None
    city: str
    state: str
    postal_code: str
    country: str = "India"


class CustomerBase(BaseModel):
    user_id: str
    permanent_address: Optional[AddressModel] = None
    current_address: Optional[AddressModel] = None
    employment_type: Optional[EmploymentType] = None
    employer_name: Optional[str] = None
    monthly_income: Optional[float] = None
    pan_number: Optional[str] = None


class CustomerCreate(CustomerBase):
    pass


class Customer(CustomerBase):
    id: str
    kyc_status: KYCStatus = KYCStatus.NOT_STARTED
    kyc_verified_at: Optional[datetime] = None
    kyc_expiry_date: Optional[date] = None
    credit_score: Optional[int] = None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class KYCDocumentBase(BaseModel):
    customer_id: str
    document_type: KYCDocumentType
    document_number: Optional[str] = None
    file_name: str
    file_size: int
    file_url: str


class KYCDocumentCreate(KYCDocumentBase):
    pass


class KYCDocument(KYCDocumentBase):
    id: str
    status: KYCDocumentStatus = KYCDocumentStatus.PENDING
    verified_by: Optional[str] = None
    verified_at: Optional[datetime] = None
    rejection_reason: Optional[str] = None
    created_at: datetime

    model_config = {"from_attributes": True}


class KYCVerifyRequest(BaseModel):
    document_id: str
    action: str  # "VERIFY", "REJECT", "REQUEST_RESUBMISSION"
    reason: Optional[str] = None


# =============================================================================
# Loan Product Models
# =============================================================================

class LoanProduct(BaseModel):
    id: str
    loan_type: LoanType
    name: str
    min_amount: float
    max_amount: float
    min_tenure_months: int
    max_tenure_months: int
    min_interest_rate: float
    max_interest_rate: float
    processing_fee_percent: float
    requires_collateral: bool
    description: Optional[str] = None

    model_config = {"from_attributes": True}


# =============================================================================
# Loan Application Models
# =============================================================================

class PropertyDetails(BaseModel):
    property_type: str
    property_address: AddressModel
    property_value: float
    builder_name: Optional[str] = None
    construction_status: Optional[str] = None


class VehicleDetails(BaseModel):
    vehicle_type: str  # "NEW", "USED"
    make: str
    model: str
    year: int
    dealer_name: Optional[str] = None
    ex_showroom_price: float
    on_road_price: float


class BusinessDetails(BaseModel):
    business_name: str
    business_type: str
    registration_number: str
    years_in_operation: int
    annual_turnover: float
    net_profit: Optional[float] = None


class CoApplicant(BaseModel):
    full_name: str
    relationship: str
    date_of_birth: date
    pan_number: str
    monthly_income: float
    employment_type: EmploymentType


class LoanApplicationBase(BaseModel):
    customer_id: str
    loan_type: LoanType
    requested_amount: float
    tenure_months: int
    purpose: Optional[str] = None
    employment_type: Optional[EmploymentType] = None
    monthly_income: Optional[float] = None
    property_details: Optional[PropertyDetails] = None
    vehicle_details: Optional[VehicleDetails] = None
    business_details: Optional[BusinessDetails] = None
    co_applicant: Optional[CoApplicant] = None


class LoanApplicationCreate(LoanApplicationBase):
    pass


class LoanApplicationUpdate(BaseModel):
    requested_amount: Optional[float] = None
    tenure_months: Optional[int] = None
    purpose: Optional[str] = None
    employment_type: Optional[EmploymentType] = None
    monthly_income: Optional[float] = None
    property_details: Optional[PropertyDetails] = None
    vehicle_details: Optional[VehicleDetails] = None
    business_details: Optional[BusinessDetails] = None
    co_applicant: Optional[CoApplicant] = None


class LoanApplication(LoanApplicationBase):
    id: str
    application_number: str
    status: ApplicationStatus = ApplicationStatus.DRAFT
    assigned_officer_id: Optional[str] = None
    interest_rate: Optional[float] = None
    processing_fee: Optional[float] = None
    emi_amount: Optional[float] = None
    risk_score: Optional[int] = None
    risk_level: Optional[RiskLevel] = None
    credit_score: Optional[int] = None
    current_approval_level: int = 0
    required_approval_levels: int = 1
    created_at: datetime
    updated_at: datetime
    submitted_at: Optional[datetime] = None
    approved_at: Optional[datetime] = None
    rejected_at: Optional[datetime] = None
    disbursed_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


class ApplicationNote(BaseModel):
    id: str
    application_id: str
    author_id: str
    author_name: str
    content: str
    created_at: datetime

    model_config = {"from_attributes": True}


class ApplicationNoteCreate(BaseModel):
    content: str


# =============================================================================
# Credit Score Models
# =============================================================================

class CreditScoreReport(BaseModel):
    id: str
    application_id: str
    customer_id: str
    score: int
    score_band: str  # "EXCELLENT", "GOOD", "FAIR", "POOR"
    report_reference: str
    key_factors: list[str]
    outstanding_debt: float
    fetched_at: datetime

    model_config = {"from_attributes": True}


# =============================================================================
# Risk Assessment Models
# =============================================================================

class RiskAssessment(BaseModel):
    id: str
    application_id: str
    overall_score: int
    risk_level: RiskLevel
    credit_score_component: float
    dti_component: float
    employment_component: float
    ltv_component: float
    banking_component: float
    demographics_component: float
    knockout_flags: list[str]
    recommendation: str
    assessed_by: Optional[str] = None
    assessed_at: datetime
    override_reason: Optional[str] = None

    model_config = {"from_attributes": True}


class RiskOverrideRequest(BaseModel):
    new_risk_level: RiskLevel
    reason: str


class RiskRule(BaseModel):
    id: str
    rule_name: str
    rule_type: str  # "KNOCKOUT", "SCORING", "POLICY"
    condition: str
    action: str
    message: str
    is_active: bool = True
    created_at: datetime

    model_config = {"from_attributes": True}


class RiskRuleCreate(BaseModel):
    rule_name: str
    rule_type: str
    condition: str
    action: str
    message: str


# =============================================================================
# Approval Models
# =============================================================================

class ApprovalRecord(BaseModel):
    id: str
    application_id: str
    level: int
    approver_id: str
    approver_name: str
    action: ApprovalAction
    comments: Optional[str] = None
    conditions: Optional[str] = None
    created_at: datetime

    model_config = {"from_attributes": True}


class ApprovalRequest(BaseModel):
    action: ApprovalAction
    comments: Optional[str] = None
    conditions: Optional[str] = None


class PendingApproval(BaseModel):
    application: LoanApplication
    customer_name: str
    pending_since: datetime
    sla_remaining_hours: float


# =============================================================================
# Loan & EMI Models
# =============================================================================

class EMIScheduleEntry(BaseModel):
    emi_number: int
    due_date: date
    emi_amount: float
    principal_component: float
    interest_component: float
    outstanding_principal: float
    status: str = "PENDING"  # "PENDING", "PAID", "OVERDUE", "PARTIALLY_PAID"


class Loan(BaseModel):
    id: str
    loan_number: str
    application_id: str
    customer_id: str
    loan_type: LoanType
    principal_amount: float
    interest_rate: float
    tenure_months: int
    emi_amount: float
    total_interest: float
    total_payable: float
    outstanding_principal: float
    outstanding_interest: float
    dpd: int = 0  # Days Past Due
    status: LoanStatus = LoanStatus.ACTIVE
    disbursement_date: date
    first_emi_date: date
    last_emi_date: date
    next_emi_date: Optional[date] = None
    created_at: datetime

    model_config = {"from_attributes": True}


class LoanWithSchedule(Loan):
    emi_schedule: list[EMIScheduleEntry]


class PrepaymentRequest(BaseModel):
    amount: float
    payment_method: PaymentMethod


class LoanRestructureRequest(BaseModel):
    new_tenure_months: int
    new_interest_rate: Optional[float] = None
    reason: str


# =============================================================================
# Payment Models
# =============================================================================

class PaymentBase(BaseModel):
    loan_id: str
    amount: float
    payment_method: PaymentMethod


class PaymentCreate(PaymentBase):
    pass


class Payment(PaymentBase):
    id: str
    payment_reference: str
    emi_number: Optional[int] = None
    principal_component: float
    interest_component: float
    charges_component: float
    status: PaymentStatus = PaymentStatus.INITIATED
    payment_date: Optional[datetime] = None
    bank_reference: Optional[str] = None
    failure_reason: Optional[str] = None
    created_at: datetime

    model_config = {"from_attributes": True}


class ReconciliationEntry(BaseModel):
    id: str
    date: date
    bank_reference: str
    amount: float
    matched_payment_id: Optional[str] = None
    status: str  # "MATCHED", "UNMATCHED", "DISPUTED"
    created_at: datetime


# =============================================================================
# Disbursement Models
# =============================================================================

class Disbursement(BaseModel):
    id: str
    loan_id: str
    amount: float
    beneficiary_account: str
    beneficiary_ifsc: str
    disbursement_date: datetime
    bank_reference: Optional[str] = None
    status: str  # "PENDING", "PROCESSING", "COMPLETED", "FAILED"
    created_at: datetime

    model_config = {"from_attributes": True}


class DisbursementCreate(BaseModel):
    loan_id: str
    beneficiary_account: str
    beneficiary_ifsc: str


# =============================================================================
# Reporting Models
# =============================================================================

class DashboardMetrics(BaseModel):
    total_applications: int
    pending_applications: int
    approved_today: int
    rejected_today: int
    total_disbursed_amount: float
    total_outstanding: float
    npa_count: int
    npa_amount: float
    collection_today: float
    applications_by_status: dict[str, int]
    applications_by_type: dict[str, int]
    monthly_disbursement_trend: list[dict]
    risk_distribution: dict[str, int]


class LoanOfficerStats(BaseModel):
    officer_id: str
    officer_name: str
    assigned_applications: int
    completed_today: int
    pending_kyc: int
    pending_approval: int
    avg_processing_days: float


class CollectionReport(BaseModel):
    date: date
    total_due: float
    total_collected: float
    collection_rate: float
    overdue_buckets: dict[str, float]


class NPAReport(BaseModel):
    total_npa_accounts: int
    total_npa_amount: float
    npa_by_loan_type: dict[str, float]
    aging_analysis: dict[str, int]


# =============================================================================
# Audit Models
# =============================================================================

class AuditLog(BaseModel):
    id: str
    timestamp: datetime
    user_id: str
    user_role: str
    ip_address: Optional[str] = None
    action: str
    resource_type: str
    resource_id: str
    details: Optional[dict] = None
    outcome: str  # "SUCCESS", "FAILURE"

    model_config = {"from_attributes": True}


class AuditLogFilter(BaseModel):
    user_id: Optional[str] = None
    action: Optional[str] = None
    resource_type: Optional[str] = None
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None


# =============================================================================
# GDPR Models
# =============================================================================

class GDPRExportRequest(BaseModel):
    format: str = "JSON"  # "JSON", "CSV"


class GDPRDeleteRequest(BaseModel):
    confirmation: str  # Must be "DELETE_MY_DATA"
    reason: Optional[str] = None


class GDPRRequestStatus(BaseModel):
    request_id: str
    request_type: str  # "EXPORT", "DELETE"
    status: str  # "PENDING", "PROCESSING", "COMPLETED"
    requested_at: datetime
    completed_at: Optional[datetime] = None


# =============================================================================
# List Response Models (for pagination)
# =============================================================================

class PaginatedResponse(BaseModel):
    items: list
    total: int
    page: int
    page_size: int
    total_pages: int


class ApplicationListResponse(BaseModel):
    items: list[LoanApplication]
    total: int
    page: int
    page_size: int
    total_pages: int


class CustomerListResponse(BaseModel):
    items: list[Customer]
    total: int
    page: int
    page_size: int
    total_pages: int


class LoanListResponse(BaseModel):
    items: list[Loan]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaymentListResponse(BaseModel):
    items: list[Payment]
    total: int
    page: int
    page_size: int
    total_pages: int
