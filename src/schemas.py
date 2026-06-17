from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime, date


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Customer Schemas
class CustomerBase(BaseModel):
    full_name: str = Field(max_length=200)
    email: str = Field(max_length=255)
    phone: str = Field(max_length=20)
    date_of_birth: date
    ssn_last_four: str = Field(min_length=4, max_length=4)
    address_line1: Optional[str] = Field(default=None, max_length=255)
    address_line2: Optional[str] = Field(default=None, max_length=255)
    city: Optional[str] = Field(default=None, max_length=100)
    state: Optional[str] = Field(default=None, max_length=50)
    zip_code: Optional[str] = Field(default=None, max_length=10)
    annual_income: float = Field(ge=0)
    employment_status: Literal["employed", "self_employed", "unemployed", "retired"]
    employer_name: Optional[str] = Field(default=None, max_length=200)


class CustomerCreate(CustomerBase):
    pass


class CustomerUpdate(BaseModel):
    full_name: Optional[str] = Field(default=None, max_length=200)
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
    status: Optional[Literal["active", "inactive", "suspended"]] = None


class CustomerResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    customer_number: str
    full_name: str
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
    status: Literal["active", "inactive", "suspended"]
    credit_score: Optional[int] = None
    created_at: datetime
    updated_at: datetime


class CustomerListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[CustomerResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Loan Application Schemas
class LoanApplicationCreate(BaseModel):
    customer_id: str
    loan_type: Literal["personal", "home", "auto"]
    requested_amount: float = Field(ge=1000)
    requested_term_months: int = Field(ge=12, le=360)
    purpose: str = Field(max_length=500)
    collateral_description: Optional[str] = Field(default=None, max_length=1000)
    collateral_value: Optional[float] = Field(default=None, ge=0)


class LoanApplicationUpdate(BaseModel):
    requested_amount: Optional[float] = Field(default=None, ge=1000)
    requested_term_months: Optional[int] = Field(default=None, ge=12, le=360)
    purpose: Optional[str] = Field(default=None, max_length=500)
    collateral_description: Optional[str] = Field(default=None, max_length=1000)
    collateral_value: Optional[float] = Field(default=None, ge=0)


class LoanApplicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_number: str
    customer_id: str
    customer_name: Optional[str] = None
    loan_type: Literal["personal", "home", "auto"]
    requested_amount: float
    requested_term_months: int
    approved_amount: Optional[float] = None
    interest_rate: Optional[float] = None
    term_months: Optional[int] = None
    monthly_payment: Optional[float] = None
    purpose: str
    collateral_description: Optional[str] = None
    collateral_value: Optional[float] = None
    status: Literal["draft", "submitted", "under_review", "approved", "rejected", "disbursed"]
    credit_score_at_application: Optional[int] = None
    dti_ratio: Optional[float] = None
    risk_rating: Optional[Literal["low", "medium", "high"]] = None
    rejection_reason: Optional[str] = None
    submitted_at: Optional[datetime] = None
    decided_at: Optional[datetime] = None
    disbursed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class LoanApplicationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[LoanApplicationResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class ApprovalRequest(BaseModel):
    approved_amount: float = Field(ge=0)
    interest_rate: float = Field(ge=0, le=100)
    term_months: int = Field(ge=1)
    notes: Optional[str] = Field(default=None, max_length=1000)


class RejectionRequest(BaseModel):
    rejection_reason: str = Field(max_length=1000)


# Payment Schemas
class PaymentCreate(BaseModel):
    loan_application_id: str
    amount: float = Field(ge=0.01)
    principal_amount: Optional[float] = Field(default=None, ge=0)
    interest_amount: Optional[float] = Field(default=None, ge=0)
    due_date: date
    payment_type: Literal["emi", "prepayment", "late_fee", "penalty"]


class PaymentUpdate(BaseModel):
    amount: Optional[float] = Field(default=None, ge=0.01)
    due_date: Optional[date] = None
    status: Optional[Literal["scheduled", "pending", "completed", "failed", "cancelled"]] = None


class PaymentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    payment_number: str
    loan_application_id: str
    application_number: Optional[str] = None
    customer_id: Optional[str] = None
    customer_name: Optional[str] = None
    amount: float
    principal_amount: Optional[float] = None
    interest_amount: Optional[float] = None
    due_date: date
    paid_date: Optional[date] = None
    payment_type: Literal["emi", "prepayment", "late_fee", "penalty"]
    status: Literal["scheduled", "pending", "completed", "failed", "cancelled"]
    retry_count: int
    failure_reason: Optional[str] = None
    is_overdue: bool
    created_at: datetime
    updated_at: datetime


class PaymentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[PaymentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_customers: int
    total_applications: int
    pending_applications: int
    approved_applications: int
    rejected_applications: int
    total_disbursed_amount: float
    total_outstanding_amount: float
    payments_due_this_month: int
    overdue_payments: int
    collection_rate: float