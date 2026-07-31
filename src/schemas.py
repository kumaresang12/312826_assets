from datetime import datetime, date
from typing import Optional, List, Any, Literal
from pydantic import BaseModel, ConfigDict, Field, field_validator
import re


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Student Schemas
class RegisterRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: str = Field(..., max_length=254)
    password: str = Field(..., min_length=8, max_length=128)
    confirm_password: str = Field(..., min_length=8, max_length=128)
    terms_accepted: bool

    @field_validator('email')
    @classmethod
    def validate_email(cls, v: str) -> str:
        email_pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
        if not re.match(email_pattern, v):
            raise ValueError('Invalid email format')
        return v.lower()

    @field_validator('password')
    @classmethod
    def validate_password(cls, v: str) -> str:
        if not re.search(r'[A-Z]', v):
            raise ValueError('Password must contain at least one uppercase letter')
        if not re.search(r'[a-z]', v):
            raise ValueError('Password must contain at least one lowercase letter')
        if not re.search(r'\d', v):
            raise ValueError('Password must contain at least one digit')
        if not re.search(r'[!@#$%^&*(),.?":{}|<>]', v):
            raise ValueError('Password must contain at least one special character')
        return v


class RegisterResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    status: Literal['pending', 'verified', 'suspended']
    message: str
    created_at: datetime


class VerifyResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    message: str
    email: str
    verified_at: datetime


class ResendVerificationRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: str = Field(..., max_length=254)

    @field_validator('email')
    @classmethod
    def validate_email(cls, v: str) -> str:
        email_pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
        if not re.match(email_pattern, v):
            raise ValueError('Invalid email format')
        return v.lower()


class ResendVerificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    message: str
    email: str


class StudentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    phone: Optional[str] = None
    date_of_birth: Optional[str] = None
    status: Literal['pending', 'verified', 'suspended']
    created_at: datetime
    updated_at: datetime
    verified_at: Optional[datetime] = None


class UpdateStudentRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    phone: Optional[str] = Field(default=None, max_length=20)
    date_of_birth: Optional[str] = None


class StudentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[StudentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Program Schemas
class ProgramBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=200)
    code: str = Field(..., max_length=20)
    description: Optional[str] = Field(default=None, max_length=2000)
    department: str = Field(..., max_length=100)
    degree_type: Literal['bachelor', 'master', 'doctorate', 'certificate']
    duration_months: int = Field(..., ge=1, le=120)
    credits_required: int = Field(..., ge=1, le=500)
    is_active: bool = True


class CreateProgramRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=200)
    code: str = Field(..., max_length=20)
    description: Optional[str] = Field(default=None, max_length=2000)
    department: str = Field(..., max_length=100)
    degree_type: Literal['bachelor', 'master', 'doctorate', 'certificate']
    duration_months: int = Field(..., ge=1, le=120)
    credits_required: int = Field(..., ge=1, le=500)
    is_active: bool = True


class UpdateProgramRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    department: Optional[str] = Field(default=None, max_length=100)
    degree_type: Optional[Literal['bachelor', 'master', 'doctorate', 'certificate']] = None
    duration_months: Optional[int] = Field(default=None, ge=1, le=120)
    credits_required: Optional[int] = Field(default=None, ge=1, le=500)
    is_active: Optional[bool] = None


class ProgramResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    code: str
    description: Optional[str] = None
    department: str
    degree_type: Literal['bachelor', 'master', 'doctorate', 'certificate']
    duration_months: int
    credits_required: int
    is_active: bool
    created_at: datetime
    updated_at: datetime


class ProgramListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProgramResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Enrollment Schemas
class CreateEnrollmentRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    student_id: str
    program_id: str
    notes: Optional[str] = Field(default=None, max_length=1000)


class UpdateEnrollmentRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Optional[Literal['pending', 'active', 'completed', 'withdrawn']] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    notes: Optional[str] = Field(default=None, max_length=1000)


class EnrollmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    program_id: str
    student_email: str
    program_name: str
    status: Literal['pending', 'active', 'completed', 'withdrawn']
    enrolled_at: datetime
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class EnrollmentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[EnrollmentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int