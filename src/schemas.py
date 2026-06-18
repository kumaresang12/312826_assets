from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, Literal, Any
from datetime import datetime, date


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Application Schemas
class ApplicationBase(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    email: str = Field(max_length=255)
    phone: str = Field(max_length=20)
    date_of_birth: date
    ssn_last_four: str = Field(min_length=4, max_length=4)
    street_address: str = Field(max_length=255)
    city: str = Field(max_length=100)
    state: str = Field(max_length=2)
    zip_code: str = Field(max_length=10)
    employer_name: str = Field(max_length=200)
    job_title: str = Field(max_length=100)
    employment_start_date: Optional[date] = None
    annual_income: float = Field(ge=0)
    loan_amount: float = Field(ge=1000, le=50000)
    loan_purpose: Literal['debt_consolidation', 'home_improvement', 'medical', 'auto', 'education', 'other']
    loan_term_months: Literal[12, 24, 36, 48, 60]


class ApplicationCreate(ApplicationBase):
    pass


class ApplicationUpdate(BaseModel):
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
    loan_amount: Optional[float] = Field(default=None, ge=1000, le=50000)
    loan_purpose: Optional[Literal['debt_consolidation', 'home_improvement', 'medical', 'auto', 'education', 'other']] = None
    loan_term_months: Optional[Literal[12, 24, 36, 48, 60]] = None
    underwriter_notes: Optional[str] = Field(default=None, max_length=2000)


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
    employment_start_date: Optional[date] = None
    annual_income: float
    loan_amount: float
    loan_purpose: str
    loan_term_months: int
    status: Literal['draft', 'submitted', 'under_review', 'approved', 'declined', 'offer_sent', 'signed', 'disbursed']
    credit_score: Optional[int] = None
    verification_status: Optional[Literal['pending', 'passed', 'failed', 'manual_review']] = None
    dti_ratio: Optional[float] = None
    decision: Optional[Literal['approved', 'declined']] = None
    decline_reason: Optional[str] = None
    underwriter_notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ApplicationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[ApplicationResponse]
    total: int
    page: int
    page_size: int


# Verification Schemas
class VerificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    application_id: str
    verification_status: Literal['passed', 'failed', 'manual_review']
    credit_score: Optional[int] = None
    identity_verified: bool
    dti_ratio: Optional[float] = None
    verification_message: str


# Decision Schemas
class DecisionCreate(BaseModel):
    decision: Literal['approved', 'declined']
    decline_reason: Optional[Literal['low_credit_score', 'high_dti', 'insufficient_income', 'failed_verification', 'other']] = None
    underwriter_notes: Optional[str] = Field(default=None, max_length=2000)


# Offer Schemas
class OfferCreate(BaseModel):
    interest_rate: float = Field(ge=0, le=36)
    loan_term_months: Literal[12, 24, 36, 48, 60]
    origination_fee: float = Field(default=0, ge=0)


class OfferResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_id: str
    application_number: str
    applicant_name: str
    loan_amount: float
    interest_rate: float
    apr: float
    loan_term_months: int
    monthly_payment: float
    total_interest: float
    total_payment: float
    origination_fee: float
    status: Literal['pending', 'accepted', 'declined', 'expired']
    expires_at: datetime
    accepted_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class OfferListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[OfferResponse]
    total: int
    page: int
    page_size: int


# Disbursement Schemas
class DisbursementCreate(BaseModel):
    offer_id: str
    bank_account_number: str = Field(max_length=20)
    bank_routing_number: str = Field(min_length=9, max_length=9)


class DisbursementResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    disbursement_number: str
    offer_id: str
    application_id: str
    applicant_name: str
    amount: float
    bank_account_last_four: str
    status: Literal['pending', 'processing', 'completed', 'failed']
    scheduled_date: date
    completed_at: Optional[datetime] = None
    first_payment_due: date
    failure_reason: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class DisbursementListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[DisbursementResponse]
    total: int
    page: int
    page_size: int


# Dashboard Schemas
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_applications: int
    pending_review: int
    approved_this_month: int
    declined_this_month: int
    approval_rate: float
    total_disbursed_amount: float
    average_loan_amount: float
    average_processing_days: float