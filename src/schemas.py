from datetime import datetime, date
from typing import Optional, Literal, Any
from pydantic import BaseModel, Field, ConfigDict, field_validator, EmailStr
import re


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


class RegistrationCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=2, max_length=100)
    email: str = Field(..., max_length=254)
    phone: str = Field(..., min_length=10, max_length=15)
    date_of_birth: date
    consent_given: bool

    @field_validator("name")
    @classmethod
    def validate_name(cls, v: str) -> str:
        if not re.match(r"^[a-zA-Z\s\-']+$", v):
            raise ValueError("Name must contain only letters, spaces, hyphens, and apostrophes")
        return v

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: str) -> str:
        email_pattern = r"^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$"
        if not re.match(email_pattern, v):
            raise ValueError("Invalid email format")
        return v

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, v: str) -> str:
        if not re.match(r"^\+?[0-9]{10,15}$", v):
            raise ValueError("Phone must be in E.164 format (10-15 digits, optional leading +)")
        return v

    @field_validator("date_of_birth")
    @classmethod
    def validate_date_of_birth(cls, v: date) -> date:
        today = date.today()
        age = today.year - v.year - ((today.month, today.day) < (v.month, v.day))
        if age < 13:
            raise ValueError("Must be at least 13 years old")
        if age > 120:
            raise ValueError("Age cannot exceed 120 years")
        return v

    @field_validator("consent_given")
    @classmethod
    def validate_consent(cls, v: bool) -> bool:
        if not v:
            raise ValueError("Consent must be given to register")
        return v


class RegistrationUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, min_length=2, max_length=100)
    email: Optional[str] = Field(default=None, max_length=254)
    phone: Optional[str] = Field(default=None, min_length=10, max_length=15)
    date_of_birth: Optional[date] = None

    @field_validator("name")
    @classmethod
    def validate_name(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and not re.match(r"^[a-zA-Z\s\-']+$", v):
            raise ValueError("Name must contain only letters, spaces, hyphens, and apostrophes")
        return v

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: Optional[str]) -> Optional[str]:
        if v is not None:
            email_pattern = r"^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$"
            if not re.match(email_pattern, v):
                raise ValueError("Invalid email format")
        return v

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and not re.match(r"^\+?[0-9]{10,15}$", v):
            raise ValueError("Phone must be in E.164 format (10-15 digits, optional leading +)")
        return v

    @field_validator("date_of_birth")
    @classmethod
    def validate_date_of_birth(cls, v: Optional[date]) -> Optional[date]:
        if v is not None:
            today = date.today()
            age = today.year - v.year - ((today.month, today.day) < (v.month, v.day))
            if age < 13:
                raise ValueError("Must be at least 13 years old")
            if age > 120:
                raise ValueError("Age cannot exceed 120 years")
        return v


class RegistrationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    phone: str
    date_of_birth: date
    consent_given: bool
    status: Literal["pending", "verified", "rejected"]
    rejection_reason: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class RegistrationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[RegistrationResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class AuditLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    registration_id: Optional[str] = None
    action: Literal["created", "updated", "deleted", "verified", "rejected"]
    changes: Optional[dict[str, Any]] = None
    ip_address: str
    user_agent: str
    created_at: datetime


class AuditLogListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[AuditLogResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_registrations: int
    pending_count: int
    verified_count: int
    rejected_count: int
    registrations_today: int
    registrations_this_week: int


class EmailAvailabilityResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    available: bool
    email: str


class PhoneAvailabilityResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    available: bool
    phone: str


class RejectRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    reason: str = Field(..., max_length=500)


class HealthResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: str
    timestamp: datetime