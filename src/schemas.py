from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime, date


class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Application Schemas
class ApplicationBase(BaseModel):
    applicant_first_name: str = Field(max_length=100)
    applicant_last_name: str = Field(max_length=100)
    applicant_email: str = Field(max_length=255)
    applicant_phone: str = Field(max_length=20)
    applicant_dob: date
    applicant_ssn: str = Field(max_length=11)
    address_street: str = Field(max_length=255)
    address_city: str = Field(max_length=100)
    address_state: str = Field(max_length=2)
    address_zip: str = Field(max_length=10)
    employer_name: str = Field(max_length=200)
    job_title: str = Field(max_length=100)
    employment_start_date: date
    annual_income: float = Field(ge=0)
    requested_amount: float = Field(ge=1000, le=50000)
    loan_purpose: Literal['debt_consolidation', 'home_improvement', 'major_purchase', 'medical', 'auto', 'other']
    loan_term_months: Literal[12, 24, 36, 48, 60]


class ApplicationCreate(ApplicationBase):
    pass


class ApplicationUpdate(BaseModel):
    applicant_phone: Optional[str] = Field(default=None, max_length=20)
    address_street: Optional[str] = Field(default=None, max_length=255)
    address_city: Optional[str] = Field(default=None, max_length=100)
    address_state: Optional[str] = Field(default=None, max_length=2)
    address_zip: Optional[str] = Field(default=None, max_length=10)
    employer_name: Optional[str] = Field(default=None, max_length=200)
    job_title: Optional[str] = Field(default=None, max_length=100)
    annual_income: Optional[float] = Field(default=None, ge=0)
    requested_amount: Optional[float] = Field(default=None, ge=1000, le=50000)
    loan_purpose: Optional[Literal['debt_consolidation', 'home_improvement', 'major_purchase', 'medical', 'auto', 'other']] = None
    loan_term_months: Optional[Literal[12, 24, 36, 48, 60]] = None


class ApplicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    application_number: str
    applicant_first_name: str
    applicant_last_name: str
    applicant_email: str
    applicant_phone: str
    applicant_dob: date
    address_street: str
    address_city: str
    address_state: str
    address_zip: str
    employer_name: str
    job_title: str
    employment_start_date: date
    annual_income: float
    requested_amount: float
    loan_purpose: str
    loan_term_months: int
    status: Literal['draft', 'submitted', 'under_review', 'approved', 'declined', 'offer_sent', 'offer_accepted', 'disbursed']
    credit_score: Optional[int] = None
    verification_status: Optional[Literal['pending', 'passed', 'failed', 'manual_review']] = None
    dti_ratio: Optional[float] = None
    decision_reason: Optional[str] = None
    approved_amount: Optional[float] = None
    interest_rate: Optional[float] = None
    monthly_payment: Optional[float] = None
    offer_expires_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class ApplicationListResponse(BaseModel):
    items: List[ApplicationResponse]
    total: int
    page: int
    page_size: int


# Verification Schema
class VerificationResponse(BaseModel):
    application_id: str
    verification_status: Literal['passed', 'failed', 'manual_review']
    credit_score: int
    identity_verified: bool
    verification_details: Optional[str] = None


# Decision Schema
class DecisionCreate(BaseModel):
    decision: Literal['approved', 'declined']
    decision_reason: Optional[str] = Field(default=None, max_length=500)
    underwriter_name: str = Field(max_length=100)


# Offer Schemas
class OfferCreate(BaseModel):
    approved_amount: float = Field(ge=1000, le=50000)
    interest_rate: float = Field(ge=0, le=36)
    term_months: Literal[12, 24, 36, 48, 60]
    origination_fee: float = Field(default=0, ge=0)


class OfferResponse(BaseModel):
    application_id: str
    approved_amount: float
    interest_rate: float
    term_months: int
    monthly_payment: float
    origination_fee: float
    apr: float
    total_repayment: float
    offer_expires_at: datetime


# Disbursement Schemas
class DisbursementCreate(BaseModel):
    bank_account_number: str = Field(max_length=20)
    bank_routing_number: str = Field(max_length=9)
    account_holder_name: str = Field(max_length=200)


class DisbursementResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    application_id: str
    disbursement_amount: float
    disbursement_status: Literal['pending', 'processing', 'completed', 'failed']
    scheduled_date: date
    first_payment_due: date
    stripe_transfer_id: Optional[str] = None
    created_at: datetime


# Document Schemas
class DocumentCreate(BaseModel):
    application_id: str
    document_type: Literal['income_verification', 'id_document', 'bank_statement', 'promissory_note', 'disclosure']
    file_name: str = Field(max_length=255)
    file_url: str = Field(max_length=500)
    file_size_bytes: Optional[int] = Field(default=None, ge=0)


class DocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    application_id: str
    document_type: str
    file_name: str
    file_url: str
    file_size_bytes: Optional[int] = None
    verified: bool
    created_at: datetime


class DocumentListResponse(BaseModel):
    items: List[DocumentResponse]
    total: int
    page: int
    page_size: int


# Underwriting Note Schemas
class UnderwritingNoteCreate(BaseModel):
    application_id: str
    note_text: str = Field(max_length=2000)
    author_name: str = Field(max_length=100)


class UnderwritingNoteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    application_id: str
    note_text: str
    author_name: str
    created_at: datetime


class UnderwritingNoteListResponse(BaseModel):
    items: List[UnderwritingNoteResponse]
    total: int
    page: int
    page_size: int


# Dashboard Stats Schema
class DashboardStats(BaseModel):
    total_applications: int
    pending_review: int
    approved_this_month: int
    declined_this_month: int
    total_disbursed_amount: float
    approval_rate: float
    average_processing_days: float