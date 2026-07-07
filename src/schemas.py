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

# Loan Application Schemas
class LoanApplicationBase(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100) 
    email: str = Field(max_length=255)
    phone: str = Field(max_length=15)
    pan_number: str = Field(max_length=10)
    aadhaar_number: str = Field(max_length=12)
    date_of_birth: Optional[date] = None
    monthly_income: Decimal = Field(ge=0)
    employment_type: Literal['SALARIED', 'SELF_EMPLOYED', 'BUSINESS']
    company_name: Optional[str] = Field(None, max_length=200)
    work_experience_years: Optional[int] = Field(None, ge=0)
    loan_amount: Decimal = Field(ge=10000, le=5000000)
    tenure_months: int = Field(ge=6, le=60)
    purpose: Optional[Literal['PERSONAL', 'MEDICAL', 'EDUCATION', 'TRAVEL', 'HOME_IMPROVEMENT', 'DEBT_CONSOLIDATION']] = None

class LoanApplicationRequest(LoanApplicationBase):
    model_config = ConfigDict(from_attributes=True)

class LoanApplicationUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    email: Optional[str] = Field(None, max_length=255)
    phone: Optional[str] = Field(None, max_length=15)
    pan_number: Optional[str] = Field(None, max_length=10)
    aadhaar_number: Optional[str] = Field(None, max_length=12)
    date_of_birth: Optional[date] = None
    monthly_income: Optional[Decimal] = Field(None, ge=0)
    employment_type: Optional[Literal['SALARIED', 'SELF_EMPLOYED', 'BUSINESS']] = None
    company_name: Optional[str] = Field(None, max_length=200)
    work_experience_years: Optional[int] = Field(None, ge=0)
    loan_amount: Optional[Decimal] = Field(None, ge=10000, le=5000000)
    tenure_months: Optional[int] = Field(None, ge=6, le=60)
    purpose: Optional[Literal['PERSONAL', 'MEDICAL', 'EDUCATION', 'TRAVEL', 'HOME_IMPROVEMENT', 'DEBT_CONSOLIDATION']] = None

class LoanApplicationResponse(LoanApplicationBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_number: str
    status: Literal['DRAFT', 'SUBMITTED', 'APPROVED', 'REJECTED', 'DISBURSED', 'ACTIVE', 'CLOSED']
    credit_score: Optional[int] = None
    approval_amount: Optional[Decimal] = None
    interest_rate: Optional[Decimal] = None
    rejection_reason: Optional[str] = None
    created_at: datetime
    updated_at: datetime

# Loan Schemas
class LoanResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    loan_number: str
    application_id: str
    customer_name: str
    principal_amount: Decimal
    interest_rate: Decimal
    tenure_months: int
    monthly_emi: Decimal
    outstanding_balance: Decimal
    status: Literal['ACTIVE', 'PAID_OFF', 'DEFAULTED']
    disbursement_date: date
    next_due_date: Optional[date] = None
    created_at: datetime
    updated_at: datetime

# Payment Schemas
class PaymentRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    amount: Decimal = Field(gt=0)
    payment_method: Literal['BANK_TRANSFER', 'UPI', 'DEBIT_CARD', 'NET_BANKING']
    transaction_reference: str = Field(max_length=100)
    payment_date: Optional[date] = None

class PaymentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    loan_id: str
    amount: Decimal
    payment_method: Literal['BANK_TRANSFER', 'UPI', 'DEBIT_CARD', 'NET_BANKING', 'AUTO_DEBIT']
    payment_date: date
    status: Literal['PENDING', 'COMPLETED', 'FAILED']
    transaction_reference: str
    principal_component: Decimal
    interest_component: Decimal
    created_at: datetime
    updated_at: datetime

# Document Schemas
class DocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_id: str
    document_type: Literal['PAN_CARD', 'AADHAAR', 'SALARY_SLIP', 'BANK_STATEMENT', 'ID_PROOF']
    file_name: str
    file_size: int
    upload_date: datetime
    status: Literal['UPLOADED', 'VERIFIED', 'REJECTED']
    created_at: datetime

# Paginated Response
class PaginatedLoanApplications(BaseModel):
    items: List[LoanApplicationResponse]
    total: int
    page: int
    page_size: int

class PaginatedLoans(BaseModel):
    items: List[LoanResponse]
    total: int
    page: int
    page_size: int