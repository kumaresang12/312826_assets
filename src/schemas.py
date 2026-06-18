from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, Literal
from datetime import datetime, date


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None


# Customer Schemas
class CustomerBase(BaseModel):
    full_name: str = Field(..., max_length=200)
    email: str = Field(..., max_length=255)
    phone: str = Field(..., max_length=15)
    date_of_birth: date
    pan_number: str = Field(..., max_length=10)
    aadhaar_number: Optional[str] = Field(default=None, max_length=12)
    address: str = Field(..., max_length=500)
    city: Optional[str] = Field(default=None, max_length=100)
    state: Optional[str] = Field(default=None, max_length=100)
    pincode: Optional[str] = Field(default=None, max_length=10)
    employment_type: Optional[Literal["salaried", "self_employed", "business", "retired", "student"]] = None
    annual_income: Optional[float] = Field(default=None, ge=0)


class CustomerCreate(CustomerBase):
    pass


class CustomerUpdate(BaseModel):
    full_name: Optional[str] = Field(default=None, max_length=200)
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=15)
    address: Optional[str] = Field(default=None, max_length=500)
    city: Optional[str] = Field(default=None, max_length=100)
    state: Optional[str] = Field(default=None, max_length=100)
    pincode: Optional[str] = Field(default=None, max_length=10)
    employment_type: Optional[Literal["salaried", "self_employed", "business", "retired", "student"]] = None
    annual_income: Optional[float] = Field(default=None, ge=0)
    kyc_status: Optional[Literal["pending", "verified", "rejected"]] = None


class CustomerResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    customer_number: str
    full_name: str
    email: str
    phone: str
    date_of_birth: date
    pan_number: str
    aadhaar_number: Optional[str] = None
    address: str
    city: Optional[str] = None
    state: Optional[str] = None
    pincode: Optional[str] = None
    employment_type: Optional[Literal["salaried", "self_employed", "business", "retired", "student"]] = None
    annual_income: Optional[float] = None
    kyc_status: Literal["pending", "verified", "rejected"]
    credit_score: Optional[int] = None
    created_at: datetime
    updated_at: datetime


# Loan Schemas
class LoanCreate(BaseModel):
    customer_id: str
    loan_type: Literal["personal", "home", "auto", "sme"]
    loan_amount: float = Field(..., ge=1000)
    tenure_months: int = Field(..., ge=12, le=360)
    interest_rate: float = Field(..., ge=0, le=30)
    purpose: str = Field(..., max_length=500)
    collateral_value: Optional[float] = Field(default=None, ge=0)
    collateral_description: Optional[str] = Field(default=None, max_length=500)


class LoanUpdate(BaseModel):
    loan_amount: Optional[float] = Field(default=None, ge=1000)
    tenure_months: Optional[int] = Field(default=None, ge=12, le=360)
    interest_rate: Optional[float] = Field(default=None, ge=0, le=30)
    purpose: Optional[str] = Field(default=None, max_length=500)
    collateral_value: Optional[float] = Field(default=None, ge=0)
    collateral_description: Optional[str] = Field(default=None, max_length=500)


class LoanApproval(BaseModel):
    approved_amount: float = Field(..., ge=1000)
    approved_interest_rate: float = Field(..., ge=0, le=30)
    approval_notes: Optional[str] = Field(default=None, max_length=1000)


class LoanRejection(BaseModel):
    rejection_reason: str = Field(..., max_length=1000)


class LoanResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    loan_number: str
    customer_id: str
    customer_name: str
    loan_type: Literal["personal", "home", "auto", "sme"]
    loan_amount: float
    approved_amount: Optional[float] = None
    tenure_months: int
    interest_rate: float
    approved_interest_rate: Optional[float] = None
    emi_amount: Optional[float] = None
    purpose: str
    status: Literal["draft", "submitted", "under_review", "approved", "rejected", "disbursed", "active", "closed", "npa"]
    risk_rating: Optional[Literal["AAA", "AA", "A", "BBB", "BB", "B", "C"]] = None
    risk_weight_percent: Optional[float] = None
    ecl_stage: Optional[Literal["stage_1", "stage_2", "stage_3"]] = None
    ecl_provision_percent: Optional[float] = None
    collateral_value: Optional[float] = None
    collateral_description: Optional[str] = None
    ltv_ratio: Optional[float] = None
    outstanding_balance: Optional[float] = None
    total_paid: Optional[float] = None
    next_due_date: Optional[date] = None
    days_past_due: Optional[int] = None
    disbursement_date: Optional[date] = None
    approval_notes: Optional[str] = None
    rejection_reason: Optional[str] = None
    created_at: datetime
    updated_at: datetime


# Payment Schemas
class PaymentCreate(BaseModel):
    loan_id: str
    amount: float = Field(..., gt=0)
    payment_mode: Literal["neft", "rtgs", "imps", "cheque", "cash"]
    payment_date: date
    reference_number: Optional[str] = Field(default=None, max_length=100)
    remarks: Optional[str] = Field(default=None, max_length=500)


class PaymentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    payment_number: str
    loan_id: str
    loan_number: str
    customer_name: str
    amount: float
    principal_component: Optional[float] = None
    interest_component: Optional[float] = None
    payment_mode: Literal["neft", "rtgs", "imps", "cheque", "cash"]
    payment_date: date
    status: Literal["pending", "completed", "failed", "reversed"]
    reference_number: Optional[str] = None
    remarks: Optional[str] = None
    created_at: datetime
    updated_at: datetime


# Dashboard Summary
class DashboardSummary(BaseModel):
    total_customers: int
    total_loans: int
    total_disbursed_amount: float
    total_outstanding_balance: float
    loans_by_status: dict[str, int]
    loans_by_type: dict[str, int]
    npa_count: int
    npa_amount: float
    pending_approvals: int
    recent_payments_count: int
    recent_payments_amount: float


# Paginated Response Schemas
class CustomerListResponse(BaseModel):
    items: list[CustomerResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class LoanListResponse(BaseModel):
    items: list[LoanResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaymentListResponse(BaseModel):
    items: list[PaymentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int