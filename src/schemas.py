from datetime import date, datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict, field_validator
import re


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


class OnboardingStartRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class OnboardingSessionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    current_step: int = Field(ge=1, le=5)
    status: Literal["in_progress", "email_verified", "sms_verified", "completed", "locked"]
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    date_of_birth: Optional[str] = None
    email: Optional[str] = None
    mobile_number: Optional[str] = None
    address_line_1: Optional[str] = None
    city: Optional[str] = None
    postal_code: Optional[str] = None
    country: Optional[str] = None
    email_verified: bool = False
    sms_verified: bool = False
    email_otp_attempts: int = 0
    sms_otp_attempts: int = 0
    email_resend_count: int = 0
    sms_resend_count: int = 0
    locked_until: Optional[str] = None
    expires_at: str
    created_at: str
    updated_at: str


class OnboardingUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: Optional[str] = Field(default=None, min_length=2, max_length=50)
    last_name: Optional[str] = Field(default=None, min_length=2, max_length=50)
    date_of_birth: Optional[str] = None
    email: Optional[str] = Field(default=None, max_length=255)
    mobile_number: Optional[str] = None
    address_line_1: Optional[str] = Field(default=None, min_length=5, max_length=100)
    city: Optional[str] = Field(default=None, min_length=2, max_length=50)
    postal_code: Optional[str] = Field(default=None, max_length=20)
    country: Optional[str] = Field(default=None, min_length=2, max_length=2)

    @field_validator("first_name", "last_name")
    @classmethod
    def validate_name(cls, v):
        if v is not None and not re.match(r"^[a-zA-Z\s\-]+$", v):
            raise ValueError("Name must contain only letters, spaces, and hyphens")
        return v

    @field_validator("city")
    @classmethod
    def validate_city(cls, v):
        if v is not None and not re.match(r"^[a-zA-Z\s]+$", v):
            raise ValueError("City must contain only letters and spaces")
        return v

    @field_validator("email")
    @classmethod
    def validate_email(cls, v):
        if v is not None:
            email_pattern = r"^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$"
            if not re.match(email_pattern, v):
                raise ValueError("Invalid email format")
        return v

    @field_validator("mobile_number")
    @classmethod
    def validate_mobile(cls, v):
        if v is not None and not re.match(r"^\+[1-9]\d{9,14}$", v):
            raise ValueError("Mobile number must be in E.164 format")
        return v


class OtpSentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    message: str
    expires_at: str
    resend_available_at: str
    attempts_remaining: Optional[int] = None


class OtpVerifyRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    otp_code: str = Field(min_length=6, max_length=6)

    @field_validator("otp_code")
    @classmethod
    def validate_otp(cls, v):
        if not re.match(r"^[0-9]{6}$", v):
            raise ValueError("OTP must be 6 digits")
        return v


class OtpVerifyResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    verified: bool
    message: str
    attempts_remaining: Optional[int] = None


class CustomerProfileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    customer_id: str
    profile_reference: Optional[str] = None
    first_name: str
    last_name: str
    date_of_birth: Optional[str] = None
    email: str
    mobile_number: str
    address_line_1: Optional[str] = None
    city: Optional[str] = None
    postal_code: Optional[str] = None
    country: Optional[str] = None
    status: Literal["Active", "Inactive", "Locked"]
    email_verified: bool = True
    sms_verified: bool = True
    id_generation_method: Optional[Literal["sequential", "alphanumeric"]] = None
    welcome_email_sent: bool = False
    welcome_sms_sent: bool = False
    onboarded_at: Optional[str] = None
    created_at: str
    updated_at: str


class CustomerListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[CustomerProfileResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class CustomerUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: Optional[str] = Field(default=None, min_length=2, max_length=50)
    last_name: Optional[str] = Field(default=None, min_length=2, max_length=50)
    address_line_1: Optional[str] = Field(default=None, min_length=5, max_length=100)
    city: Optional[str] = Field(default=None, min_length=2, max_length=50)
    postal_code: Optional[str] = Field(default=None, max_length=20)
    country: Optional[str] = Field(default=None, min_length=2, max_length=2)
    status: Optional[Literal["Active", "Inactive", "Locked"]] = None

    @field_validator("first_name", "last_name")
    @classmethod
    def validate_name(cls, v):
        if v is not None and not re.match(r"^[a-zA-Z\s\-]+$", v):
            raise ValueError("Name must contain only letters, spaces, and hyphens")
        return v

    @field_validator("city")
    @classmethod
    def validate_city(cls, v):
        if v is not None and not re.match(r"^[a-zA-Z\s]+$", v):
            raise ValueError("City must contain only letters and spaces")
        return v


class WelcomeMessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email_sent: bool
    sms_sent: bool
    message: Optional[str] = None


class SettingsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    id_generation_method: Literal["sequential", "alphanumeric"]
    id_prefix: str
    sequential_start: Optional[int] = None
    otp_expiry_minutes: int
    otp_max_attempts: int
    otp_resend_cooldown_seconds: int
    max_resends: Optional[int] = None
    account_lock_duration_minutes: int
    updated_at: Optional[str] = None


class SettingsUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id_generation_method: Optional[Literal["sequential", "alphanumeric"]] = None
    id_prefix: Optional[str] = Field(default=None, max_length=10)
    otp_expiry_minutes: Optional[int] = Field(default=None, ge=1, le=60)
    otp_max_attempts: Optional[int] = Field(default=None, ge=1, le=10)
    otp_resend_cooldown_seconds: Optional[int] = Field(default=None, ge=30, le=300)
    max_resends: Optional[int] = Field(default=None, ge=1, le=5)
    account_lock_duration_minutes: Optional[int] = Field(default=None, ge=1, le=1440)


class CountryItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    code: str = Field(min_length=2, max_length=2)
    name: str = Field(max_length=100)


class CountryListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[CountryItem]