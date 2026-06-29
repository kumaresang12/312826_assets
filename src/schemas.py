from datetime import datetime, date
from typing import Optional, Any, List
from pydantic import BaseModel, Field, ConfigDict, field_validator
from typing import Literal
import re


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Student Schemas
class StudentCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: str = Field(..., max_length=255)
    password: str = Field(..., min_length=12, max_length=128)
    full_name: str = Field(..., min_length=2, max_length=200)
    date_of_birth: Optional[str] = None
    phone_number: Optional[str] = Field(default=None, max_length=20)
    nationality: Optional[str] = Field(default=None, max_length=100)

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: str) -> str:
        pattern = r"^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$"
        if not re.match(pattern, v):
            raise ValueError("Invalid email format")
        return v.lower()

    @field_validator("password")
    @classmethod
    def validate_password(cls, v: str) -> str:
        if not re.search(r"[A-Z]", v):
            raise ValueError("Password must contain at least one uppercase letter")
        if not re.search(r"[a-z]", v):
            raise ValueError("Password must contain at least one lowercase letter")
        if not re.search(r"[0-9]", v):
            raise ValueError("Password must contain at least one number")
        if not re.search(r"[!@#$%^&*(),.?\":{}|<>]", v):
            raise ValueError("Password must contain at least one special character")
        return v


class StudentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    full_name: Optional[str] = Field(default=None, min_length=2, max_length=200)
    date_of_birth: Optional[str] = None
    phone_number: Optional[str] = Field(default=None, max_length=20)
    nationality: Optional[str] = Field(default=None, max_length=100)
    status: Optional[Literal["pending", "active", "suspended", "graduated"]] = None


class StudentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    email: str
    full_name: str
    date_of_birth: Optional[str] = None
    phone_number: Optional[str] = None
    nationality: Optional[str] = None
    status: Literal["pending", "active", "suspended", "graduated"]
    profile_status: Literal["incomplete", "complete", "verified"]
    profile_completion_percent: int
    email_verified: bool
    created_at: datetime
    updated_at: datetime


class StudentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[StudentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Profile Schemas
class ProfileUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    gender: Optional[Literal["male", "female", "other", "prefer_not_to_say"]] = None
    address_line_1: Optional[str] = Field(default=None, max_length=255)
    address_line_2: Optional[str] = Field(default=None, max_length=255)
    city: Optional[str] = Field(default=None, max_length=100)
    state_province: Optional[str] = Field(default=None, max_length=100)
    postal_code: Optional[str] = Field(default=None, max_length=20)
    country: Optional[str] = Field(default=None, max_length=100)
    emergency_contact_name: Optional[str] = Field(default=None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)
    emergency_contact_relationship: Optional[str] = Field(default=None, max_length=50)
    highest_education: Optional[Literal["high_school", "bachelors", "masters", "doctorate", "other"]] = None
    institution_name: Optional[str] = Field(default=None, max_length=255)
    graduation_year: Optional[int] = Field(default=None, ge=1950, le=2030)


class ProfileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    gender: Optional[Literal["male", "female", "other", "prefer_not_to_say"]] = None
    address_line_1: Optional[str] = None
    address_line_2: Optional[str] = None
    city: Optional[str] = None
    state_province: Optional[str] = None
    postal_code: Optional[str] = None
    country: Optional[str] = None
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None
    emergency_contact_relationship: Optional[str] = None
    highest_education: Optional[Literal["high_school", "bachelors", "masters", "doctorate", "other"]] = None
    institution_name: Optional[str] = None
    graduation_year: Optional[int] = None
    completion_percent: int
    created_at: datetime
    updated_at: datetime


# Document Schemas
class DocumentCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    student_id: str
    document_type: Literal["identity", "academic", "address_proof", "photo"]
    file_name: str = Field(..., max_length=255)
    file_url: str = Field(..., max_length=500)
    file_size_bytes: Optional[int] = Field(default=None, ge=1, le=10485760)
    mime_type: Optional[Literal["application/pdf", "image/jpeg", "image/png", "image/tiff"]] = None


class DocumentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    document_type: Optional[Literal["identity", "academic", "address_proof", "photo"]] = None
    file_name: Optional[str] = Field(default=None, max_length=255)
    notes: Optional[str] = Field(default=None, max_length=1000)


class DocumentVerification(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    verification_status: Literal["verified", "rejected"]
    rejection_reason: Optional[str] = Field(default=None, max_length=500)
    reviewer_notes: Optional[str] = Field(default=None, max_length=1000)


class DocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    document_type: Literal["identity", "academic", "address_proof", "photo"]
    file_name: str
    file_url: str
    file_size_bytes: Optional[int] = None
    mime_type: Optional[str] = None
    verification_status: Literal["pending", "processing", "verified", "rejected"]
    rejection_reason: Optional[str] = None
    reviewer_notes: Optional[str] = None
    verified_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class DocumentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[DocumentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_students: int
    pending_students: int
    active_students: int
    total_documents: int
    pending_documents: int
    verified_documents: int
    rejected_documents: int
    average_profile_completion: float