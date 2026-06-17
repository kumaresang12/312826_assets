from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, Literal, Any
from datetime import datetime, date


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
    date_of_birth: date
    pan_number: str = Field(..., max_length=10)
    address: str = Field(..., max_length=500)
    employment_type: Optional[Literal['salaried', 'self_employed', 'business_owner', 'retired', 'student']] = None
    annual_income: Optional[float] = Field(default=None, ge=0)


class CustomerCreate(CustomerBase):
    pass


class CustomerUpdate(BaseModel):
    full_name: Optional[str] = Field(default=None, max_length=200)
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=15)
    address: Optional[str] = Field(default=None, max_length=500)
    employment_type: Optional[Literal['salaried', 'self_employed', 'business_owner', 'retired', 'student']] = None
    annual_income: Optional[float] = Field(default=None, ge=0)
    kyc_status: Optional[Literal['pending', 'verified', 'rejected']] = None


class CustomerResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    customer_number: str
    full_name: str
    email: str
    phone: str
    date_of_birth: date
    pan_number: str
    address: str
    employment_type: Optional[Literal['salaried', 'self_employed', 'business_owner', 'retired', 'student']] = None
    annual_income: Optional[float] = None
    kyc_status: Literal['pending', 'verified', 'rejected']
    created_at: datetime
    updated_at: datetime


class CustomerListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[CustomerResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Loan Application Schemas
class LoanApplicationCreate(BaseModel):
    customer_id: str
    loan_type: Literal['personal', 'home', 'auto', 'sme']
    requested_amount: float = Field(..., ge=10000)
    tenure_months: int = Field(..., ge=6, le=360)
    purpose: str = Field(..., max_length=500)
    collateral_details: Optional[str] = Field(default=None, max_length=1000)


class LoanApplicationUpdate(BaseModel):
    requested_amount: Optional[float] = Field(default=None, ge=10000)
    tenure_months: Optional[int] = Field(default=None, ge=6, le=360)
    purpose: Optional[str] = Field(default=None, max_length=500)
    collateral_details: Optional[str] = Field(default=None, max_length=1000)


class LoanApplicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_number: str
    customer_id: str
    customer_name: Optional[str] = None
    loan_type: Literal['personal', 'home', 'auto', 'sme']
    requested_amount: float
    approved_amount: Optional[float] = None
    tenure_months: int
    interest_rate: Optional[float] = None
    purpose: str
    collateral_details: Optional[str] = None
    status: Literal['draft', 'submitted', 'under_review', 'approved', 'rejected', 'disbursed']
    credit_score: Optional[int] = None
    rejection_reason: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class LoanApplicationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[LoanApplicationResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class LoanApprovalRequest(BaseModel):
    approved_amount: float = Field(..., ge=10000)
    interest_rate: float = Field(..., ge=0, le=30)
    remarks: Optional[str] = Field(default=None, max_length=500)


class LoanRejectionRequest(BaseModel):
    rejection_reason: str = Field(..., max_length=500)


# Loan Schemas
class LoanResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    loan_number: str
    application_id: str
    customer_id: str
    customer_name: Optional[str] = None
    loan_type: Literal['personal', 'home', 'auto', 'sme']
    principal_amount: float
    interest_rate: float
    tenure_months: int
    emi_amount: float
    outstanding_balance: float
    disbursement_date: Optional[date] = None
    disbursement_mode: Optional[Literal['neft', 'rtgs', 'imps']] = None
    status: Literal['active', 'closed', 'defaulted', 'written_off']
    next_emi_date: Optional[date] = None
    created_at: datetime
    updated_at: datetime


class LoanListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[LoanResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class DisbursementRequest(BaseModel):
    disbursement_mode: Literal['neft', 'rtgs', 'imps']
    bank_account_number: str = Field(..., max_length=20)
    ifsc_code: str = Field(..., max_length=11)


# Repayment Schemas
class RepaymentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    loan_id: str
    loan_number: Optional[str] = None
    installment_number: int
    due_date: date
    emi_amount: float
    principal_component: float
    interest_component: float
    amount_paid: float
    payment_date: Optional[date] = None
    status: Literal['scheduled', 'paid', 'overdue', 'partially_paid']
    late_fee: float
    created_at: datetime
    updated_at: datetime


class RepaymentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[RepaymentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaymentRecordRequest(BaseModel):
    amount_paid: float = Field(..., ge=0)
    payment_date: date
    payment_reference: str = Field(..., max_length=100)


# Dashboard Schemas
class ApplicationsByType(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    personal: int = 0
    home: int = 0
    auto: int = 0
    sme: int = 0


class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_customers: int
    total_applications: int
    pending_applications: int
    active_loans: int
    total_disbursed_amount: float
    total_outstanding_amount: float
    overdue_repayments: int
    applications_by_type: ApplicationsByType