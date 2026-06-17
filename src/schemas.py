from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, ConfigDict, Field


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Borrower Schemas
class BorrowerBase(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    email: str = Field(max_length=255)
    phone: str = Field(max_length=20)
    date_of_birth: date
    ssn_last_four: str = Field(min_length=4, max_length=4)
    address_line1: str = Field(max_length=255)
    address_line2: Optional[str] = Field(default=None, max_length=255)
    city: str = Field(max_length=100)
    state: str = Field(max_length=50)
    zip_code: str = Field(max_length=10)
    employment_status: Literal["employed", "self_employed", "unemployed", "retired"]
    annual_income: float = Field(ge=0)


class BorrowerCreate(BorrowerBase):
    pass


class BorrowerUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    address_line1: Optional[str] = Field(default=None, max_length=255)
    address_line2: Optional[str] = Field(default=None, max_length=255)
    city: Optional[str] = Field(default=None, max_length=100)
    state: Optional[str] = Field(default=None, max_length=50)
    zip_code: Optional[str] = Field(default=None, max_length=10)
    employment_status: Optional[Literal["employed", "self_employed", "unemployed", "retired"]] = None
    annual_income: Optional[float] = Field(default=None, ge=0)
    status: Optional[Literal["active", "inactive", "suspended"]] = None


class BorrowerResponse(BorrowerBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    credit_score: Optional[int] = None
    status: Literal["active", "inactive", "suspended"]
    created_at: datetime
    updated_at: datetime


class BorrowerListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[BorrowerResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# LoanApplication Schemas
class LoanApplicationBase(BaseModel):
    borrower_id: str
    loan_type: Literal["personal", "home", "auto"]
    amount_requested: float = Field(ge=1000)
    term_months: int = Field(ge=12, le=360)
    purpose: str = Field(max_length=500)


class LoanApplicationCreate(LoanApplicationBase):
    pass


class LoanApplicationUpdate(BaseModel):
    amount_requested: Optional[float] = Field(default=None, ge=1000)
    term_months: Optional[int] = Field(default=None, ge=12, le=360)
    purpose: Optional[str] = Field(default=None, max_length=500)


class LoanApplicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_number: str
    borrower_id: str
    loan_type: Literal["personal", "home", "auto"]
    amount_requested: float
    amount_approved: Optional[float] = None
    term_months: int
    interest_rate: Optional[float] = None
    monthly_payment: Optional[float] = None
    purpose: str
    status: Literal["draft", "submitted", "under_review", "approved", "rejected", "disbursed"]
    credit_score_at_application: Optional[int] = None
    debt_to_income_ratio: Optional[float] = None
    rejection_reason: Optional[str] = None
    approved_by: Optional[str] = None
    approved_at: Optional[datetime] = None
    disbursed_at: Optional[datetime] = None
    borrower: Optional[BorrowerResponse] = None
    created_at: datetime
    updated_at: datetime


class LoanApplicationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[LoanApplicationResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class LoanApprovalRequest(BaseModel):
    amount_approved: float = Field(ge=1000)
    interest_rate: float = Field(ge=0, le=30)
    approved_by: str = Field(max_length=255)


class LoanRejectionRequest(BaseModel):
    rejection_reason: str = Field(max_length=500)


# Payment Schemas
class PaymentBase(BaseModel):
    loan_application_id: str
    payment_type: Literal["emi", "prepayment", "penalty"]
    amount: float = Field(ge=0)
    principal_amount: float = Field(ge=0)
    interest_amount: float = Field(ge=0)
    due_date: date


class PaymentCreate(PaymentBase):
    pass


class PaymentUpdate(BaseModel):
    status: Optional[Literal["scheduled", "processing", "completed", "failed", "retry_pending"]] = None
    paid_date: Optional[date] = None
    failure_reason: Optional[str] = Field(default=None, max_length=500)
    transaction_reference: Optional[str] = Field(default=None, max_length=100)


class PaymentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    payment_number: str
    loan_application_id: str
    payment_type: Literal["emi", "prepayment", "penalty"]
    amount: float
    principal_amount: float
    interest_amount: float
    due_date: date
    paid_date: Optional[date] = None
    status: Literal["scheduled", "processing", "completed", "failed", "retry_pending"]
    retry_count: int
    failure_reason: Optional[str] = None
    transaction_reference: Optional[str] = None
    loan_application: Optional[LoanApplicationResponse] = None
    created_at: datetime
    updated_at: datetime


class PaymentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[PaymentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Document Schemas
class DocumentBase(BaseModel):
    borrower_id: str
    loan_application_id: Optional[str] = None
    document_type: Literal["id_proof", "income_proof", "address_proof", "bank_statement", "loan_agreement", "signed_agreement"]
    file_name: str = Field(max_length=255)
    file_url: str = Field(max_length=500)
    file_size_bytes: int = Field(ge=0)
    mime_type: str = Field(max_length=100)


class DocumentCreate(DocumentBase):
    pass


class DocumentUpdate(BaseModel):
    document_type: Optional[Literal["id_proof", "income_proof", "address_proof", "bank_statement", "loan_agreement", "signed_agreement"]] = None
    file_name: Optional[str] = Field(default=None, max_length=255)
    file_url: Optional[str] = Field(default=None, max_length=500)


class DocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    borrower_id: str
    loan_application_id: Optional[str] = None
    document_type: Literal["id_proof", "income_proof", "address_proof", "bank_statement", "loan_agreement", "signed_agreement"]
    file_name: str
    file_url: str
    file_size_bytes: int
    mime_type: str
    status: Literal["pending", "verified", "rejected"]
    verification_notes: Optional[str] = None
    verified_by: Optional[str] = None
    verified_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class DocumentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[DocumentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class DocumentVerificationRequest(BaseModel):
    status: Literal["verified", "rejected"]
    verification_notes: Optional[str] = Field(default=None, max_length=500)
    verified_by: str = Field(max_length=255)


# Dashboard Schemas
class ApplicationsByType(BaseModel):
    personal: int = 0
    home: int = 0
    auto: int = 0


class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_borrowers: int
    total_applications: int
    pending_applications: int
    approved_applications: int
    rejected_applications: int
    total_disbursed_amount: float
    total_outstanding_amount: float
    overdue_payments_count: int
    payments_due_this_week: int
    applications_by_type: ApplicationsByType