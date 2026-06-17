from datetime import datetime, date
from typing import Optional, List, Any
from pydantic import BaseModel, Field, ConfigDict
from typing import Literal


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Customer Schemas
class CustomerBase(BaseModel):
    full_name: str = Field(..., max_length=200)
    email: str = Field(..., max_length=255)
    phone: str = Field(..., max_length=15)
    pan_number: str = Field(..., max_length=10)
    date_of_birth: date
    address: Optional[str] = Field(default=None, max_length=500)
    city: Optional[str] = Field(default=None, max_length=100)
    state: Optional[str] = Field(default=None, max_length=100)
    pincode: Optional[str] = Field(default=None, max_length=10)
    annual_income: Optional[float] = Field(default=None, ge=0)
    employment_type: Optional[Literal["salaried", "self_employed", "business_owner", "retired"]] = None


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
    annual_income: Optional[float] = Field(default=None, ge=0)
    employment_type: Optional[Literal["salaried", "self_employed", "business_owner", "retired"]] = None
    kyc_status: Optional[Literal["pending", "verified", "rejected"]] = None


class CustomerResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    customer_number: str
    full_name: str
    email: str
    phone: str
    pan_number: str
    date_of_birth: date
    address: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    pincode: Optional[str] = None
    annual_income: Optional[float] = None
    employment_type: Optional[Literal["salaried", "self_employed", "business_owner", "retired"]] = None
    kyc_status: Literal["pending", "verified", "rejected"]
    created_at: datetime
    updated_at: datetime


class CustomerListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[CustomerResponse]
    total: int
    page: int
    page_size: int


# Loan Application Schemas
class LoanApplicationCreate(BaseModel):
    customer_id: str
    loan_type: Literal["personal", "home", "auto", "sme"]
    requested_amount: float = Field(..., ge=10000)
    tenure_months: int = Field(..., ge=6, le=360)
    purpose: str = Field(..., max_length=500)
    collateral_details: Optional[str] = Field(default=None, max_length=1000)
    notes: Optional[str] = Field(default=None, max_length=1000)


class LoanApplicationUpdate(BaseModel):
    requested_amount: Optional[float] = Field(default=None, ge=10000)
    tenure_months: Optional[int] = Field(default=None, ge=6, le=360)
    purpose: Optional[str] = Field(default=None, max_length=500)
    collateral_details: Optional[str] = Field(default=None, max_length=1000)
    notes: Optional[str] = Field(default=None, max_length=1000)


class LoanApplicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_number: str
    customer_id: str
    customer_name: str
    loan_type: Literal["personal", "home", "auto", "sme"]
    requested_amount: float
    approved_amount: Optional[float] = None
    interest_rate: Optional[float] = None
    tenure_months: int
    emi_amount: Optional[float] = None
    purpose: str
    collateral_details: Optional[str] = None
    status: Literal["draft", "submitted", "under_review", "approved", "rejected", "disbursed"]
    credit_score: Optional[int] = None
    risk_rating: Optional[Literal["low", "medium", "high"]] = None
    rejection_reason: Optional[str] = None
    approved_by: Optional[str] = None
    approved_at: Optional[datetime] = None
    disbursed_at: Optional[datetime] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class LoanApplicationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[LoanApplicationResponse]
    total: int
    page: int
    page_size: int


class LoanApprovalRequest(BaseModel):
    approved_amount: float = Field(..., ge=10000)
    interest_rate: float = Field(..., ge=0, le=50)
    approved_by: str = Field(..., max_length=200)
    notes: Optional[str] = Field(default=None, max_length=1000)


class LoanRejectionRequest(BaseModel):
    rejection_reason: str = Field(..., max_length=1000)


# Repayment Schemas
class RepaymentCreate(BaseModel):
    loan_application_id: str
    emi_number: int = Field(..., ge=1)
    emi_amount: float = Field(..., ge=0)
    principal_component: float = Field(..., ge=0)
    interest_component: float = Field(..., ge=0)
    due_date: date


class RepaymentUpdate(BaseModel):
    due_date: Optional[date] = None
    status: Optional[Literal["scheduled", "paid", "overdue", "partially_paid"]] = None


class RepaymentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    loan_application_id: str
    application_number: str
    customer_name: str
    emi_number: int
    emi_amount: float
    principal_component: float
    interest_component: float
    due_date: date
    paid_date: Optional[date] = None
    paid_amount: Optional[float] = None
    payment_reference: Optional[str] = None
    status: Literal["scheduled", "paid", "overdue", "partially_paid"]
    is_overdue: bool
    created_at: datetime
    updated_at: datetime


class RepaymentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[RepaymentResponse]
    total: int
    page: int
    page_size: int


class RecordPaymentRequest(BaseModel):
    paid_amount: float = Field(..., ge=0)
    paid_date: date
    payment_reference: Optional[str] = Field(default=None, max_length=100)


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
    overdue_repayments: int
    upcoming_repayments_this_week: int