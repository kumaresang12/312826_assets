from datetime import date, datetime
from typing import Optional, List, Any, Literal
from pydantic import BaseModel, Field, ConfigDict, EmailStr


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
    aadhaar_number: Optional[str] = Field(default=None, max_length=12)
    address: Optional[str] = Field(default=None, max_length=500)
    city: Optional[str] = Field(default=None, max_length=100)
    state: Optional[str] = Field(default=None, max_length=100)
    pincode: Optional[str] = Field(default=None, max_length=6)
    employment_type: Optional[Literal["salaried", "self_employed", "business_owner", "retired", "student"]] = None
    monthly_income: Optional[float] = Field(default=None, ge=0)


class CustomerCreate(CustomerBase):
    pass


class CustomerUpdate(BaseModel):
    full_name: Optional[str] = Field(default=None, max_length=200)
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=15)
    address: Optional[str] = Field(default=None, max_length=500)
    city: Optional[str] = Field(default=None, max_length=100)
    state: Optional[str] = Field(default=None, max_length=100)
    pincode: Optional[str] = Field(default=None, max_length=6)
    employment_type: Optional[Literal["salaried", "self_employed", "business_owner", "retired", "student"]] = None
    monthly_income: Optional[float] = Field(default=None, ge=0)
    kyc_status: Optional[Literal["pending", "verified", "rejected"]] = None


class CustomerResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    full_name: str
    email: str
    phone: str
    date_of_birth: date
    pan_number: str
    aadhaar_number: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    pincode: Optional[str] = None
    employment_type: Optional[Literal["salaried", "self_employed", "business_owner", "retired", "student"]] = None
    monthly_income: Optional[float] = None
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
class LoanApplicationBase(BaseModel):
    customer_id: str
    loan_type: Literal["personal", "home", "auto", "sme"]
    amount_requested: float = Field(..., ge=1000)
    tenure_months: int = Field(..., ge=6, le=360)
    purpose: str = Field(..., max_length=500)
    collateral_value: Optional[float] = Field(default=None, ge=0)
    vehicle_age_years: Optional[int] = Field(default=None, ge=0)
    business_age_years: Optional[int] = Field(default=None, ge=0)


class LoanApplicationCreate(LoanApplicationBase):
    pass


class LoanApplicationUpdate(BaseModel):
    amount_requested: Optional[float] = Field(default=None, ge=1000)
    tenure_months: Optional[int] = Field(default=None, ge=6, le=360)
    purpose: Optional[str] = Field(default=None, max_length=500)
    collateral_value: Optional[float] = Field(default=None, ge=0)
    vehicle_age_years: Optional[int] = Field(default=None, ge=0)
    business_age_years: Optional[int] = Field(default=None, ge=0)


class LoanApplicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_number: str
    customer_id: str
    customer_name: Optional[str] = None
    loan_type: Literal["personal", "home", "auto", "sme"]
    amount_requested: float
    amount_approved: Optional[float] = None
    interest_rate: Optional[float] = None
    tenure_months: int
    purpose: str
    status: Literal["draft", "submitted", "under_review", "approved", "rejected", "disbursed"]
    risk_score: Optional[int] = None
    risk_category: Optional[Literal["low", "medium", "high"]] = None
    collateral_value: Optional[float] = None
    vehicle_age_years: Optional[int] = None
    business_age_years: Optional[int] = None
    rejection_reason: Optional[str] = None
    approved_by: Optional[str] = None
    approved_at: Optional[datetime] = None
    disbursed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class LoanApplicationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[LoanApplicationResponse]
    total: int
    page: int
    page_size: int


class LoanApprovalRequest(BaseModel):
    amount_approved: float = Field(..., ge=1000)
    interest_rate: float = Field(..., ge=0, le=50)
    approved_by: str = Field(..., max_length=200)


class LoanRejectionRequest(BaseModel):
    rejection_reason: str = Field(..., max_length=1000)


# EMI Payment Schemas
class EMIPaymentBase(BaseModel):
    loan_application_id: str
    emi_number: int = Field(..., ge=1)
    due_date: date
    principal_amount: float = Field(..., ge=0)
    interest_amount: float = Field(..., ge=0)


class EMIPaymentCreate(EMIPaymentBase):
    pass


class EMIPaymentUpdate(BaseModel):
    due_date: Optional[date] = None
    status: Optional[Literal["scheduled", "paid", "overdue", "partially_paid"]] = None


class EMIPaymentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    loan_application_id: str
    application_number: Optional[str] = None
    customer_name: Optional[str] = None
    emi_number: int
    due_date: date
    principal_amount: float
    interest_amount: float
    total_amount: float
    amount_paid: float
    status: Literal["scheduled", "paid", "overdue", "partially_paid"]
    payment_date: Optional[date] = None
    payment_method: Optional[Literal["nach", "upi", "neft", "rtgs", "cash"]] = None
    transaction_reference: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class EMIPaymentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[EMIPaymentResponse]
    total: int
    page: int
    page_size: int


class RecordPaymentRequest(BaseModel):
    amount_paid: float = Field(..., ge=0)
    payment_date: date
    payment_method: Literal["nach", "upi", "neft", "rtgs", "cash"]
    transaction_reference: Optional[str] = Field(default=None, max_length=100)


# Dashboard Schemas
class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_customers: int
    total_applications: int
    pending_applications: int
    approved_applications: int
    rejected_applications: int
    total_disbursed_amount: float
    upcoming_emis_count: int
    overdue_emis_count: int
    overdue_amount: float