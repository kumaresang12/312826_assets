from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal
from datetime import datetime, date
from decimal import Decimal

# Base Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None

# Customer schemas
class CustomerBase(BaseModel):
    first_name: str = Field(max_length=50)
    last_name: str = Field(max_length=50)
    email: str = Field(max_length=100)
    phone: str = Field(max_length=15)
    date_of_birth: date
    address: Optional[str] = Field(None, max_length=200)
    employment_status: Optional[Literal['employed', 'self_employed', 'unemployed', 'retired']] = None
    annual_income: Optional[Decimal] = Field(None, ge=0)

class CustomerRequest(CustomerBase):
    pass

class CustomerResponse(CustomerBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal['active', 'inactive', 'pending']
    created_at: datetime
    updated_at: datetime

# Loan schemas
class LoanBase(BaseModel):
    customer_id: str
    product_type: Literal['personal', 'home', 'auto', 'sme']
    amount: Decimal = Field(ge=1000)
    purpose: str = Field(max_length=200)
    term_months: Optional[int] = Field(None, ge=6, le=360)
    requested_rate: Optional[Decimal] = Field(None, ge=0)

class LoanRequest(LoanBase):
    pass

class LoanUpdateRequest(BaseModel):
    status: Optional[Literal['pending', 'approved', 'disbursed', 'active', 'closed', 'defaulted']] = None
    approved_amount: Optional[Decimal] = Field(None, ge=0)
    approved_rate: Optional[Decimal] = Field(None, ge=0)
    term_months: Optional[int] = Field(None, ge=6, le=360)

class LoanResponse(LoanBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    loan_number: str
    approved_amount: Optional[Decimal] = None
    approved_rate: Optional[Decimal] = None
    status: Literal['pending', 'approved', 'disbursed', 'active', 'closed', 'defaulted']
    disbursement_date: Optional[date] = None
    created_at: datetime
    updated_at: datetime

# EMI Schedule
class EMIInstallment(BaseModel):
    installment_number: int = Field(ge=1)
    due_date: date
    emi_amount: Decimal
    principal: Decimal
    interest: Decimal
    outstanding_balance: Decimal
    payment_status: Optional[Literal['pending', 'paid', 'overdue']] = None

# Payment schemas
class PaymentBase(BaseModel):
    loan_id: str
    amount: Decimal = Field(gt=0)
    payment_method: Literal['bank_transfer', 'debit_card', 'credit_card', 'upi']
    payment_reference: Optional[str] = Field(None, max_length=100)

class PaymentRequest(PaymentBase):
    pass

class PaymentResponse(PaymentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    payment_number: str
    status: Literal['pending', 'completed', 'failed', 'cancelled']
    transaction_id: Optional[str] = Field(None, max_length=100)
    processed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

# Document schemas
class DocumentBase(BaseModel):
    customer_id: str
    loan_id: Optional[str] = None
    document_type: Literal['identity', 'income', 'address', 'bank_statement', 'other']
    filename: str = Field(max_length=255)
    file_data: str = Field(description="Base64 encoded file data")
    description: Optional[str] = Field(None, max_length=500)

class DocumentRequest(DocumentBase):
    pass

class DocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    customer_id: str
    loan_id: Optional[str] = None
    document_type: Literal['identity', 'income', 'address', 'bank_statement', 'other']
    filename: str = Field(max_length=255)
    file_size: int = Field(ge=0)
    description: Optional[str] = Field(None, max_length=500)
    status: Literal['uploaded', 'processing', 'verified', 'rejected']
    created_at: datetime
    updated_at: datetime