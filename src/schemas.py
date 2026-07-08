from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime, date
from decimal import Decimal

class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

class PaginationResponse(BaseModel):
    page: int
    page_size: int
    total_count: int
    total_pages: int

# Personal Info nested object
class PersonalInfo(BaseModel):
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    date_of_birth: Optional[date] = None
    phone: Optional[str] = Field(None, max_length=20)
    email: Optional[str] = Field(None, max_length=255)
    address: Optional[str] = Field(None, max_length=500)

# Employment Info nested object
class EmploymentInfo(BaseModel):
    employment_type: Optional[Literal["salaried", "self_employed", "business"]] = None
    employer_name: Optional[str] = Field(None, max_length=200)
    monthly_income: Optional[Decimal] = Field(None, ge=0)
    work_experience_years: Optional[int] = Field(None, ge=0)

# Financial Info nested object
class FinancialInfo(BaseModel):
    monthly_expenses: Optional[Decimal] = Field(None, ge=0)
    existing_loans: Optional[Decimal] = Field(None, ge=0)
    bank_account_number: Optional[str] = Field(None, max_length=50)
    ifsc_code: Optional[str] = Field(None, max_length=11)

# Application schemas
class ApplicationBase(BaseModel):
    loan_type: Literal["personal", "home", "auto", "business"]
    loan_amount: Decimal = Field(ge=50000, le=5000000)
    tenure_months: int = Field(ge=6, le=360)
    purpose: str = Field(max_length=500)
    personal_info: Optional[PersonalInfo] = None
    employment_info: Optional[EmploymentInfo] = None
    financial_info: Optional[FinancialInfo] = None

class ApplicationRequest(ApplicationBase):
    pass

class ApplicationUpdate(BaseModel):
    loan_type: Optional[Literal["personal", "home", "auto", "business"]] = None
    loan_amount: Optional[Decimal] = Field(None, ge=50000, le=5000000)
    tenure_months: Optional[int] = Field(None, ge=6, le=360)
    purpose: Optional[str] = Field(None, max_length=500)
    personal_info: Optional[PersonalInfo] = None
    employment_info: Optional[EmploymentInfo] = None
    financial_info: Optional[FinancialInfo] = None

class ApplicationResponse(ApplicationBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal["draft", "submitted", "document_review", "credit_check", "underwriting", 
                   "approved", "rejected", "agreement_signing", "disbursed", "active", 
                   "repayment", "closed"]
    application_number: str
    interest_rate: Optional[Decimal] = None
    emi_amount: Optional[Decimal] = None
    approval_date: Optional[datetime] = None
    disbursement_date: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

# Document schemas
class DocumentBase(BaseModel):
    application_id: str
    document_type: Literal["identity", "income", "address", "bank_statement", "collateral", "other"]
    file_name: str = Field(max_length=255)
    file_content: str  # base64 encoded
    file_size: Optional[int] = Field(None, ge=1, le=10485760)
    mime_type: Optional[Literal["application/pdf", "image/jpeg", "image/png", 
                               "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                               "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"]] = None

class DocumentRequest(DocumentBase):
    pass

class DocumentUpdate(BaseModel):
    application_id: Optional[str] = None
    document_type: Optional[Literal["identity", "income", "address", "bank_statement", "collateral", "other"]] = None
    file_name: Optional[str] = Field(None, max_length=255)
    file_content: Optional[str] = None
    file_size: Optional[int] = Field(None, ge=1, le=10485760)
    mime_type: Optional[Literal["application/pdf", "image/jpeg", "image/png", 
                               "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                               "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"]] = None

class DocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_id: str
    document_type: Literal["identity", "income", "address", "bank_statement", "collateral", "other"]
    file_name: str
    file_size: int
    mime_type: Optional[str] = None
    status: Literal["uploaded", "processing", "verified", "rejected"]
    s3_url: Optional[str] = None
    verification_notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime

# Payment schemas
class PaymentBase(BaseModel):
    application_id: str
    payment_type: Literal["emi", "prepayment", "processing_fee", "late_fee"]
    amount: Decimal = Field(ge=0.01)
    due_date: Optional[date] = None
    description: Optional[str] = Field(None, max_length=500)

class PaymentRequest(PaymentBase):
    pass

class PaymentUpdate(BaseModel):
    application_id: Optional[str] = None
    payment_type: Optional[Literal["emi", "prepayment", "processing_fee", "late_fee"]] = None
    amount: Optional[Decimal] = Field(None, ge=0.01)
    due_date: Optional[date] = None
    description: Optional[str] = Field(None, max_length=500)

class PaymentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_id: str
    payment_type: Literal["emi", "prepayment", "processing_fee", "late_fee"]
    amount: Decimal
    status: Literal["pending", "completed", "failed", "refunded"]
    due_date: Optional[date] = None
    paid_date: Optional[datetime] = None
    stripe_payment_intent_id: Optional[str] = None
    transaction_id: Optional[str] = None
    receipt_url: Optional[str] = None
    description: Optional[str] = None
    principal_amount: Optional[Decimal] = None
    interest_amount: Optional[Decimal] = None
    created_at: datetime
    updated_at: datetime

# Credit check request/response
class CreditCheckRequest(BaseModel):
    consent_given: bool

class CreditCheckResponse(BaseModel):
    status: str
    check_id: str

# EMI calculation request/response
class EMICalculationRequest(BaseModel):
    loan_amount: Decimal = Field(ge=50000, le=5000000)
    tenure_months: int = Field(ge=6, le=360)
    interest_rate: Decimal = Field(ge=0, le=50)

class EMICalculationResponse(BaseModel):
    emi_amount: Decimal
    total_interest: Decimal
    total_amount: Decimal

# Payment processing request/response
class PaymentProcessRequest(BaseModel):
    stripe_token: str
    payment_method: Literal["card", "netbanking", "upi"] = "card"

class PaymentProcessResponse(BaseModel):
    status: Literal["completed", "failed"]
    transaction_id: str
    receipt_url: Optional[str] = None