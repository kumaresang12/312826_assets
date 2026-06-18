from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict, EmailStr


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Application Schemas
class ApplicationCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    email: str = Field(max_length=255)
    phone: str = Field(max_length=20)
    date_of_birth: date
    ssn: str = Field(max_length=11)
    street_address: str = Field(max_length=255)
    city: str = Field(max_length=100)
    state: str = Field(max_length=2)
    zip_code: str = Field(max_length=10)
    employer_name: str = Field(max_length=200)
    job_title: str = Field(max_length=100)
    employment_start_date: date
    annual_income: float = Field(ge=0)
    monthly_debt_payments: float = Field(ge=0, default=0)
    loan_amount: float = Field(ge=1000, le=50000)
    loan_purpose: Literal['debt_consolidation', 'home_improvement', 'major_purchase', 'medical', 'auto', 'other']
    loan_term_months: Literal[12, 24, 36, 48, 60]


class ApplicationUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    street_address: Optional[str] = Field(default=None, max_length=255)
    city: Optional[str] = Field(default=None, max_length=100)
    state: Optional[str] = Field(default=None, max_length=2)
    zip_code: Optional[str] = Field(default=None, max_length=10)
    employer_name: Optional[str] = Field(default=None, max_length=200)
    job_title: Optional[str] = Field(default=None, max_length=100)
    annual_income: Optional[float] = Field(default=None, ge=0)
    monthly_debt_payments: Optional[float] = Field(default=None, ge=0)
    loan_amount: Optional[float] = Field(default=None, ge=1000, le=50000)
    loan_purpose: Optional[Literal['debt_consolidation', 'home_improvement', 'major_purchase', 'medical', 'auto', 'other']] = None
    loan_term_months: Optional[Literal[12, 24, 36, 48, 60]] = None


class ApplicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_number: str
    first_name: str
    last_name: str
    email: str
    phone: str
    date_of_birth: date
    ssn_last_four: str
    street_address: str
    city: str
    state: str
    zip_code: str
    employer_name: str
    job_title: str
    employment_start_date: date
    annual_income: float
    monthly_debt_payments: float
    loan_amount: float
    loan_purpose: Literal['debt_consolidation', 'home_improvement', 'major_purchase', 'medical', 'auto', 'other']
    loan_term_months: int
    status: Literal['draft', 'submitted', 'under_review', 'approved', 'declined', 'offer_sent', 'offer_accepted', 'disbursed']
    credit_score: Optional[int] = None
    dti_ratio: Optional[float] = None
    verification_status: Optional[Literal['pending', 'passed', 'failed', 'manual_review']] = None
    decline_reason: Optional[str] = None
    underwriter_notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ApplicationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ApplicationResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class VerificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    application_id: str
    identity_verified: bool
    credit_score: int
    verification_status: Literal['passed', 'failed', 'manual_review']
    failure_reasons: List[str]


class DecisionCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    decision: Literal['approved', 'declined']
    decline_reason: Optional[str] = Field(default=None, max_length=500)
    underwriter_notes: Optional[str] = Field(default=None, max_length=2000)


# Document Schemas
class DocumentCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    document_type: Literal['pay_stub', 'tax_return', 'bank_statement', 'id_document', 'proof_of_address', 'other']
    file_name: str = Field(max_length=255)
    file_url: str = Field(max_length=1000)
    file_size_bytes: Optional[int] = Field(default=None, ge=0, le=10485760)


class DocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_id: str
    document_type: Literal['pay_stub', 'tax_return', 'bank_statement', 'id_document', 'proof_of_address', 'other']
    file_name: str
    file_url: str
    file_size_bytes: Optional[int] = None
    verified: bool
    created_at: datetime


class DocumentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[DocumentResponse]


# Offer Schemas
class OfferCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    application_id: str
    interest_rate: float = Field(ge=0, le=36)
    origination_fee: float = Field(ge=0)


class OfferResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_id: str
    applicant_name: str
    loan_amount: float
    interest_rate: float
    apr: float
    loan_term_months: int
    monthly_payment: float
    origination_fee: float
    total_repayment: float
    status: Literal['pending', 'accepted', 'declined', 'expired']
    expires_at: datetime
    created_at: datetime
    updated_at: datetime


class OfferListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[OfferResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Disbursement Schemas
class DisbursementCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    offer_id: str
    bank_account_number: str = Field(max_length=20)
    bank_routing_number: str = Field(max_length=9)
    account_holder_name: str = Field(max_length=200)


class DisbursementResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    offer_id: str
    application_id: str
    applicant_name: str
    disbursement_amount: float
    bank_account_last_four: str
    status: Literal['pending', 'processing', 'completed', 'failed']
    scheduled_date: date
    completed_at: Optional[datetime] = None
    stripe_transfer_id: Optional[str] = None
    first_payment_due_date: date
    failure_reason: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class DisbursementListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[DisbursementResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_applications: int
    pending_review: int
    approved_this_month: int
    declined_this_month: int
    total_disbursed_amount: float
    average_loan_amount: float
    approval_rate: float
    pending_disbursements: int