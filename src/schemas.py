from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime, date
from decimal import Decimal

# Address schema
class AddressData(BaseModel):
    street: str = Field(max_length=200)
    city: str = Field(max_length=100)
    state: str = Field(max_length=2)
    zip_code: str = Field(pattern=r'^\d{5}(-\d{4})?$')

# Vehicle schema
class VehicleData(BaseModel):
    vin: str = Field(pattern=r'^[A-HJ-NPR-Z0-9]{17}$')
    year: int = Field(ge=1990, le=2025)
    make: str = Field(max_length=50)
    model: str = Field(max_length=50)
    trim: Optional[str] = Field(None, max_length=50)
    mileage: Optional[int] = Field(None, ge=0)
    estimated_value: Optional[Decimal] = Field(None, ge=0)

# Applicant schema
class ApplicantData(BaseModel):
    first_name: str = Field(max_length=50)
    last_name: str = Field(max_length=50)
    email: str = Field(max_length=100)
    phone: str = Field(max_length=20)
    ssn: str = Field(pattern=r'^\d{3}-\d{2}-\d{4}$')
    date_of_birth: date
    annual_income: Decimal = Field(ge=0)
    employment_status: Literal['employed', 'self_employed', 'unemployed', 'retired']
    employer_name: Optional[str] = Field(None, max_length=100)
    job_title: Optional[str] = Field(None, max_length=100)
    address: AddressData

# Application schemas
class ApplicationRequest(BaseModel):
    loan_type: Literal['personal', 'auto']
    loan_amount: Decimal = Field(ge=1000, le=150000)
    loan_term: int = Field(ge=12, le=84)
    purpose: Optional[str] = Field(None, max_length=200)
    applicant: ApplicantData
    vehicle: Optional[VehicleData] = None

class ApplicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_number: str
    status: Literal['draft', 'submitted', 'under_review', 'approved', 'declined', 'funded']
    loan_type: Literal['personal', 'auto']
    loan_amount: Decimal
    loan_term: int
    purpose: Optional[str] = None
    interest_rate: Optional[Decimal] = None
    monthly_payment: Optional[Decimal] = None
    applicant: ApplicantData
    vehicle: Optional[VehicleData] = None
    created_at: datetime
    updated_at: datetime

# Credit Report schemas
class CreditPullRequest(BaseModel):
    applicant_id: str
    inquiry_type: Literal['soft', 'hard']
    permissible_purpose: Optional[Literal['credit_application', 'pre_qualification']] = None

class CreditReportResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    applicant_id: str
    credit_score: int = Field(ge=300, le=850)
    equifax_score: int = Field(ge=300, le=850)
    experian_score: int = Field(ge=300, le=850)
    transunion_score: int = Field(ge=300, le=850)
    debt_to_income: Decimal = Field(ge=0)
    total_debt: Decimal = Field(ge=0)
    payment_history: Literal['excellent', 'good', 'fair', 'poor']
    recent_delinquencies: int = Field(ge=0)
    created_at: datetime

# Decision schemas
class DecisionRequest(BaseModel):
    application_id: str

class DecisionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_id: str
    decision: Literal['approved', 'declined', 'manual_review']
    interest_rate: Optional[Decimal] = None
    approved_amount: Optional[Decimal] = None
    reason_codes: List[str]
    decision_factors: dict[str, Any]
    created_at: datetime

# Document schemas
class DocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_id: str
    document_type: Literal['income_verification', 'identity', 'bank_statements', 'vehicle_title', 'insurance']
    file_name: str
    file_size: int = Field(ge=0)
    mime_type: str
    status: Literal['uploaded', 'processing', 'verified', 'rejected']
    upload_url: str
    created_at: datetime

# Payment schemas
class PaymentRequest(BaseModel):
    application_id: str
    amount: Decimal = Field(ge=0.01)
    payment_method: Literal['ach', 'credit_card']
    payment_source: dict[str, Any]

class PaymentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_id: str
    amount: Decimal
    payment_method: Literal['ach', 'credit_card']
    status: Literal['pending', 'completed', 'failed', 'refunded']
    payment_date: datetime
    transaction_id: Optional[str] = None
    created_at: datetime

# Autopay schemas
class AutopayRequest(BaseModel):
    application_id: str
    payment_method: Literal['ach', 'credit_card']
    payment_day: int = Field(ge=1, le=28)
    payment_source: dict[str, Any]

class AutopayResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_id: str
    payment_method: Literal['ach', 'credit_card']
    payment_day: int = Field(ge=1, le=28)
    status: Literal['active', 'paused', 'cancelled']
    next_payment_date: date
    created_at: datetime

# Error schema
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None