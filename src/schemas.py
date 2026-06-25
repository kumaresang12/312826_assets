from datetime import datetime, date
from typing import Optional, List, Any, Literal
from pydantic import BaseModel, Field, ConfigDict, EmailStr, field_validator
import re


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


class ValidationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    is_valid: bool
    message: Optional[str] = None
    field: Optional[str] = None


# Profile Schemas
class ProfileBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: str = Field(..., min_length=1, max_length=50)
    last_name: str = Field(..., min_length=1, max_length=50)
    email: str = Field(..., max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    date_of_birth: date
    address_line1: Optional[str] = Field(default=None, max_length=100)
    address_line2: Optional[str] = Field(default=None, max_length=100)
    city: Optional[str] = Field(default=None, max_length=50)
    state: Optional[str] = Field(default=None, max_length=50)
    postal_code: Optional[str] = Field(default=None, max_length=20)
    country: str = Field(default="US", max_length=2)

    @field_validator('email')
    @classmethod
    def validate_email(cls, v: str) -> str:
        email_pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
        if not re.match(email_pattern, v):
            raise ValueError('Invalid email format')
        return v

    @field_validator('phone')
    @classmethod
    def validate_phone(cls, v: Optional[str]) -> Optional[str]:
        if v is not None:
            phone_pattern = r'^\+?[1-9]\d{1,14}$'
            if not re.match(phone_pattern, v):
                raise ValueError('Phone must be in E.164 format')
        return v

    @field_validator('date_of_birth')
    @classmethod
    def validate_dob(cls, v: date) -> date:
        if v > date.today():
            raise ValueError('Date of birth must be in the past')
        return v


class ProfileCreateRequest(ProfileBase):
    pass


class ProfileUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: Optional[str] = Field(default=None, min_length=1, max_length=50)
    last_name: Optional[str] = Field(default=None, min_length=1, max_length=50)
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    date_of_birth: Optional[date] = None
    address_line1: Optional[str] = Field(default=None, max_length=100)
    address_line2: Optional[str] = Field(default=None, max_length=100)
    city: Optional[str] = Field(default=None, max_length=50)
    state: Optional[str] = Field(default=None, max_length=50)
    postal_code: Optional[str] = Field(default=None, max_length=20)
    country: Optional[str] = Field(default=None, max_length=2)
    status: Optional[Literal['active', 'inactive', 'pending']] = None

    @field_validator('email')
    @classmethod
    def validate_email(cls, v: Optional[str]) -> Optional[str]:
        if v is not None:
            email_pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
            if not re.match(email_pattern, v):
                raise ValueError('Invalid email format')
        return v

    @field_validator('phone')
    @classmethod
    def validate_phone(cls, v: Optional[str]) -> Optional[str]:
        if v is not None:
            phone_pattern = r'^\+?[1-9]\d{1,14}$'
            if not re.match(phone_pattern, v):
                raise ValueError('Phone must be in E.164 format')
        return v

    @field_validator('date_of_birth')
    @classmethod
    def validate_dob(cls, v: Optional[date]) -> Optional[date]:
        if v is not None and v > date.today():
            raise ValueError('Date of birth must be in the past')
        return v


class ProfileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    first_name: str
    last_name: str
    email: str
    phone: Optional[str] = None
    date_of_birth: date
    address_line1: Optional[str] = None
    address_line2: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    postal_code: Optional[str] = None
    country: str
    status: Literal['active', 'inactive', 'pending']
    beneficiary_count: Optional[int] = 0
    created_at: datetime
    updated_at: datetime


class ProfileListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProfileResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Beneficiary Schemas
class BeneficiaryBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: str = Field(..., min_length=1, max_length=50)
    last_name: str = Field(..., min_length=1, max_length=50)
    relationship: Literal['spouse', 'child', 'parent', 'sibling', 'other']
    percentage: float = Field(..., ge=0.01, le=100)
    date_of_birth: Optional[date] = None
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)


class BeneficiaryCreateRequest(BeneficiaryBase):
    profile_id: str


class BeneficiaryUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: Optional[str] = Field(default=None, min_length=1, max_length=50)
    last_name: Optional[str] = Field(default=None, min_length=1, max_length=50)
    relationship: Optional[Literal['spouse', 'child', 'parent', 'sibling', 'other']] = None
    percentage: Optional[float] = Field(default=None, ge=0.01, le=100)
    date_of_birth: Optional[date] = None
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)


class BeneficiaryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    profile_id: str
    first_name: str
    last_name: str
    relationship: Literal['spouse', 'child', 'parent', 'sibling', 'other']
    percentage: float
    date_of_birth: Optional[date] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class BeneficiaryListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[BeneficiaryResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Workflow Submission Schemas
class WorkflowSubmissionCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    profile_id: str
    workflow_type: Literal['profile_update', 'beneficiary_management', 'user_registration']
    form_data: dict[str, Any]


class WorkflowSubmissionStatusUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Literal['pending', 'completed', 'failed', 'cancelled']
    error_message: Optional[str] = Field(default=None, max_length=1000)


class WorkflowSubmissionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    submission_number: str
    profile_id: str
    workflow_type: Literal['profile_update', 'beneficiary_management', 'user_registration']
    status: Literal['pending', 'completed', 'failed', 'cancelled']
    form_data: dict[str, Any]
    error_message: Optional[str] = None
    submitted_at: datetime
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class WorkflowSubmissionListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[WorkflowSubmissionResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Validation Request Schemas
class EmailValidationRequest(BaseModel):
    email: str = Field(..., max_length=255)


class PhoneValidationRequest(BaseModel):
    phone: str = Field(..., max_length=20)