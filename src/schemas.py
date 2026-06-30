"""Pydantic schemas for request/response validation."""
from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, ConfigDict, Field, field_validator
import re


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Message Response
class MessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    message: str


# Auth Schemas
class RegisterRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: str = Field(..., max_length=255)
    password: str = Field(..., min_length=12, max_length=128)
    confirm_password: str = Field(..., min_length=12, max_length=128)

    @field_validator('email')
    @classmethod
    def validate_email(cls, v: str) -> str:
        email_pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
        if not re.match(email_pattern, v):
            raise ValueError('Invalid email format')
        return v.lower()


class VerifyEmailRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: str = Field(..., max_length=255)
    otp_code: str = Field(..., min_length=6, max_length=6, pattern=r'^[0-9]{6}$')

    @field_validator('email')
    @classmethod
    def validate_email(cls, v: str) -> str:
        return v.lower()


class ResendOtpRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: str = Field(..., max_length=255)

    @field_validator('email')
    @classmethod
    def validate_email(cls, v: str) -> str:
        return v.lower()


class LoginRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: str = Field(..., max_length=255)
    password: str = Field(..., max_length=128)

    @field_validator('email')
    @classmethod
    def validate_email(cls, v: str) -> str:
        return v.lower()


class LogoutRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    session_token: str = Field(..., max_length=512)


class LoginResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    user_id: str
    session_token: str
    expires_at: datetime
    profile_id: Optional[str] = None
    profile_status: Optional[Literal['pending', 'complete', 'suspended']] = None


class VerificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    verified: bool
    user_id: str
    message: Optional[str] = None


# User Schemas
class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    status: Literal['pending_verification', 'verified', 'suspended']
    created_at: datetime
    verified_at: Optional[datetime] = None


# Profile Schemas
class CreateProfileRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    user_id: str
    first_name: str = Field(..., min_length=1, max_length=100)
    last_name: str = Field(..., min_length=1, max_length=100)
    date_of_birth: date
    phone_number: Optional[str] = Field(default=None, max_length=20)
    country: str = Field(..., max_length=100)
    region: Optional[str] = Field(default=None, max_length=100)


class UpdateProfileRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    last_name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    date_of_birth: Optional[date] = None
    phone_number: Optional[str] = Field(default=None, max_length=20)
    country: Optional[str] = Field(default=None, max_length=100)
    region: Optional[str] = Field(default=None, max_length=100)


class CompleteProfileRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    education_level: Literal['high_school', 'undergraduate', 'graduate', 'postgraduate', 'other']
    field_of_study: str = Field(..., max_length=200)
    school_name: Optional[str] = Field(default=None, max_length=200)
    grade_level: Optional[str] = Field(default=None, max_length=50)
    gpa: Optional[float] = Field(default=None, ge=0, le=5)
    learning_preferences: Optional[List[Literal['visual', 'auditory', 'reading', 'kinesthetic']]] = None
    email_notifications: bool = True
    sms_notifications: bool = False
    marketing_consent: bool = False
    terms_accepted: bool


class ProfileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    first_name: str
    last_name: str
    date_of_birth: date
    phone_number: Optional[str] = None
    country: str
    region: Optional[str] = None
    status: Literal['pending', 'complete', 'suspended']
    education_level: Optional[Literal['high_school', 'undergraduate', 'graduate', 'postgraduate', 'other']] = None
    field_of_study: Optional[str] = None
    terms_accepted: bool
    created_at: datetime
    updated_at: datetime


class ProfileListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProfileResponse]
    total: int
    page: int
    page_size: int


# Education Schemas
class EducationBackgroundResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    profile_id: str
    school_name: Optional[str] = None
    grade_level: Optional[str] = None
    gpa: Optional[float] = None
    program: Optional[str] = None
    education_level: Literal['high_school', 'undergraduate', 'graduate', 'postgraduate', 'other']
    field_of_study: str
    created_at: datetime
    updated_at: datetime


class UpdateEducationRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    school_name: Optional[str] = Field(default=None, max_length=200)
    grade_level: Optional[str] = Field(default=None, max_length=50)
    gpa: Optional[float] = Field(default=None, ge=0, le=5)
    program: Optional[str] = Field(default=None, max_length=200)
    education_level: Optional[Literal['high_school', 'undergraduate', 'graduate', 'postgraduate', 'other']] = None
    field_of_study: Optional[str] = Field(default=None, max_length=200)


# Notification Preferences Schemas
class NotificationPreferencesResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    profile_id: str
    email_notifications: bool
    sms_notifications: bool
    marketing_consent: bool
    created_at: datetime
    updated_at: datetime


class UpdatePreferencesRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email_notifications: Optional[bool] = None
    sms_notifications: Optional[bool] = None
    marketing_consent: Optional[bool] = None


# Dashboard Stats
class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_users: int
    verified_users: int
    complete_profiles: int
    pending_profiles: int
    registrations_today: Optional[int] = 0
    registrations_this_week: Optional[int] = 0