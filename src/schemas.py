from pydantic import BaseModel, Field, ConfigDict, field_validator
from typing import Optional, List, Literal, Any
from datetime import datetime, date
import re

# Base schemas
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None

# Auth schemas
class UserRegistrationRequest(BaseModel):
    email: str = Field(..., max_length=255)
    password: str = Field(..., min_length=12, max_length=128)
    full_name: str = Field(..., min_length=2, max_length=100)
    date_of_birth: date
    phone_number: Optional[str] = Field(None, max_length=20)
    program_interest: Optional[str] = None

    @field_validator('email')
    @classmethod
    def validate_email(cls, v):
        email_regex = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
        if not re.match(email_regex, v):
            raise ValueError('Invalid email format')
        return v.lower()

    @field_validator('phone_number')
    @classmethod
    def validate_phone(cls, v):
        if v is None:
            return v
        # Simple E.164 format validation
        if not re.match(r'^\+[1-9]\d{1,14}$', v):
            raise ValueError('Phone number must be in E.164 format (e.g., +1234567890)')
        return v

class LoginRequest(BaseModel):
    email: str
    password: str

class EmailVerificationRequest(BaseModel):
    token: str

class ResendVerificationRequest(BaseModel):
    email: str

class PasswordResetRequest(BaseModel):
    email: str

class PasswordResetConfirmRequest(BaseModel):
    token: str
    password: str = Field(..., min_length=12, max_length=128)

class UserUpdateRequest(BaseModel):
    full_name: Optional[str] = Field(None, min_length=2, max_length=100)
    phone_number: Optional[str] = Field(None, max_length=20)
    program_interest: Optional[str] = None

    @field_validator('phone_number')
    @classmethod
    def validate_phone(cls, v):
        if v is None:
            return v
        if not re.match(r'^\+[1-9]\d{1,14}$', v):
            raise ValueError('Phone number must be in E.164 format')
        return v

class PhoneOTPRequest(BaseModel):
    phone_number: str = Field(..., max_length=20)
    method: Literal['sms', 'voice']

    @field_validator('phone_number')
    @classmethod
    def validate_phone(cls, v):
        if not re.match(r'^\+[1-9]\d{1,14}$', v):
            raise ValueError('Phone number must be in E.164 format')
        return v

class PhoneOTPVerificationRequest(BaseModel):
    phone_number: str = Field(..., max_length=20)
    otp_code: str = Field(..., min_length=6, max_length=6)

    @field_validator('otp_code')
    @classmethod
    def validate_otp(cls, v):
        if not v.isdigit():
            raise ValueError('OTP code must be 6 digits')
        return v

# Response schemas
class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    email: str
    full_name: str
    date_of_birth: date
    phone_number: Optional[str] = None
    student_id: Optional[str] = None
    program_interest: Optional[str] = None
    email_verified: bool
    phone_verified: bool
    profile_complete: bool
    access_tier: int = Field(..., ge=0, le=2)
    created_at: datetime
    updated_at: datetime

class LoginResponse(BaseModel):
    token: str
    user: UserResponse
    expires_in: int

class VerificationResponse(BaseModel):
    success: bool
    message: str
    new_tier: Optional[int] = None

class MessageResponse(BaseModel):
    message: str

class OTPResponse(BaseModel):
    message: str
    expires_in: int
    attempts_remaining: int

class ProgramResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    name: str
    description: str
    category: Literal['undergraduate', 'graduate', 'certificate', 'continuing_education']
    duration_months: int = Field(..., ge=1)
    active: bool

class ProgressResponse(BaseModel):
    completion_percentage: int = Field(..., ge=0, le=100)
    access_tier: int = Field(..., ge=0, le=2)
    steps: dict = Field(default_factory=lambda: {
        "email_verified": False,
        "phone_verified": False,
        "profile_complete": False,
        "student_id_assigned": False
    })
    next_steps: List[str] = Field(default_factory=list)

class DashboardStatsResponse(BaseModel):
    total_registrations: int = Field(..., ge=0)
    email_verified_count: int = Field(..., ge=0)
    phone_verified_count: int = Field(..., ge=0)
    profile_complete_count: int = Field(..., ge=0)
    completion_rates: dict = Field(default_factory=lambda: {
        "email_verification": 0.0,
        "phone_verification": 0.0,
        "profile_completion": 0.0
    })