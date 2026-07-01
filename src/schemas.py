from datetime import datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict, field_validator, EmailStr
import re


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


class RegisterRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: EmailStr = Field(..., max_length=255)
    password: str = Field(..., min_length=8, max_length=128)
    first_name: str = Field(..., min_length=2, max_length=50)
    last_name: str = Field(..., min_length=2, max_length=50)
    phone: Optional[str] = Field(default=None, min_length=10, max_length=15)
    student_id: str = Field(..., min_length=5, max_length=20)

    @field_validator('password')
    @classmethod
    def validate_password(cls, v: str) -> str:
        if not re.match(r'^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$', v):
            raise ValueError('Password must contain at least 1 uppercase, 1 lowercase, and 1 number')
        return v


class RegisterResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    message: str


class VerifyEmailRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    token: str = Field(..., min_length=32, max_length=128)


class VerifyEmailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    message: str
    verified: bool


class ResendVerificationRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: EmailStr = Field(..., max_length=255)


class LoginRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: EmailStr = Field(..., max_length=255)
    password: str = Field(..., min_length=8, max_length=128)


class StudentProfile(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    first_name: str
    last_name: str
    phone: Optional[str] = None
    student_id: str
    email_verified: bool
    account_status: Literal['active', 'locked', 'pending_verification']
    created_at: datetime
    updated_at: datetime


class LoginResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    message: str
    student: StudentProfile


class MessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    message: str


class SessionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    authenticated: bool
    student: StudentProfile
    expires_at: Optional[datetime] = None


class UpdateProfileRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: Optional[str] = Field(default=None, min_length=2, max_length=50)
    last_name: Optional[str] = Field(default=None, min_length=2, max_length=50)
    phone: Optional[str] = Field(default=None, min_length=10, max_length=15)
    student_id: Optional[str] = Field(default=None, min_length=5, max_length=20)


class ProfileExistsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    exists: bool


class ChangePasswordRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    current_password: str = Field(..., min_length=8, max_length=128)
    new_password: str = Field(..., min_length=8, max_length=128)

    @field_validator('new_password')
    @classmethod
    def validate_new_password(cls, v: str) -> str:
        if not re.match(r'^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$', v):
            raise ValueError('Password must contain at least 1 uppercase, 1 lowercase, and 1 number')
        return v


class LoginAttempt(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    ip_address: str
    user_agent: Optional[str] = None
    success: bool
    failure_reason: Optional[Literal['invalid_credentials', 'account_locked', 'email_not_verified']] = None
    attempted_at: datetime


class LoginHistoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[LoginAttempt]
    total: int
    page: int
    page_size: int


class HealthResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: str
    timestamp: datetime