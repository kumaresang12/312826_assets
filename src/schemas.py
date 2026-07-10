from datetime import date, datetime
from typing import Optional, Literal, List, Any
from pydantic import BaseModel, ConfigDict, Field

# Error Response Schema
class ErrorResponse(BaseModel):
    status_code: int = Field(example=422)
    error_type: str = Field(example="validation_error")
    message: str = Field(example="Invalid input")
    details: Optional[dict[str, Any]] = None

# User Schemas
class UserBase(BaseModel):
    email: str = Field(max_length=255)
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    phone: str = Field(max_length=20)
    date_of_birth: Optional[date] = None
    address: Optional[str] = None
    role: Literal['applicant', 'loan_officer', 'underwriter', 'compliance', 'operations', 'admin'] = 'applicant'
    status: Literal['active', 'inactive', 'suspended'] = 'active'

class UserRegistrationRequest(BaseModel):
    email: str = Field(max_length=255)
    password: str = Field(min_length=8, max_length=128)
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    phone: str = Field(max_length=20)
    date_of_birth: Optional[date] = None

class UserUpdateRequest(BaseModel):
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    phone: Optional[str] = Field(None, max_length=20)
    date_of_birth: Optional[date] = None
    address: Optional[str] = Field(None, max_length=500)

class UserResponse(UserBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

class LoginRequest(BaseModel):
    email: str
    password: str = Field(min_length=8)

class LoginResponse(BaseModel):
    access_token: str
    token_type: str = "Bearer"
    expires_in: int = 3600
    user: UserResponse

# Application Schemas
class ApplicationBase(BaseModel):
    loan_type: Literal['personal', 'home', 'auto', 'sme']
    amount: float = Field(ge=1000, le=10000000)
    purpose: str = Field(max_length=500)
    tenure_months: Optional[int] = Field(None, ge=6, le=360)
    monthly_income: Optional[float] = Field(None, ge=0)
    employment_type: Optional[Literal['salaried', 'self_employed', 'business', 'retired', 'unemployed']] = None
    company_name: Optional[str] = Field(None, max_length=200)

class ApplicationCreateRequest(ApplicationBase):
    pass

class ApplicationUpdateRequest(BaseModel):
    amount: Optional[float] = Field(None, ge=1000, le=10000000)
    purpose: Optional[str] = Field(None, max_length=500)
    tenure_months: Optional[int] = Field(None, ge=6, le=360)
    monthly_income: Optional[float] = Field(None, ge=0)
    employment_type: Optional[Literal['salaried', 'self_employed', 'business', 'retired', 'unemployed']] = None
    company_name: Optional[str] = Field(None, max_length=200)

class ApplicationResponse(ApplicationBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_number: str
    user_id: str
    status: Literal['draft', 'submitted', 'under_review', 'approved', 'rejected', 'disbursed']
    submitted_at: Optional[datetime] = None
    reviewed_at: Optional[datetime] = None
    reviewed_by: Optional[str] = None
    rejection_reason: Optional[str] = None
    created_at: datetime
    updated_at: datetime

class ApplicationListResponse(BaseModel):
    items: List[ApplicationResponse]
    total: int
    page: int
    page_size: int
    total_pages: int

# Document Schemas
class DocumentBase(BaseModel):
    application_id: str
    document_type: Literal['identity_proof', 'address_proof', 'income_proof', 'bank_statement', 'property_document', 'other']
    filename: str
    original_filename: str
    file_size: int
    mime_type: str
    description: Optional[str] = Field(None, max_length=500)
    status: Literal['uploaded', 'processing', 'verified', 'rejected'] = 'uploaded'
    verification_notes: Optional[str] = None

class DocumentResponse(DocumentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

class DocumentListResponse(BaseModel):
    items: List[DocumentResponse]

class DownloadUrlResponse(BaseModel):
    download_url: str
    expires_at: datetime