from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, Literal
from datetime import datetime, date

# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None

# Customer Schemas
class CustomerBase(BaseModel):
    first_name: str = Field(max_length=50)
    last_name: str = Field(max_length=50)
    email: str = Field(max_length=100)
    phone_number: str = Field(pattern=r"^\+[1-9]\d{1,14}$")
    date_of_birth: Optional[date] = None
    address: Optional[str] = Field(None, max_length=200)
    city: Optional[str] = Field(None, max_length=50)
    state: Optional[str] = Field(None, max_length=50)
    postal_code: Optional[str] = Field(None, max_length=20)
    country: Optional[str] = Field(None, max_length=50)

class CustomerCreateRequest(CustomerBase):
    password: str = Field(min_length=12, max_length=128)

class CustomerUpdateRequest(BaseModel):
    first_name: Optional[str] = Field(None, max_length=50)
    last_name: Optional[str] = Field(None, max_length=50)
    email: Optional[str] = Field(None, max_length=100)
    phone_number: Optional[str] = Field(None, pattern=r"^\+[1-9]\d{1,14}$")
    date_of_birth: Optional[date] = None
    address: Optional[str] = Field(None, max_length=200)
    city: Optional[str] = Field(None, max_length=50)
    state: Optional[str] = Field(None, max_length=50)
    postal_code: Optional[str] = Field(None, max_length=20)
    country: Optional[str] = Field(None, max_length=50)

class CustomerResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    customer_id: str
    first_name: str
    last_name: str
    email: str
    phone_number: str
    status: Literal['pending', 'verified', 'suspended']
    date_of_birth: Optional[date] = None
    address: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    postal_code: Optional[str] = None
    country: Optional[str] = None
    verified_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

# Customer Status Update
class CustomerStatusUpdate(BaseModel):
    status: Literal['pending', 'verified', 'suspended']
    reason: Optional[str] = Field(None, max_length=500)

# OTP Schemas
class SendOTPRequest(BaseModel):
    phone_number: str = Field(pattern=r"^\+[1-9]\d{1,14}$")
    customer_id: str = Field(description="UUID format")

class SendOTPResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    session_id: str
    expires_at: datetime
    attempts_remaining: int = Field(ge=0)
    resend_available_at: datetime

class VerifyOTPRequest(BaseModel):
    session_id: str = Field(description="UUID format")
    otp_code: str = Field(pattern=r"^\d{6}$")

class VerifyOTPResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    verified: bool
    customer_id: str

class ResendOTPRequest(BaseModel):
    session_id: str = Field(description="UUID format")

class ResendOTPResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    resent: bool
    resends_remaining: int = Field(ge=0)
    resend_available_at: datetime

# Settings Schemas
class SettingsUpdateRequest(BaseModel):
    otp_expiry_minutes: Optional[int] = Field(None, ge=1, le=60)
    otp_max_attempts: Optional[int] = Field(None, ge=1, le=10)
    otp_resend_cooldown_seconds: Optional[int] = Field(None, ge=10, le=300)
    otp_max_resends: Optional[int] = Field(None, ge=1, le=10)
    welcome_email_enabled: Optional[bool] = None
    welcome_sms_enabled: Optional[bool] = None
    crm_integration_enabled: Optional[bool] = None

class SettingsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    otp_expiry_minutes: int
    otp_max_attempts: int
    otp_resend_cooldown_seconds: int
    otp_max_resends: int
    welcome_email_enabled: bool
    welcome_sms_enabled: bool
    crm_integration_enabled: bool
    created_at: datetime
    updated_at: datetime

# Dashboard Stats
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_customers: int
    verified_customers: int
    pending_customers: int
    suspended_customers: int
    registrations_today: int
    registrations_this_week: int
    verification_rate: float
    avg_verification_time: int

# Pagination Response
class CustomerListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    customers: list[CustomerResponse]
    total: int
    page: int
    page_size: int
    total_pages: int