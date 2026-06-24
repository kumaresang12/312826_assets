from datetime import datetime, date
from typing import Optional, Any, Literal
from pydantic import BaseModel, ConfigDict, Field, field_validator
import re


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Student Schemas
class StudentRegistrationRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: str = Field(..., max_length=255)
    first_name: str = Field(..., min_length=2, max_length=50)
    last_name: str = Field(..., min_length=2, max_length=50)
    phone: str = Field(..., max_length=20)
    employee_id: str = Field(..., max_length=50)
    department: Literal["Retail", "HR", "Logistics", "Finance", "IT", "Marketing", "Operations"]
    password: str = Field(..., min_length=8, max_length=128)
    manager_email: Optional[str] = Field(default=None, max_length=255)
    start_date: Optional[date] = None
    terms_accepted: bool
    privacy_accepted: bool

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: str) -> str:
        email_pattern = r"^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$"
        if not re.match(email_pattern, v):
            raise ValueError("Invalid email format")
        return v.lower()

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, v: str) -> str:
        phone_pattern = r"^\+[1-9]\d{1,14}$"
        if not re.match(phone_pattern, v):
            raise ValueError("Phone must be in E.164 format (e.g., +14155551234)")
        return v

    @field_validator("employee_id")
    @classmethod
    def validate_employee_id(cls, v: str) -> str:
        if not re.match(r"^[A-Za-z0-9]+$", v):
            raise ValueError("Employee ID must be alphanumeric")
        return v.upper()

    @field_validator("password")
    @classmethod
    def validate_password(cls, v: str) -> str:
        if not re.search(r"[A-Z]", v):
            raise ValueError("Password must contain at least one uppercase letter")
        if not re.search(r"[a-z]", v):
            raise ValueError("Password must contain at least one lowercase letter")
        if not re.search(r"\d", v):
            raise ValueError("Password must contain at least one number")
        if not re.search(r"[!@#$%^&*(),.?\":{}|<>]", v):
            raise ValueError("Password must contain at least one special character")
        return v

    @field_validator("manager_email")
    @classmethod
    def validate_manager_email(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return v
        email_pattern = r"^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$"
        if not re.match(email_pattern, v):
            raise ValueError("Invalid manager email format")
        return v.lower()


class RegistrationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    message: str
    otp_expires_at: datetime


class EmailVerificationRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: str = Field(..., max_length=255)
    otp: str = Field(..., min_length=6, max_length=6)

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: str) -> str:
        return v.lower()

    @field_validator("otp")
    @classmethod
    def validate_otp(cls, v: str) -> str:
        if not re.match(r"^[0-9]{6}$", v):
            raise ValueError("OTP must be 6 digits")
        return v


class EmailVerificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    message: str
    email_verified: bool
    status: Literal["active", "inactive", "pending"]


class ResendOtpRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: str = Field(..., max_length=255)

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: str) -> str:
        return v.lower()


class ResendOtpResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    message: str
    otp_expires_at: datetime


class LoginRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: str = Field(..., max_length=255)
    password: str = Field(..., min_length=8, max_length=128)

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: str) -> str:
        return v.lower()


class StudentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    first_name: str
    last_name: str
    phone: str
    employee_id: str
    department: Literal["Retail", "HR", "Logistics", "Finance", "IT", "Marketing", "Operations"]
    profile_photo_url: Optional[str] = None
    bio: Optional[str] = None
    manager_email: Optional[str] = None
    start_date: Optional[date] = None
    status: Literal["active", "inactive", "pending"]
    terms_accepted: bool
    privacy_accepted: bool
    email_verified: bool
    created_at: datetime
    updated_at: datetime
    last_login: Optional[datetime] = None


class LoginResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    access_token: str
    token_type: str = "Bearer"
    expires_in: int = 3600
    student: StudentResponse


class StudentUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: Optional[str] = Field(default=None, min_length=2, max_length=50)
    last_name: Optional[str] = Field(default=None, min_length=2, max_length=50)
    phone: Optional[str] = Field(default=None, max_length=20)
    manager_email: Optional[str] = Field(default=None, max_length=255)
    bio: Optional[str] = None
    start_date: Optional[date] = None

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return v
        phone_pattern = r"^\+[1-9]\d{1,14}$"
        if not re.match(phone_pattern, v):
            raise ValueError("Phone must be in E.164 format (e.g., +14155551234)")
        return v

    @field_validator("manager_email")
    @classmethod
    def validate_manager_email(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return v
        email_pattern = r"^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$"
        if not re.match(email_pattern, v):
            raise ValueError("Invalid manager email format")
        return v.lower()


# Department Schemas
class DepartmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    code: str
    description: Optional[str] = None


class DepartmentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    departments: list[DepartmentResponse]


# Audit Log Schemas
class AuditLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    action: Literal["profile_created", "profile_updated", "login", "logout", "email_verified", "photo_uploaded"]
    entity_type: str
    old_values: Optional[dict[str, Any]] = None
    new_values: Optional[dict[str, Any]] = None
    ip_address: Optional[str] = None
    user_agent: Optional[str] = None
    timestamp: datetime


class AuditLogListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[AuditLogResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class LogoutResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    message: str


class PhotoUploadResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    profile_photo_url: str


class HealthResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: str
    timestamp: datetime