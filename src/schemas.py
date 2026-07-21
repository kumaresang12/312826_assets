from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime

# Error Response Schema
class ErrorResponse(BaseModel):
    status_code: int = Field(..., example=422)
    error_type: str = Field(..., example="validation_error")
    message: str = Field(..., example="Invalid input")
    details: Optional[dict[str, Any]] = None

# Customer Schemas
class CustomerBase(BaseModel):
    email: str = Field(..., max_length=254)
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    phone: Optional[str] = Field(None, max_length=20)
    gdpr_consent: bool
    gdpr_consent_version: str = Field(default="v1.0", max_length=10)
    marketing_consent: bool = Field(default=False)
    ccpa_opt_out: bool = Field(default=False)
    registration_source: str = Field(default="web", max_length=50)

class CustomerCreateRequest(CustomerBase):
    password: str = Field(..., min_length=12, max_length=128)

class CustomerUpdateRequest(BaseModel):
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    phone: Optional[str] = Field(None, max_length=20)
    account_status: Optional[Literal["pending", "active", "suspended", "deleted"]] = None
    marketing_consent: Optional[bool] = None
    ccpa_opt_out: Optional[bool] = None

class CustomerResponse(CustomerBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email_verified: bool
    email_verified_at: Optional[datetime] = None
    account_status: Literal["pending", "active", "suspended", "deleted"]
    is_active: bool
    risk_score: int = Field(..., ge=0, le=100)
    risk_flags: Optional[dict[str, Any]] = None
    gdpr_consent_timestamp: Optional[datetime] = None
    registration_ip_address: Optional[str] = None
    user_agent: Optional[str] = None
    created_at: datetime
    updated_at: datetime

# Email Verification Schemas
class VerifyEmailRequest(BaseModel):
    token: str = Field(..., min_length=1)
    email: str = Field(..., max_length=254)

class VerifyEmailResponse(BaseModel):
    message: str
    customer: CustomerResponse

class ResendVerificationRequest(BaseModel):
    email: str = Field(..., max_length=254)

class ResendVerificationResponse(BaseModel):
    message: str

# Notification Schemas
class NotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    customer_id: str
    customer_email: str
    notification_type: Literal["verification_email", "welcome_email", "marketing_email"]
    channel: Literal["smtp", "sendgrid", "mailchimp"]
    status: Literal["pending", "sent", "failed", "queued"]
    subject: Optional[str] = None
    template_id: Optional[str] = None
    error_message: Optional[str] = None
    retry_count: int = Field(..., ge=0)
    sent_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

# Audit Log Schemas
class AuditLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    customer_id: Optional[str] = None
    customer_email: Optional[str] = None
    action_type: Literal["registration", "verification", "profile_update", "consent_change", "login", "password_reset"]
    description: str
    ip_address: Optional[str] = None
    user_agent: Optional[str] = None
    metadata: Optional[dict[str, Any]] = None
    created_at: datetime