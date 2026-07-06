from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime, date
from decimal import Decimal

# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# Customer schemas
class CustomerRequest(BaseModel):
    name: str = Field(..., max_length=100)
    email: str = Field(..., max_length=100)
    phone: str = Field(..., max_length=15)
    pan_number: str = Field(..., max_length=10)
    aadhaar_number: str = Field(..., max_length=12)
    date_of_birth: date
    annual_income: Decimal = Field(..., ge=0)
    employment_type: Literal['salaried', 'self_employed', 'business_owner', 'retired']
    address: Optional[str] = Field(None, max_length=500)
    city: Optional[str] = Field(None, max_length=50)
    state: Optional[str] = Field(None, max_length=50)
    pincode: Optional[str] = Field(None, max_length=6)
    status: Optional[Literal['active', 'inactive', 'blocked']] = 'active'

class CustomerResponse(CustomerRequest):
    model_config = ConfigDict(from_attributes=True)
    id: str
    customer_number: str
    cibil_score: Optional[int] = None
    created_at: datetime
    updated_at: datetime

# Loan Application schemas
class LoanApplicationRequest(BaseModel):
    customer_id: str
    requested_amount: Decimal = Field(..., ge=10000)
    tenure_months: int = Field(..., ge=12, le=360)
    purpose: Literal['home_loan', 'personal_loan', 'business_loan', 'education_loan', 'vehicle_loan']
    monthly_income: Optional[Decimal] = Field(None, ge=0)
    existing_emi: Optional[Decimal] = Field(0, ge=0)

class LoanApplicationResponse(LoanApplicationRequest):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_number: str
    status: Literal['pending', 'approved', 'rejected', 'disbursed']
    risk_tier: Literal['green', 'yellow', 'red']
    cibil_score: Optional[int] = None
    approved_amount: Optional[Decimal] = None
    approved_rate: Optional[Decimal] = None
    rejection_reason: Optional[str] = None
    created_at: datetime
    updated_at: datetime

class LoanApprovalRequest(BaseModel):
    approved_amount: Decimal = Field(..., ge=0)
    approved_rate: Decimal = Field(..., ge=0)
    tenure_months: int = Field(..., ge=12, le=360)
    comments: Optional[str] = Field(None, max_length=1000)

class LoanRejectionRequest(BaseModel):
    reason: str = Field(..., max_length=1000)

# Loan schemas
class LoanResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    loan_number: str
    customer_id: str
    application_id: str
    principal_amount: Decimal
    interest_rate: Decimal
    tenure_months: int
    emi_amount: Decimal
    outstanding_balance: Decimal
    next_due_date: Optional[date] = None
    status: Literal['active', 'closed', 'overdue', 'defaulted']
    disbursement_date: Optional[date] = None
    maturity_date: date
    calculation_method: Literal['fixed_rate', 'reducing_balance']
    created_at: datetime
    updated_at: datetime

class LoanDisbursementRequest(BaseModel):
    bank_account_id: str
    disbursement_date: Optional[date] = None

# EMI Schedule schemas
class EMIScheduleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    emi_number: int
    due_date: date
    principal_amount: Decimal
    interest_amount: Decimal
    total_emi: Decimal
    outstanding_balance: Decimal
    payment_status: Literal['pending', 'paid', 'overdue', 'partial']
    paid_amount: Decimal = 0
    payment_date: Optional[date] = None

# Payment schemas
class PaymentRequest(BaseModel):
    loan_id: str
    amount: Decimal = Field(..., gt=0)
    payment_method: Literal['bank_transfer', 'cash', 'cheque', 'online', 'nach']
    payment_type: Optional[Literal['emi', 'prepayment', 'penalty', 'foreclosure']] = 'emi'
    reference_number: Optional[str] = Field(None, max_length=50)
    payment_date: Optional[date] = None
    notes: Optional[str] = Field(None, max_length=500)

class PaymentResponse(PaymentRequest):
    model_config = ConfigDict(from_attributes=True)
    id: str
    payment_number: str
    status: Literal['success', 'failed', 'pending']
    principal_allocated: Decimal
    interest_allocated: Decimal
    penalty_allocated: Decimal
    processed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

# Dashboard schemas
class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_customers: int
    active_loans: int
    total_disbursed: Decimal
    outstanding_amount: Decimal
    overdue_loans: int
    overdue_amount: Decimal
    pending_applications: int
    collections_this_month: Decimal

# Paginated response schemas
class CustomerListResponse(BaseModel):
    items: List[CustomerResponse]
    total: int
    page: int
    page_size: int
    total_pages: int

class LoanApplicationListResponse(BaseModel):
    items: List[LoanApplicationResponse]
    total: int
    page: int
    page_size: int
    total_pages: int

class LoanListResponse(BaseModel):
    items: List[LoanResponse]
    total: int
    page: int
    page_size: int
    total_pages: int

class PaymentListResponse(BaseModel):
    items: List[PaymentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int