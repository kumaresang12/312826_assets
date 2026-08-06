from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict, EmailStr, field_validator
import re


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Student Schemas
class StudentBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    email: str = Field(..., max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    date_of_birth: date
    address_line1: Optional[str] = Field(default=None, max_length=255)
    address_line2: Optional[str] = Field(default=None, max_length=255)
    city: Optional[str] = Field(default=None, max_length=100)
    state: Optional[str] = Field(default=None, max_length=50)
    postal_code: Optional[str] = Field(default=None, max_length=20)
    country: str = Field(default="USA", max_length=100)
    prior_education_level: Optional[Literal["high_school", "associate", "bachelor", "master", "doctorate"]] = None
    gpa: Optional[float] = Field(default=None, ge=0, le=4)
    intended_program: Optional[str] = Field(default=None, max_length=200)


class StudentCreate(StudentBase):
    ssn: Optional[str] = Field(default=None, max_length=11)
    intake_channel: Literal["web", "admin", "bulk", "api"]

    @field_validator("ssn")
    @classmethod
    def validate_ssn_format(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and not re.match(r"^\d{3}-\d{2}-\d{4}$", v):
            raise ValueError("SSN must be in format XXX-XX-XXXX")
        return v

    @field_validator("email")
    @classmethod
    def validate_email_format(cls, v: str) -> str:
        if "@" not in v or "." not in v:
            raise ValueError("Invalid email format")
        return v.lower()


class StudentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    address_line1: Optional[str] = Field(default=None, max_length=255)
    address_line2: Optional[str] = Field(default=None, max_length=255)
    city: Optional[str] = Field(default=None, max_length=100)
    state: Optional[str] = Field(default=None, max_length=50)
    postal_code: Optional[str] = Field(default=None, max_length=20)
    country: Optional[str] = Field(default=None, max_length=100)
    prior_education_level: Optional[Literal["high_school", "associate", "bachelor", "master", "doctorate"]] = None
    gpa: Optional[float] = Field(default=None, ge=0, le=4)
    intended_program: Optional[str] = Field(default=None, max_length=200)
    status: Optional[Literal["pending_validation", "validated", "pending_export", "exported", "confirmed", "failed"]] = None

    @field_validator("email")
    @classmethod
    def validate_email_format(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and ("@" not in v or "." not in v):
            raise ValueError("Invalid email format")
        return v.lower() if v else v


class StudentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_number: str
    first_name: str
    last_name: str
    email: str
    phone: Optional[str] = None
    ssn_masked: Optional[str] = None
    date_of_birth: date
    address_line1: Optional[str] = None
    address_line2: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    postal_code: Optional[str] = None
    country: str
    prior_education_level: Optional[Literal["high_school", "associate", "bachelor", "master", "doctorate"]] = None
    gpa: Optional[float] = None
    intended_program: Optional[str] = None
    status: Literal["pending_validation", "validated", "pending_export", "exported", "confirmed", "failed"]
    intake_channel: Literal["web", "admin", "bulk", "api"]
    validation_passed: bool
    error_count: int
    created_at: datetime
    updated_at: datetime


class StudentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[StudentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Validation Error Schemas
class ValidationErrorBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    student_id: str
    field_name: str = Field(..., max_length=100)
    error_code: str = Field(..., max_length=50)
    error_message: str = Field(..., max_length=500)
    severity: Literal["error", "warning", "info"]


class ValidationErrorUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    resolved: Optional[bool] = None
    resolved_by: Optional[str] = Field(default=None, max_length=100)


class ValidationErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    student_name: Optional[str] = None
    field_name: str
    error_code: str
    error_message: str
    severity: Literal["error", "warning", "info"]
    resolved: bool
    resolved_at: Optional[datetime] = None
    resolved_by: Optional[str] = None
    created_at: datetime


class ValidationErrorListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ValidationErrorResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class ValidationResultResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    student_id: str
    passed: bool
    errors: List[ValidationErrorResponse]
    validated_at: datetime


# Export Batch Schemas
class ExportBatchCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    notes: Optional[str] = Field(default=None, max_length=500)


class ExportBatchResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    batch_number: str
    status: Literal["pending", "processing", "completed", "failed"]
    filename: Optional[str] = None
    record_count: int
    success_count: int
    failed_count: int
    md5_checksum: Optional[str] = None
    retry_count: int
    notes: Optional[str] = None
    error_message: Optional[str] = None
    exported_at: Optional[datetime] = None
    confirmed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class ExportBatchListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ExportBatchResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class IntakeByChannel(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    web: int = 0
    admin: int = 0
    bulk: int = 0
    api: int = 0


class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_students: int
    pending_validation: int
    validated: int
    pending_export: int
    exported: int
    confirmed: int
    failed: int
    unresolved_errors: int
    recent_batches: List[ExportBatchResponse]
    intake_by_channel: IntakeByChannel