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
class CustomerBase(BaseModel):
    name: str = Field(max_length=100)
    email: str = Field(max_length=150)
    phone: str = Field(max_length=15)
    address: Optional[str] = Field(None, max_length=500)
    annual_income: Optional[Decimal] = Field(None, ge=0)
    employment_type: Optional[Literal['salaried', 'self_employed', 'business']] = None

class CustomerCreate(CustomerBase):
    pan_number: str = Field(max_length=10)

class CustomerUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    email: Optional[str] = Field(None, max_length=150)
    phone: Optional[str] = Field(None, max_length=15)
    address: Optional[str] = Field(None, max_length=500)
    annual_income: Optional[Decimal] = Field(None, ge=0)
    employment_type: Optional[Literal['salaried', 'self_employed', 'business']] = None
    status: Optional[Literal['active', 'inactive', 'suspended']] = None

class Customer(CustomerBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    pan_number: str
    status: Literal['active', 'inactive', 'suspended']
    created_at: datetime
    updated_at: datetime

# Loan Application schemas
class LoanApplicationBase(BaseModel):
    loan_type: Literal['personal', 'home', 'auto', 'sme']
    requested_amount: Decimal = Field(gt=0)
    tenure_months: int = Field(ge=1)
    purpose: Optional[str] = Field(None, max_length=200)

class LoanApplicationCreate(LoanApplicationBase):
    customer_id: str

class LoanApplicationUpdate(BaseModel):
    requested_amount: Optional[Decimal] = Field(None, gt=0)
    tenure_months: Optional[int] = Field(None, ge=1)
    purpose: Optional[str] = Field(None, max_length=200)

class LoanApplication(LoanApplicationBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_number: str
    customer_id: str
    status: Literal['submitted', 'under_review', 'approved', 'rejected', 'disbursed']
    approved_amount: Optional[Decimal] = Field(None, gt=0)
    interest_rate: Optional[Decimal] = Field(None, ge=0)
    risk_score: Optional[int] = Field(None, ge=0, le=100)
    rejection_reason: Optional[str] = Field(None, max_length=500)
    conditions: Optional[str] = None
    created_at: datetime
    updated_at: datetime

# Approval/Rejection schemas
class ApprovalRequest(BaseModel):
    approved_amount: Decimal = Field(gt=0)
    interest_rate: Decimal = Field(ge=0)
    tenure_months: int = Field(ge=1)
    conditions: Optional[str] = None

class RejectionRequest(BaseModel):
    rejection_reason: str = Field(max_length=500)

# Loan schemas
class Loan(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    loan_number: str
    customer_id: str
    loan_type: Literal['personal', 'home', 'auto', 'sme']
    principal_amount: Decimal = Field(gt=0)
    interest_rate: Decimal = Field(ge=0)
    tenure_months: int = Field(ge=1)
    emi_amount: Decimal = Field(gt=0)
    outstanding_balance: Decimal = Field(ge=0)
    next_emi_date: Optional[date] = None
    status: Literal['active', 'closed', 'defaulted']
    disbursement_date: Optional[date] = None
    created_at: datetime
    updated_at: datetime

# Payment schemas
class PaymentCreate(BaseModel):
    amount: Decimal = Field(gt=0)
    payment_date: date
    payment_type: Literal['emi', 'prepayment', 'penalty', 'late_fee']
    payment_method: Optional[Literal['auto_debit', 'online', 'cheque', 'cash']] = None
    transaction_id: Optional[str] = Field(None, max_length=50)

class Payment(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    loan_id: str
    amount: Decimal = Field(gt=0)
    payment_date: date
    payment_type: Literal['emi', 'prepayment', 'penalty', 'late_fee']
    payment_method: Optional[Literal['auto_debit', 'online', 'cheque', 'cash']] = None
    status: Literal['pending', 'completed', 'failed']
    transaction_id: Optional[str] = Field(None, max_length=50)
    created_at: datetime

# Paginated response schemas
class CustomerListResponse(BaseModel):
    data: List[Customer]
    total: int
    page: int
    page_size: int
    total_pages: int

class LoanApplicationListResponse(BaseModel):
    data: List[LoanApplication]
    total: int
    page: int
    page_size: int
    total_pages: int

class LoanListResponse(BaseModel):
    data: List[Loan]
    total: int
    page: int
    page_size: int
    total_pages: int

class PaymentListResponse(BaseModel):
    data: List[Payment]
    total: int
    page: int
    page_size: int
    total_pages: int

# Dashboard stats
class DashboardStats(BaseModel):
    total_customers: int
    active_loans: int
    pending_applications: int
    total_disbursed: Decimal
    overdue_payments: int
    collection_rate: Decimal