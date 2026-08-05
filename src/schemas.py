from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict, field_validator
import re


class Address(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    street: str = Field(..., max_length=255)
    city: str = Field(..., max_length=100)
    state: str = Field(..., max_length=10)
    postal_code: str = Field(..., max_length=20)
    country: str = Field(..., max_length=2, pattern=r"^[A-Z]{2}$")


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None
    request_id: Optional[str] = None
    timestamp: Optional[datetime] = None


# Partner Schemas
class PartnerBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    name: str = Field(..., max_length=200)
    contact_email: str = Field(..., max_length=255)
    contact_phone: Optional[str] = Field(None, max_length=20)
    welcome_message_channel: Literal["email", "sms", "none"] = "email"
    status: Literal["active", "inactive", "suspended"] = "active"
    rate_limit_per_minute: int = Field(100, ge=1, le=1000)


class PartnerCreate(PartnerBase):
    partner_code: str = Field(..., max_length=50, pattern=r"^[A-Z0-9_]+$")
    
    @field_validator("contact_email")
    @classmethod
    def validate_email(cls, v: str) -> str:
        email_pattern = r"^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$"
        if not re.match(email_pattern, v):
            raise ValueError("Invalid email format")
        return v


class PartnerUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    name: Optional[str] = Field(None, max_length=200)
    contact_email: Optional[str] = Field(None, max_length=255)
    contact_phone: Optional[str] = Field(None, max_length=20)
    welcome_message_channel: Optional[Literal["email", "sms", "none"]] = None
    status: Optional[Literal["active", "inactive", "suspended"]] = None
    rate_limit_per_minute: Optional[int] = Field(None, ge=1, le=1000)
    
    @field_validator("contact_email")
    @classmethod
    def validate_email(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return v
        email_pattern = r"^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$"
        if not re.match(email_pattern, v):
            raise ValueError("Invalid email format")
        return v


class PartnerResponse(PartnerBase):
    id: str
    partner_code: str
    customer_count: int = 0
    created_at: datetime
    updated_at: datetime


# Customer Schemas
class CustomerOnboardRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    partner_id: str
    partner_customer_id: Optional[str] = Field(None, max_length=100)
    first_name: str = Field(..., max_length=100)
    middle_name: Optional[str] = Field(None, max_length=100)
    last_name: str = Field(..., max_length=100)
    suffix: Optional[str] = Field(None, max_length=20)
    date_of_birth: date
    email: Optional[str] = Field(None, max_length=255)
    phone: Optional[str] = Field(None, max_length=20)
    email_verified: bool = False
    phone_verified: bool = False
    verification_date: Optional[datetime] = None
    address: Address
    preferred_language: str = Field("en", max_length=10)
    marketing_opt_in: bool = False
    
    @field_validator("email")
    @classmethod
    def validate_email(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return v
        email_pattern = r"^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$"
        if not re.match(email_pattern, v):
            raise ValueError("Invalid email format")
        return v


class CustomerOnboardResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    master_customer_id: str
    verification_status: Literal["fully_verified", "email_only", "phone_only", "unverified"]
    welcome_message_sent: bool
    welcome_message_channel: Optional[Literal["email", "sms", "none"]] = None
    created_at: datetime


class CustomerUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    first_name: Optional[str] = Field(None, max_length=100)
    middle_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    suffix: Optional[str] = Field(None, max_length=20)
    email: Optional[str] = Field(None, max_length=255)
    phone: Optional[str] = Field(None, max_length=20)
    email_verified: Optional[bool] = None
    phone_verified: Optional[bool] = None
    address: Optional[Address] = None
    preferred_language: Optional[str] = Field(None, max_length=10)
    marketing_opt_in: Optional[bool] = None
    
    @field_validator("email")
    @classmethod
    def validate_email(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return v
        email_pattern = r"^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$"
        if not re.match(email_pattern, v):
            raise ValueError("Invalid email format")
        return v


class CustomerResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    master_customer_id: str
    partner_id: str
    partner_name: str
    partner_customer_id: Optional[str] = None
    first_name: str
    middle_name: Optional[str] = None
    last_name: str
    suffix: Optional[str] = None
    date_of_birth: date
    email: Optional[str] = None
    phone: Optional[str] = None
    email_verified: bool
    phone_verified: bool
    verification_status: Literal["fully_verified", "email_only", "phone_only", "unverified"]
    address: Address
    preferred_language: str
    marketing_opt_in: bool
    created_at: datetime
    updated_at: datetime


# Webhook Schemas
class WebhookCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    partner_id: str
    url: str = Field(..., max_length=500)
    event_types: List[Literal["customer.created", "customer.updated", "customer.verification_status_changed"]] = Field(..., min_length=1)
    secret_key: Optional[str] = Field(None, max_length=255)
    is_active: bool = True


class WebhookUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    url: Optional[str] = Field(None, max_length=500)
    event_types: Optional[List[Literal["customer.created", "customer.updated", "customer.verification_status_changed"]]] = Field(None, min_length=1)
    secret_key: Optional[str] = Field(None, max_length=255)
    is_active: Optional[bool] = None


class WebhookResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    partner_id: str
    partner_name: str
    url: str
    event_types: List[Literal["customer.created", "customer.updated", "customer.verification_status_changed"]]
    is_active: bool
    last_triggered_at: Optional[datetime] = None
    success_count: int = 0
    failure_count: int = 0
    created_at: datetime
    updated_at: datetime


class WebhookTestResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    success: bool
    response_code: Optional[int] = None
    response_time_ms: Optional[int] = None
    message: str


# Dashboard Schemas
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    total_customers: int
    customers_today: int
    total_partners: int
    active_partners: int
    fully_verified_customers: int
    pending_verification_customers: int
    webhooks_delivered_today: int
    webhook_failure_rate: float


# Pagination Schemas
class PaginatedPartnerResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    items: List[PartnerResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedCustomerResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    items: List[CustomerResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedWebhookResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    items: List[WebhookResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class HealthResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    status: str
    timestamp: datetime