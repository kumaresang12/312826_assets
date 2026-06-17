from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, Literal
from datetime import datetime, date


class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None


# Customer Schemas
class CustomerBase(BaseModel):
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    email: str = Field(..., max_length=255)
    phone: str = Field(..., max_length=15)
    date_of_birth: date
    pan_number: str = Field(..., max_length=10)
    address: Optional[str] = Field(default=None, max_length=500)
    city: Optional[str] = Field(default=None, max_length=100)
    state: Optional[str] = Field(default=None, max_length=100)
    pincode: Optional[str] = Field(default=None, max_length=10)
    employment_type: Optional[Literal["salaried", "self_employed", "business", "retired", "student"]] = None
    monthly_income: Optional[float] = Field(default=None, ge=0)


class CustomerCreate(CustomerBase):
    pass


class CustomerUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=15)
    address: Optional[str] = Field(default=None, max_length=500)
    city: Optional[str] = Field(default=None, max_length=100)
    state: Optional[str] = Field(default=None, max_length=100)
    pincode: Optional[str] = Field(default=None, max_length=10)
    employment_type: Optional[Literal["salaried", "self_employed", "business", "retired", "student"]] = None
    monthly_income: Optional[float] = Field(default=None, ge=0)
    kyc_status: Optional[Literal["pending", "verified", "rejected"]] = None


class CustomerResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    customer_number: str
    first_name: str
    last_name: str
    email: str
    phone: str
    date_of_birth: date
    pan_number: str
    address: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    pincode: Optional[str] = None
    employment_type: Optional[Literal["salaried", "self_employed", "business", "retired", "student"]] = None
    monthly_income: Optional[float] = None
    kyc_status: Literal["pending", "verified", "rejected"]
    created_at: datetime
    updated_at: datetime


class CustomerListResponse(BaseModel):
    items: list[CustomerResponse]
    total: int
    page: int
    page_size: int


# Loan Application Schemas
class LoanApplicationBase(BaseModel):
    customer_id: str
    loan_type: Literal["personal", "home", "auto", "sme"]
    requested_amount: float = Field(..., ge=1000)
    requested_tenure_months: int = Field(..., ge=1, le=360)
    purpose: str = Field(..., max_length=500)
    collateral_details: Optional[str] = Field(default=None, max_length=1000)
    employer_name: Optional[str] = Field(default=None, max_length=200)
    years_at_current_job: Optional[int] = Field(default=None, ge=0)


class LoanApplicationCreate(LoanApplicationBase):
    pass


class LoanApplicationUpdate(BaseModel):
    requested_amount: Optional[float] = Field(default=None, ge=1000)
    requested_tenure_months: Optional[int] = Field(default=None, ge=1, le=360)
    purpose: Optional[str] = Field(default=None, max_length=500)
    collateral_details: Optional[str] = Field(default=None, max_length=1000)
    employer_name: Optional[str] = Field(default=None, max_length=200)
    years_at_current_job: Optional[int] = Field(default=None, ge=0)


class LoanApplicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_number: str
    customer_id: str
    customer_name: Optional[str] = None
    loan_type: Literal["personal", "home", "auto", "sme"]
    requested_amount: float
    requested_tenure_months: int
    approved_amount: Optional[float] = None
    interest_rate: Optional[float] = None
    approved_tenure_months: Optional[int] = None
    emi_amount: Optional[float] = None
    purpose: str
    collateral_details: Optional[str] = None
    employer_name: Optional[str] = None
    years_at_current_job: Optional[int] = None
    status: Literal["draft", "submitted", "under_review", "approved", "rejected", "disbursed", "closed"]
    rejection_reason: Optional[str] = None
    disbursement_date: Optional[date] = None
    created_at: datetime
    updated_at: datetime


class LoanApplicationListResponse(BaseModel):
    items: list[LoanApplicationResponse]
    total: int
    page: int
    page_size: int


class ApproveRequest(BaseModel):
    approved_amount: float = Field(..., ge=0)
    interest_rate: float = Field(..., ge=0, le=100)
    tenure_months: int = Field(..., ge=1, le=360)
    remarks: Optional[str] = Field(default=None, max_length=1000)


class RejectRequest(BaseModel):
    rejection_reason: str = Field(..., max_length=1000)


# Repayment Schemas
class RepaymentBase(BaseModel):
    application_id: str
    emi_number: int = Field(..., ge=1)
    due_date: date
    principal_amount: float = Field(..., ge=0)
    interest_amount: float = Field(..., ge=0)
    total_amount: float = Field(..., ge=0)


class RepaymentCreate(RepaymentBase):
    pass


class RepaymentUpdate(BaseModel):
    due_date: Optional[date] = None
    principal_amount: Optional[float] = Field(default=None, ge=0)
    interest_amount: Optional[float] = Field(default=None, ge=0)
    total_amount: Optional[float] = Field(default=None, ge=0)


class RepaymentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_id: str
    application_number: Optional[str] = None
    customer_name: Optional[str] = None
    emi_number: int
    due_date: date
    principal_amount: float
    interest_amount: float
    total_amount: float
    amount_paid: float
    payment_date: Optional[date] = None
    payment_method: Optional[Literal["neft", "rtgs", "imps", "upi", "cash", "cheque"]] = None
    transaction_reference: Optional[str] = None
    status: Literal["scheduled", "paid", "overdue", "partially_paid"]
    created_at: datetime
    updated_at: datetime


class RepaymentListResponse(BaseModel):
    items: list[RepaymentResponse]
    total: int
    page: int
    page_size: int


class RecordPaymentRequest(BaseModel):
    amount_paid: float = Field(..., ge=0)
    payment_date: date
    payment_method: Literal["neft", "rtgs", "imps", "upi", "cash", "cheque"]
    transaction_reference: Optional[str] = Field(default=None, max_length=100)


# Dashboard Schemas
class ApplicationsByType(BaseModel):
    personal: int = 0
    home: int = 0
    auto: int = 0
    sme: int = 0


class DashboardStats(BaseModel):
    total_customers: int
    total_applications: int
    pending_applications: int
    approved_applications: int
    rejected_applications: int
    total_disbursed_amount: float
    total_outstanding_amount: float
    overdue_repayments: int
    applications_by_type: ApplicationsByType