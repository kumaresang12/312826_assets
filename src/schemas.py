from datetime import datetime, date
from typing import Optional, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Borrower Schemas
class BorrowerBase(BaseModel):
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    email: str = Field(..., max_length=255)
    phone: str = Field(..., max_length=20)
    date_of_birth: date
    ssn_last_four: str = Field(..., min_length=4, max_length=4, pattern=r"^[0-9]{4}$")
    address_line1: Optional[str] = Field(default=None, max_length=255)
    address_line2: Optional[str] = Field(default=None, max_length=255)
    city: Optional[str] = Field(default=None, max_length=100)
    state: Optional[str] = Field(default=None, max_length=50)
    zip_code: Optional[str] = Field(default=None, max_length=10)
    annual_income: float = Field(..., ge=0)
    employment_status: Literal["employed", "self_employed", "unemployed", "retired"]
    employer_name: Optional[str] = Field(default=None, max_length=200)


class BorrowerCreate(BorrowerBase):
    status: Literal["active", "inactive", "blacklisted"] = "active"


class BorrowerUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    address_line1: Optional[str] = Field(default=None, max_length=255)
    address_line2: Optional[str] = Field(default=None, max_length=255)
    city: Optional[str] = Field(default=None, max_length=100)
    state: Optional[str] = Field(default=None, max_length=50)
    zip_code: Optional[str] = Field(default=None, max_length=10)
    annual_income: Optional[float] = Field(default=None, ge=0)
    employment_status: Optional[Literal["employed", "self_employed", "unemployed", "retired"]] = None
    employer_name: Optional[str] = Field(default=None, max_length=200)
    status: Optional[Literal["active", "inactive", "blacklisted"]] = None


class BorrowerResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    first_name: str
    last_name: str
    email: str
    phone: str
    date_of_birth: date
    ssn_last_four: str
    address_line1: Optional[str] = None
    address_line2: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    zip_code: Optional[str] = None
    annual_income: float
    employment_status: Literal["employed", "self_employed", "unemployed", "retired"]
    employer_name: Optional[str] = None
    credit_score: Optional[int] = None
    credit_score_date: Optional[datetime] = None
    status: Literal["active", "inactive", "blacklisted"]
    created_at: datetime
    updated_at: datetime


class BorrowerListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[BorrowerResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Loan Application Schemas
class LoanApplicationCreate(BaseModel):
    borrower_id: str
    loan_type: Literal["personal", "home", "auto"]
    requested_amount: float = Field(..., ge=1000, le=1000000)
    requested_term_months: int = Field(..., ge=12, le=360)
    purpose: str = Field(..., max_length=500)
    collateral_description: Optional[str] = Field(default=None, max_length=500)
    collateral_value: Optional[float] = Field(default=None, ge=0)


class LoanApplicationUpdate(BaseModel):
    requested_amount: Optional[float] = Field(default=None, ge=1000, le=1000000)
    requested_term_months: Optional[int] = Field(default=None, ge=12, le=360)
    purpose: Optional[str] = Field(default=None, max_length=500)
    collateral_description: Optional[str] = Field(default=None, max_length=500)
    collateral_value: Optional[float] = Field(default=None, ge=0)


class LoanApplicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_number: str
    borrower_id: str
    borrower_name: Optional[str] = None
    loan_type: Literal["personal", "home", "auto"]
    requested_amount: float
    requested_term_months: int
    purpose: str
    collateral_description: Optional[str] = None
    collateral_value: Optional[float] = None
    status: Literal["draft", "submitted", "under_review", "approved", "rejected", "disbursed", "closed"]
    credit_score_at_application: Optional[int] = None
    debt_to_income_ratio: Optional[float] = None
    risk_rating: Optional[Literal["low", "medium", "high"]] = None
    approved_amount: Optional[float] = None
    approved_rate: Optional[float] = None
    approved_term_months: Optional[int] = None
    monthly_payment: Optional[float] = None
    rejection_reason: Optional[str] = None
    submitted_at: Optional[datetime] = None
    decision_at: Optional[datetime] = None
    disbursed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class LoanApplicationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[LoanApplicationResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class ApprovalRequest(BaseModel):
    approved_amount: float = Field(..., ge=0)
    approved_rate: float = Field(..., ge=0, le=100)
    approved_term_months: int = Field(..., ge=1)
    notes: Optional[str] = Field(default=None, max_length=1000)


class RejectionRequest(BaseModel):
    rejection_reason: str = Field(..., max_length=1000)


# Payment Schemas
class PaymentCreate(BaseModel):
    loan_application_id: str
    payment_type: Literal["emi", "prepayment", "penalty", "disbursement"]
    amount: float = Field(..., ge=0.01)
    principal_amount: Optional[float] = Field(default=None, ge=0)
    interest_amount: Optional[float] = Field(default=None, ge=0)
    due_date: date


class PaymentUpdate(BaseModel):
    amount: Optional[float] = Field(default=None, ge=0.01)
    principal_amount: Optional[float] = Field(default=None, ge=0)
    interest_amount: Optional[float] = Field(default=None, ge=0)
    due_date: Optional[date] = None
    status: Optional[Literal["scheduled", "processing", "completed", "failed", "retry_pending"]] = None


class PaymentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    payment_number: str
    loan_application_id: str
    application_number: Optional[str] = None
    borrower_name: Optional[str] = None
    payment_type: Literal["emi", "prepayment", "penalty", "disbursement"]
    amount: float
    principal_amount: Optional[float] = None
    interest_amount: Optional[float] = None
    due_date: date
    status: Literal["scheduled", "processing", "completed", "failed", "retry_pending"]
    retry_count: int = 0
    processed_at: Optional[datetime] = None
    failure_reason: Optional[str] = None
    is_overdue: bool = False
    created_at: datetime
    updated_at: datetime


class PaymentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[PaymentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class LoansByType(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    personal: int = 0
    home: int = 0
    auto: int = 0


class ApplicationsByStatus(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    draft: int = 0
    submitted: int = 0
    under_review: int = 0
    approved: int = 0
    rejected: int = 0
    disbursed: int = 0
    closed: int = 0


class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_borrowers: int = 0
    active_loans: int = 0
    pending_applications: int = 0
    total_disbursed: float = 0.0
    total_collected: float = 0.0
    overdue_payments: int = 0
    approval_rate: float = 0.0
    average_loan_amount: float = 0.0
    loans_by_type: LoansByType = LoansByType()
    applications_by_status: ApplicationsByStatus = ApplicationsByStatus()


class RecentApplicationsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[LoanApplicationResponse]


class UpcomingPaymentsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[PaymentResponse]