from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, Literal, Any
from datetime import datetime, date

# Error Response Schema
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# Customer Schemas
class CustomerBase(BaseModel):
    email: str = Field(..., max_length=255)
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    phone: str = Field(..., max_length=20)

class CustomerCreate(CustomerBase):
    password: str = Field(..., min_length=8, max_length=128)

class CustomerUpdate(BaseModel):
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    phone: Optional[str] = Field(None, max_length=20)

class CustomerResponse(CustomerBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

# Personal Info Schema
class PersonalInfo(BaseModel):
    ssn: Optional[str] = Field(None, max_length=11)
    date_of_birth: Optional[date] = None
    address_line1: Optional[str] = Field(None, max_length=255)
    address_line2: Optional[str] = Field(None, max_length=255)
    city: Optional[str] = Field(None, max_length=100)
    state: Optional[str] = Field(None, max_length=2)
    zip_code: Optional[str] = Field(None, max_length=10)

# Financial Info Schema
class FinancialInfo(BaseModel):
    annual_income: Optional[float] = Field(None, ge=0)
    employment_status: Optional[Literal['employed', 'self_employed', 'unemployed', 'retired']] = None
    employer_name: Optional[str] = Field(None, max_length=255)
    employment_length_years: Optional[int] = Field(None, ge=0)

# Loan Application Schemas
class LoanApplicationBase(BaseModel):
    customer_id: str
    amount: float = Field(..., ge=1000, le=100000)
    term_months: Literal[24, 36, 48, 60]
    purpose: Optional[str] = Field(None, max_length=500)

class LoanApplicationCreate(LoanApplicationBase):
    personal_info: Optional[PersonalInfo] = None
    financial_info: Optional[FinancialInfo] = None

class LoanApplicationUpdate(BaseModel):
    amount: Optional[float] = Field(None, ge=1000, le=100000)
    term_months: Optional[Literal[24, 36, 48, 60]] = None
    purpose: Optional[str] = Field(None, max_length=500)
    personal_info: Optional[PersonalInfo] = None
    financial_info: Optional[FinancialInfo] = None

class LoanApplicationResponse(LoanApplicationBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    reference_number: str
    status: Literal['draft', 'submitted', 'under_review', 'approved', 'denied', 'withdrawn']
    personal_info: Optional[dict[str, Any]] = None
    financial_info: Optional[dict[str, Any]] = None
    terms_accepted: Optional[bool] = None
    submitted_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

class SubmitLoanApplication(BaseModel):
    terms_accepted: bool

# Pagination Schema
class LoanApplicationList(BaseModel):
    items: list[LoanApplicationResponse]
    total: int
    page: int
    page_size: int

# Payment Calculation Response
class PaymentCalculation(BaseModel):
    monthly_payment: float
    apr: float
    total_payment: float
    total_interest: float

# Document Schemas
class DocumentCreate(BaseModel):
    loan_application_id: str
    document_type: Literal['government_id', 'pay_stub', 'tax_return', 'bank_statement']
    filename: str = Field(..., max_length=255)

class DocumentUploadResponse(BaseModel):
    document_id: str
    upload_url: str

class DocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    loan_application_id: str
    document_type: Literal['government_id', 'pay_stub', 'tax_return', 'bank_statement']
    filename: str
    file_size: Optional[int] = None
    status: Literal['uploading', 'uploaded', 'processing', 'verified', 'rejected']
    download_url: Optional[str] = None
    created_at: datetime

# Support Ticket Schemas
class SupportTicketBase(BaseModel):
    customer_id: str
    subject: str = Field(..., max_length=200)
    description: str = Field(..., max_length=2000)
    category: Literal['application_help', 'technical_issue', 'account_question', 'other']

class SupportTicketCreate(SupportTicketBase):
    pass

class SupportTicketResponse(SupportTicketBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    ticket_number: str
    status: Literal['open', 'in_progress', 'resolved', 'closed']
    created_at: datetime
    updated_at: datetime