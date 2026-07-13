from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal
from datetime import datetime, date
from decimal import Decimal

# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None

# Customer schemas
class CustomerBase(BaseModel):
    first_name: str = Field(..., max_length=50)
    last_name: str = Field(..., max_length=50)
    email: str = Field(..., max_length=100)
    phone: str = Field(..., max_length=15)
    date_of_birth: date
    ssn: str = Field(..., max_length=11)
    address: Optional[str] = Field(None, max_length=200)
    city: Optional[str] = Field(None, max_length=50)
    state: Optional[str] = Field(None, max_length=2)
    zip_code: Optional[str] = Field(None, max_length=10)
    employer: Optional[str] = Field(None, max_length=100)
    job_title: Optional[str] = Field(None, max_length=100)

class CustomerRequest(CustomerBase):
    pass

class CustomerUpdate(BaseModel):
    first_name: Optional[str] = Field(None, max_length=50)
    last_name: Optional[str] = Field(None, max_length=50)
    email: Optional[str] = Field(None, max_length=100)
    phone: Optional[str] = Field(None, max_length=15)
    date_of_birth: Optional[date] = None
    ssn: Optional[str] = Field(None, max_length=11)
    address: Optional[str] = Field(None, max_length=200)
    city: Optional[str] = Field(None, max_length=50)
    state: Optional[str] = Field(None, max_length=2)
    zip_code: Optional[str] = Field(None, max_length=10)
    employer: Optional[str] = Field(None, max_length=100)
    job_title: Optional[str] = Field(None, max_length=100)

class CustomerResponse(CustomerBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    full_name: str
    created_at: datetime
    updated_at: datetime

# Loan schemas
class LoanBase(BaseModel):
    customer_id: str
    product_type: Literal['personal', 'home', 'auto', 'sme']
    requested_amount: Decimal = Field(..., gt=0)
    term_months: Optional[int] = Field(None, ge=6, le=360)
    purpose: str = Field(..., max_length=200)
    employment_income: Optional[Decimal] = Field(None, ge=0)
    other_income: Optional[Decimal] = Field(None, ge=0)
    collateral_value: Optional[Decimal] = Field(None, ge=0)

class LoanRequest(LoanBase):
    pass

class LoanUpdate(BaseModel):
    customer_id: Optional[str] = None
    product_type: Optional[Literal['personal', 'home', 'auto', 'sme']] = None
    requested_amount: Optional[Decimal] = Field(None, gt=0)
    approved_amount: Optional[Decimal] = Field(None, gt=0)
    interest_rate: Optional[Decimal] = Field(None, ge=0)
    term_months: Optional[int] = Field(None, ge=6, le=360)
    purpose: Optional[str] = Field(None, max_length=200)
    employment_income: Optional[Decimal] = Field(None, ge=0)
    other_income: Optional[Decimal] = Field(None, ge=0)
    collateral_value: Optional[Decimal] = Field(None, ge=0)
    credit_score: Optional[int] = Field(None, ge=300, le=850)

class LoanResponse(LoanBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    loan_number: str
    customer_name: str
    approved_amount: Optional[Decimal] = None
    interest_rate: Optional[Decimal] = None
    status: Literal['draft', 'submitted', 'under_review', 'approved', 'rejected', 'disbursed', 'closed']
    credit_score: Optional[int] = None
    created_at: datetime
    updated_at: datetime

# Document schemas
class DocumentBase(BaseModel):
    loan_id: str
    document_type: Literal['identity', 'income', 'bank_statement', 'collateral', 'other']
    file_name: str = Field(..., max_length=255)
    file_url: str = Field(..., max_length=500)
    description: Optional[str] = Field(None, max_length=200)

class DocumentRequest(DocumentBase):
    pass

class DocumentStatusUpdate(BaseModel):
    status: Literal['pending', 'verified', 'rejected']
    verification_notes: Optional[str] = Field(None, max_length=500)

class DocumentResponse(DocumentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal['pending', 'verified', 'rejected']
    verification_notes: Optional[str] = None
    uploaded_at: datetime
    verified_at: Optional[datetime] = None

# Payment schemas
class PaymentBase(BaseModel):
    loan_id: str
    amount: Decimal = Field(..., gt=0)
    payment_date: date
    payment_method: Optional[Literal['ach', 'wire', 'check', 'cash']] = None
    reference_number: Optional[str] = Field(None, max_length=50)

class PaymentRequest(PaymentBase):
    pass

class PaymentResponse(PaymentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    loan_number: str
    due_date: date
    status: Literal['pending', 'paid', 'overdue', 'failed']
    principal_amount: Decimal
    interest_amount: Decimal
    created_at: datetime
    processed_at: Optional[datetime] = None

# Response containers for lists
class CustomerListResponse(BaseModel):
    customers: List[CustomerResponse]
    total: int
    page: int
    page_size: int

class LoanListResponse(BaseModel):
    loans: List[LoanResponse]
    total: int
    page: int
    page_size: int

class DocumentListResponse(BaseModel):
    documents: List[DocumentResponse]
    total: int
    page: int
    page_size: int

class PaymentListResponse(BaseModel):
    payments: List[PaymentResponse]
    total: int
    page: int
    page_size: int

# Dashboard stats
class DashboardStats(BaseModel):
    total_loans: int
    pending_reviews: int
    approved_today: int
    total_disbursed: Decimal
    overdue_payments: int
    collections_due: Decimal