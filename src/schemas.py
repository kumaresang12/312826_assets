from pydantic import BaseModel, Field, ConfigDict, field_validator
from typing import Optional, List, Literal, Any
from datetime import datetime
import re


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


class StudentCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    full_name: str = Field(..., min_length=2, max_length=100)
    email: str = Field(..., max_length=100)
    phone_number: str

    @field_validator("full_name")
    @classmethod
    def validate_full_name(cls, v: str) -> str:
        if not re.match(r"^[a-zA-Z\s]+$", v):
            raise ValueError("Full name must contain only alphabetic characters and spaces")
        return v

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: str) -> str:
        email_pattern = r"^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$"
        if not re.match(email_pattern, v):
            raise ValueError("Invalid email format")
        return v.lower()

    @field_validator("phone_number")
    @classmethod
    def validate_phone_number(cls, v: str) -> str:
        digits_only = re.sub(r"[^0-9]", "", v)
        if not re.match(r"^[0-9]{10,15}$", digits_only):
            raise ValueError("Phone number must contain 10-15 digits")
        return digits_only


class StudentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    full_name: Optional[str] = Field(None, min_length=2, max_length=100)
    email: Optional[str] = Field(None, max_length=100)
    phone_number: Optional[str] = None

    @field_validator("full_name")
    @classmethod
    def validate_full_name(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and not re.match(r"^[a-zA-Z\s]+$", v):
            raise ValueError("Full name must contain only alphabetic characters and spaces")
        return v

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: Optional[str]) -> Optional[str]:
        if v is not None:
            email_pattern = r"^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$"
            if not re.match(email_pattern, v):
                raise ValueError("Invalid email format")
            return v.lower()
        return v

    @field_validator("phone_number")
    @classmethod
    def validate_phone_number(cls, v: Optional[str]) -> Optional[str]:
        if v is not None:
            digits_only = re.sub(r"[^0-9]", "", v)
            if not re.match(r"^[0-9]{10,15}$", digits_only):
                raise ValueError("Phone number must contain 10-15 digits")
            return digits_only
        return v


class StudentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    full_name: str
    email: str
    phone_number: str
    created_at: datetime
    updated_at: datetime


class StudentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[StudentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class ImportError(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    row: int
    field: Optional[str] = None
    message: str


class ImportResult(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_rows: int
    successful: int
    failed: int
    errors: List[ImportError]


class AuditLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    entity_type: Literal["STUDENT"]
    entity_id: str
    action: Literal["CREATE", "UPDATE", "DELETE", "IMPORT"]
    changes: dict[str, Any]
    performed_at: datetime


class AuditLogListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AuditLogResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_students: int
    registrations_today: int
    registrations_this_week: int
    registrations_this_month: int