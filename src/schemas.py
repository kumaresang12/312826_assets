from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime, date

# Base Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# OTP Schemas
class SendOtpRequest(BaseModel):
    phone_number: str = Field(pattern=r"^\+[1-9]\d{1,14}$")

class SendOtpResponse(BaseModel):
    session_id: str
    expires_at: datetime

class VerifyOtpRequest(BaseModel):
    session_id: str
    otp_code: str = Field(pattern=r"^\d{6}$")

class VerifyOtpResponse(BaseModel):
    verified: bool
    verification_token: str

# Customer Schemas
class CustomerConsents(BaseModel):
    terms_of_service: bool
    privacy_policy: bool  
    data_processing: bool
    marketing: bool = False
    third_party_sharing: bool = False

class CustomerBase(BaseModel):
    first_name: str = Field(min_length=2, max_length=50, pattern=r"^[a-zA-Z\s\-']{2,50}$")
    last_name: str = Field(min_length=2, max_length=50, pattern=r"^[a-zA-Z\s\-']{2,50}$")
    email: str = Field(max_length=255)
    street_address: Optional[str] = Field(None, max_length=100)
    city: Optional[str] = Field(None, min_length=2, max_length=50)
    state_province: Optional[str] = Field(None, min_length=2, max_length=3)
    postal_code: Optional[str] = Field(None, max_length=20)
    country: Optional[str] = Field(None, min_length=2, max_length=2)
    date_of_birth: Optional[date] = None
    company_name: Optional[str] = Field(None, max_length=100)
    job_title: Optional[str] = Field(None, max_length=50)

class CustomerCreate(CustomerBase):
    verification_token: str
    password: str = Field(min_length=12, max_length=128)
    consents: CustomerConsents

class CustomerUpdate(BaseModel):
    first_name: Optional[str] = Field(None, min_length=2, max_length=50, pattern=r"^[a-zA-Z\s\-']{2,50}$")
    last_name: Optional[str] = Field(None, min_length=2, max_length=50, pattern=r"^[a-zA-Z\s\-']{2,50}$")
    street_address: Optional[str] = Field(None, max_length=100)
    city: Optional[str] = Field(None, min_length=2, max_length=50)
    state_province: Optional[str] = Field(None, min_length=2, max_length=3)
    postal_code: Optional[str] = Field(None, max_length=20)
    country: Optional[str] = Field(None, min_length=2, max_length=2)
    date_of_birth: Optional[date] = None
    company_name: Optional[str] = Field(None, max_length=100)
    job_title: Optional[str] = Field(None, max_length=50)
    status: Optional[Literal["active", "suspended"]] = None

class CustomerResponse(CustomerBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    customer_id: str
    phone_number: str
    status: Literal["active", "pending", "suspended"]
    email_verified: bool
    email_verified_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

class CustomerExportResponse(BaseModel):
    customer_data: CustomerResponse
    consents: List['GdprConsentResponse']
    audit_logs: List['AuditLogResponse']
    export_timestamp: datetime
    export_format: Literal["json", "csv"]

class EmailVerificationRequest(BaseModel):
    verification_token: str

class EmailVerificationResponse(BaseModel):
    email_verified: bool
    verified_at: datetime

# GDPR Consent Schemas
class GdprConsentBase(BaseModel):
    customer_id: str
    consent_type: Literal["terms_of_service", "privacy_policy", "data_processing", "marketing", "third_party_sharing"]
    status: Literal["granted", "withdrawn"]
    version: str

class GdprConsentUpdateRequest(BaseModel):
    status: Literal["granted", "withdrawn"]
    version: Optional[str] = None

class GdprConsentResponse(GdprConsentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    granted_at: Optional[datetime] = None
    withdrawn_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

# Audit Log Schemas
class AuditLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    customer_id: Optional[str] = None
    action: Literal["create", "read", "update", "delete", "export", "consent_change"]
    resource_type: str
    resource_id: Optional[str] = None
    user_agent: Optional[str] = None
    ip_address: Optional[str] = None
    details: Optional[dict[str, Any]] = None
    created_at: datetime