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

# Pagination Response
class PaginationResponse(BaseModel):
    page: int
    page_size: int
    total_items: int
    total_pages: int

# Borrower Schemas
class BorrowerBase(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    email: str = Field(max_length=255)
    phone: str = Field(max_length=20)
    ssn: str = Field(max_length=11)
    date_of_birth: date
    address: Optional[str] = Field(None, max_length=500)
    city: Optional[str] = Field(None, max_length=100)
    state: Optional[str] = Field(None, max_length=50)
    zip_code: Optional[str] = Field(None, max_length=10)
    annual_income: Optional[Decimal] = Field(None, ge=0)
    employment_status: Optional[Literal["employed", "self_employed", "unemployed", "retired", "student"]] = None
    employer_name: Optional[str] = Field(None, max_length=200)
    job_title: Optional[str] = Field(None, max_length=100)
    years_employed: Optional[Decimal] = Field(None, ge=0)

class BorrowerRequest(BorrowerBase):
    pass

class BorrowerResponse(BorrowerBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal["active", "inactive"]
    created_at: datetime
    updated_at: datetime

# Application Schemas
class ApplicationBase(BaseModel):
    borrower_id: str
    loan_type: Literal["personal", "auto", "heloc", "student", "business"]
    amount: Decimal = Field(ge=1000)
    term_months: int = Field(ge=12, le=360)
    purpose: str = Field(max_length=500)
    vehicle_year: Optional[int] = Field(None, ge=1990)
    vehicle_make: Optional[str] = Field(None, max_length=50)
    vehicle_model: Optional[str] = Field(None, max_length=50)
    vehicle_vin: Optional[str] = Field(None, max_length=17)
    property_address: Optional[str] = Field(None, max_length=500)
    property_value: Optional[Decimal] = Field(None, ge=0)
    business_name: Optional[str] = Field(None, max_length=200)
    business_type: Optional[str] = Field(None, max_length=100)

class ApplicationRequest(ApplicationBase):
    pass

class ApplicationResponse(ApplicationBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_number: str
    status: Literal["draft", "submitted", "under_review", "approved", "rejected", "funded"]
    assigned_officer_id: Optional[str] = None
    approval_tier: Optional[int] = Field(None, ge=1, le=4)
    interest_rate: Optional[Decimal] = Field(None, ge=0)
    monthly_payment: Optional[Decimal] = Field(None, ge=0)
    created_at: datetime
    updated_at: datetime
    submitted_at: Optional[datetime] = None

# Document Schemas
class DocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_id: str
    document_type: Literal["income_verification", "bank_statement", "tax_return", "employment_letter", "identity", "other"]
    filename: str
    file_size: int
    mime_type: str
    description: Optional[str] = Field(None, max_length=500)
    verification_status: Literal["pending", "verified", "rejected"]
    verification_notes: Optional[str] = None
    verified_by: Optional[str] = None
    verified_at: Optional[datetime] = None
    s3_key: str
    download_url: str
    created_at: datetime
    updated_at: datetime

# Loan Officer Schemas
class LoanOfficerBase(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    email: str = Field(max_length=255)
    phone: Optional[str] = Field(None, max_length=20)
    tier_level: int = Field(ge=1, le=4)
    max_loan_amount: Optional[Decimal] = Field(None, ge=0)
    specializations: Optional[List[Literal["personal", "auto", "heloc", "student", "business"]]] = None
    license_number: Optional[str] = Field(None, max_length=50)

class LoanOfficerRequest(LoanOfficerBase):
    pass

class LoanOfficerResponse(LoanOfficerBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    employee_id: str
    status: Literal["active", "inactive"]
    active_cases: int
    total_approved: Decimal
    created_at: datetime
    updated_at: datetime

# Status Update Schemas
class ApplicationStatusUpdate(BaseModel):
    status: Literal["draft", "submitted", "under_review", "approved", "rejected", "funded"]
    notes: Optional[str] = Field(None, max_length=1000)

class DocumentVerification(BaseModel):
    verification_status: Literal["verified", "rejected"]
    notes: Optional[str] = Field(None, max_length=1000)