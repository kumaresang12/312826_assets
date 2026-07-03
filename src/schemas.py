from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime, date
from decimal import Decimal

# Error Response Schema
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# Customer Schemas
class CustomerBase(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    email: str = Field(max_length=255)
    phone: str = Field(max_length=20)
    date_of_birth: date
    address: str = Field(max_length=500)
    pan_number: Optional[str] = Field(default=None, max_length=10)
    annual_income: Optional[Decimal] = Field(default=None, ge=0)

class CreateCustomerRequest(CustomerBase):
    pass

class UpdateCustomerRequest(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    phone: Optional[str] = Field(default=None, max_length=20)
    address: Optional[str] = Field(default=None, max_length=500)
    annual_income: Optional[Decimal] = Field(default=None, ge=0)
    status: Optional[Literal['active', 'inactive', 'blocked']] = None

class CustomerResponse(CustomerBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    customer_number: str
    status: Literal['active', 'inactive', 'blocked']
    credit_score: Optional[int] = Field(default=None, ge=300, le=900)
    created_at: datetime
    updated_at: datetime

class CustomerListResponse(BaseModel):
    items: List[CustomerResponse]
    total: int = Field(ge=0)
    page: int = Field(ge=1)
    page_size: int = Field(ge=1)
    total_pages: int = Field(ge=0)

# Loan Application Schemas
class LoanApplicationBase(BaseModel):
    customer_id: str
    loan_type: Literal['personal', 'home', 'auto', 'sme']
    requested_amount: Decimal = Field(ge=1000)
    tenure_months: int = Field(ge=6, le=360)
    purpose: str = Field(max_length=255)
    employment_type: Optional[Literal['salaried', 'self_employed', 'business']] = None
    monthly_income: Optional[Decimal] = Field(default=None, ge=0)

class CreateLoanApplicationRequest(LoanApplicationBase):
    pass

class UpdateLoanApplicationRequest(BaseModel):
    requested_amount: Optional[Decimal] = Field(default=None, ge=1000)
    tenure_months: Optional[int] = Field(default=None, ge=6, le=360)
    purpose: Optional[str] = Field(default=None, max_length=255)
    employment_type: Optional[Literal['salaried', 'self_employed', 'business']] = None
    monthly_income: Optional[Decimal] = Field(default=None, ge=0)

class LoanApplicationResponse(LoanApplicationBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_number: str
    customer_name: str
    approved_amount: Optional[Decimal] = None
    interest_rate: Optional[Decimal] = None
    status: Literal['draft', 'submitted', 'under_review', 'approved', 'rejected', 'disbursed']
    risk_score: Optional[int] = Field(default=None, ge=0, le=100)
    remarks: Optional[str] = None
    created_at: datetime
    updated_at: datetime

class LoanApplicationListResponse(BaseModel):
    items: List[LoanApplicationResponse]
    total: int = Field(ge=0)
    page: int = Field(ge=1)
    page_size: int = Field(ge=1)
    total_pages: int = Field(ge=0)

# Loan Approval/Rejection Schemas
class ApproveLoanRequest(BaseModel):
    approved_amount: Decimal = Field(ge=0)
    interest_rate: Decimal = Field(ge=0, le=100)
    tenure_months: int = Field(ge=1, le=360)
    remarks: Optional[str] = Field(default=None, max_length=500)

class RejectLoanRequest(BaseModel):
    rejection_reason: str = Field(max_length=500)

# Loan Schemas
class LoanResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    loan_number: str
    application_id: str
    customer_id: str
    customer_name: str
    loan_type: Literal['personal', 'home', 'auto', 'sme']
    principal_amount: Decimal
    interest_rate: Decimal
    tenure_months: int
    emi_amount: Decimal
    outstanding_balance: Decimal
    next_emi_date: Optional[date] = None
    status: Literal['active', 'overdue', 'closed', 'defaulted']
    disbursed_at: datetime
    created_at: datetime
    updated_at: datetime

class LoanListResponse(BaseModel):
    items: List[LoanResponse]
    total: int = Field(ge=0)
    page: int = Field(ge=1)
    page_size: int = Field(ge=1)
    total_pages: int = Field(ge=0)

# EMI Schedule Schemas
class EmiScheduleItem(BaseModel):
    installment_number: int = Field(ge=1)
    due_date: date
    principal_amount: Decimal
    interest_amount: Decimal
    total_amount: Decimal
    outstanding_balance: Decimal
    status: Literal['pending', 'paid', 'overdue', 'partial']

class EmiScheduleResponse(BaseModel):
    loan_id: str
    schedule: List[EmiScheduleItem]

# Payment Schemas
class CreatePaymentRequest(BaseModel):
    loan_id: str
    amount: Decimal = Field(gt=0)
    payment_type: Literal['emi', 'prepayment', 'penalty', 'other']
    payment_method: Literal['bank_transfer', 'upi', 'card', 'cash']
    reference_number: Optional[str] = Field(default=None, max_length=100)
    remarks: Optional[str] = Field(default=None, max_length=500)

class PaymentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    payment_number: str
    loan_id: str
    loan_number: str
    customer_id: str
    customer_name: str
    amount: Decimal
    payment_type: Literal['emi', 'prepayment', 'penalty', 'other']
    payment_method: Literal['bank_transfer', 'upi', 'card', 'cash']
    status: Literal['pending', 'completed', 'failed', 'refunded']
    reference_number: Optional[str] = None
    transaction_id: Optional[str] = None
    due_date: Optional[date] = None
    paid_at: Optional[datetime] = None
    remarks: Optional[str] = None
    created_at: datetime
    updated_at: datetime

class PaymentListResponse(BaseModel):
    items: List[PaymentResponse]
    total: int = Field(ge=0)
    page: int = Field(ge=1)
    page_size: int = Field(ge=1)
    total_pages: int = Field(ge=0)