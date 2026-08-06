"""Pydantic models for Loan Management Platform."""

from datetime import date, datetime
from decimal import Decimal
from enum import Enum
from typing import Optional

from pydantic import BaseModel, EmailStr, Field


# ============== Enums ==============

class LoanType(str, Enum):
    PERSONAL = "PERSONAL"
    HOME = "HOME"
    AUTO = "AUTO"
    SME = "SME"


class ApplicationStatus(str, Enum):
    DRAFT = "DRAFT"
    SUBMITTED = "SUBMITTED"
    UNDER_REVIEW = "UNDER_REVIEW"
    DOCS_REQUESTED = "DOCS_REQUESTED"
    CREDIT_CHECK = "CREDIT_CHECK"
    ESCALATED = "ESCALATED"
    RISK_ASSESSED = "RISK_ASSESSED"
    APPROVED = "APPROVED"
    REJECTED = "REJECTED"
    ACCEPTED = "ACCEPTED"
    DISBURSED = "DISBURSED"
    ACTIVE = "ACTIVE"
    CLOSED = "CLOSED"


class EmploymentType(str, Enum):
    SALARIED = "SALARIED"
    SELF_EMPLOYED = "SELF_EMPLOYED"
    BUSINESS = "BUSINESS"


class DocumentCategory(str, Enum):
    ID_PROOF = "ID_PROOF"
    ADDRESS_PROOF = "ADDRESS_PROOF"
    INCOME_PROOF = "INCOME_PROOF"
    BANK_STATEMENTS = "BANK_STATEMENTS"
    OTHERS = "OTHERS"


class DocumentStatus(str, Enum):
    PENDING = "PENDING"
    VERIFIED = "VERIFIED"
    REJECTED = "REJECTED"


class ScoreBand(str, Enum):
    EXCELLENT = "EXCELLENT"
    GOOD = "GOOD"
    FAIR = "FAIR"
    POOR = "POOR"


class RiskRecommendation(str, Enum):
    APPROVE = "APPROVE"
    MANUAL_REVIEW = "MANUAL_REVIEW"
    REJECT = "REJECT"


class OfficerRole(str, Enum):
    JUNIOR = "JUNIOR"
    SENIOR = "SENIOR"
    MANAGER = "MANAGER"


class RejectionReason(str, Enum):
    INSUFFICIENT_INCOME = "INSUFFICIENT_INCOME"
    POOR_CREDIT_HISTORY = "POOR_CREDIT_HISTORY"
    INCOMPLETE_DOCUMENTS = "INCOMPLETE_DOCUMENTS"
    FAILED_KYC = "FAILED_KYC"
    HIGH_DEBT_RATIO = "HIGH_DEBT_RATIO"
    EMPLOYMENT_INSTABILITY = "EMPLOYMENT_INSTABILITY"
    OTHER = "OTHER"


# ============== Customer Models ==============

class CustomerBase(BaseModel):
    email: EmailStr
    phone: str
    first_name: str
    last_name: str


class CustomerCreate(CustomerBase):
    password: str


class CustomerUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    date_of_birth: Optional[date] = None
    pan_number: Optional[str] = None
    address_line1: Optional[str] = None
    address_line2: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    pincode: Optional[str] = None
    employment_type: Optional[EmploymentType] = None
    employer_name: Optional[str] = None
    monthly_income: Optional[Decimal] = None


class Customer(CustomerBase):
    id: str
    date_of_birth: Optional[date] = None
    pan_number: Optional[str] = None
    address_line1: Optional[str] = None
    address_line2: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    pincode: Optional[str] = None
    employment_type: Optional[EmploymentType] = None
    employer_name: Optional[str] = None
    monthly_income: Optional[Decimal] = None
    email_verified: bool = False
    phone_verified: bool = False
    kyc_verified: bool = False
    created_at: datetime
    updated_at: datetime


# ============== Loan Officer Models ==============

class LoanOfficerBase(BaseModel):
    email: EmailStr
    first_name: str
    last_name: str
    role: OfficerRole


class LoanOfficerCreate(LoanOfficerBase):
    password: str


class LoanOfficer(LoanOfficerBase):
    id: str
    active_applications: int = 0
    total_approved: int = 0
    total_rejected: int = 0
    created_at: datetime


# ============== Document Models ==============

class DocumentBase(BaseModel):
    category: DocumentCategory
    filename: str
    file_size: int


class DocumentCreate(DocumentBase):
    application_id: str


class DocumentUpdate(BaseModel):
    status: DocumentStatus
    rejection_reason: Optional[str] = None
    verified_by: Optional[str] = None


class Document(DocumentBase):
    id: str
    application_id: str
    status: DocumentStatus = DocumentStatus.PENDING
    rejection_reason: Optional[str] = None
    verified_by: Optional[str] = None
    verified_at: Optional[datetime] = None
    uploaded_at: datetime


class DocumentRequest(BaseModel):
    id: str
    application_id: str
    category: DocumentCategory
    instructions: str
    deadline: date
    fulfilled: bool = False
    requested_by: str
    requested_at: datetime


class DocumentRequestCreate(BaseModel):
    category: DocumentCategory
    instructions: str
    deadline: date


# ============== Application Models ==============

class ApplicationBase(BaseModel):
    loan_type: LoanType
    requested_amount: Decimal
    requested_tenure_months: int


class ApplicationCreate(ApplicationBase):
    customer_id: str


class ApplicationUpdate(BaseModel):
    loan_type: Optional[LoanType] = None
    requested_amount: Optional[Decimal] = None
    requested_tenure_months: Optional[int] = None
    purpose: Optional[str] = None


class Application(ApplicationBase):
    id: str
    customer_id: str
    status: ApplicationStatus = ApplicationStatus.DRAFT
    assigned_officer_id: Optional[str] = None
    purpose: Optional[str] = None
    indicative_rate: Optional[Decimal] = None
    created_at: datetime
    updated_at: datetime
    submitted_at: Optional[datetime] = None


class ApplicationDetail(Application):
    customer: Optional[Customer] = None
    documents: list[Document] = []
    document_requests: list[DocumentRequest] = []
    notes: list["Note"] = []
    status_logs: list["StatusLog"] = []
    credit_check: Optional["CreditCheck"] = None


class ApplicationListItem(BaseModel):
    id: str
    customer_name: str
    customer_email: str
    loan_type: LoanType
    requested_amount: Decimal
    status: ApplicationStatus
    created_at: datetime
    submitted_at: Optional[datetime] = None
    assigned_officer_id: Optional[str] = None
    sla_deadline: Optional[datetime] = None


# ============== Status Log Models ==============

class StatusLogCreate(BaseModel):
    application_id: str
    from_status: Optional[ApplicationStatus] = None
    to_status: ApplicationStatus
    changed_by: str
    comments: Optional[str] = None


class StatusLog(StatusLogCreate):
    id: str
    changed_at: datetime


# ============== Note Models ==============

class NoteCreate(BaseModel):
    application_id: str
    content: str
    created_by: str


class Note(NoteCreate):
    id: str
    created_at: datetime


# ============== Credit Check Models ==============

class CreditCheckCreate(BaseModel):
    application_id: str
    initiated_by: str


class CreditCheck(BaseModel):
    id: str
    application_id: str
    credit_score: int
    score_band: ScoreBand
    active_accounts: int
    total_outstanding: Decimal
    on_time_percentage: float
    max_dpd_last_12_months: int
    inquiries_last_6_months: int
    risk_score: float  # 0-100
    risk_recommendation: RiskRecommendation
    initiated_by: str
    created_at: datetime


# ============== Decision Models ==============

class ApprovalRequest(BaseModel):
    approved_amount: Decimal
    approved_rate: Decimal
    approved_tenure_months: int
    conditions: Optional[str] = None
    officer_id: str


class RejectionRequest(BaseModel):
    reason: RejectionReason
    additional_comments: Optional[str] = None
    officer_id: str


class EscalationRequest(BaseModel):
    reason: str
    officer_id: str


# ============== Loan Models ==============

class LoanBase(BaseModel):
    application_id: str
    customer_id: str
    principal_amount: Decimal
    interest_rate: Decimal
    tenure_months: int
    emi_amount: Decimal
    total_interest: Decimal
    total_repayment: Decimal


class LoanCreate(LoanBase):
    pass


class Loan(LoanBase):
    id: str
    disbursed_at: Optional[datetime] = None
    first_emi_date: Optional[date] = None
    bank_account_number: Optional[str] = None
    bank_ifsc: Optional[str] = None
    bank_account_holder: Optional[str] = None
    auto_debit_enabled: bool = False
    created_at: datetime


class LoanAcceptRequest(BaseModel):
    bank_account_number: str
    bank_ifsc: str
    bank_account_holder: str
    auto_debit_enabled: bool = False


# ============== EMI Schedule Models ==============

class EMIScheduleItem(BaseModel):
    id: str
    loan_id: str
    emi_number: int
    due_date: date
    principal_component: Decimal
    interest_component: Decimal
    emi_amount: Decimal
    outstanding_balance: Decimal
    paid: bool = False
    paid_date: Optional[date] = None


# ============== Dashboard / Summary Models ==============

class OfficerDashboard(BaseModel):
    pending_applications: int
    reviewed_today: int
    approved_count: int
    rejected_count: int
    average_processing_days: float
    applications_by_status: dict[str, int]


class CustomerDashboard(BaseModel):
    total_applications: int
    active_loans: int
    pending_applications: int
    total_outstanding: Decimal


# ============== Loan Calculator ==============

class LoanCalculatorInput(BaseModel):
    loan_type: LoanType
    amount: Decimal
    tenure_months: int


class LoanCalculatorResult(BaseModel):
    loan_type: LoanType
    amount: Decimal
    tenure_months: int
    indicative_rate: Decimal
    emi_amount: Decimal
    total_interest: Decimal
    total_repayment: Decimal


# ============== Health Check ==============

class HealthResponse(BaseModel):
    status: str = "healthy"
    version: str = "1.0.0"


# Forward reference resolution
ApplicationDetail.model_rebuild()
