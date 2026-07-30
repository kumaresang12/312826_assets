from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict, field_validator
import re


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Auth Schemas
class UserRegistrationRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(min_length=2, max_length=100)
    email: str = Field(max_length=255)
    phone: str = Field(max_length=20)
    password: str = Field(min_length=8, max_length=128)

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: str) -> str:
        if "@" not in v or "." not in v:
            raise ValueError("Invalid email format")
        return v.lower()

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, v: str) -> str:
        pattern = r"^\+?[1-9]\d{7,14}$"
        if not re.match(pattern, v):
            raise ValueError("Invalid phone format")
        return v


class LoginRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: str
    password: str


class RefreshTokenRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    refresh_token: str


class AuthTokenResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    access_token: str
    refresh_token: str
    token_type: str = "Bearer"
    expires_in: int = 900


# User Schemas
class UserUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, min_length=2, max_length=100)
    phone: Optional[str] = Field(default=None, max_length=20)

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return v
        pattern = r"^\+?[1-9]\d{7,14}$"
        if not re.match(pattern, v):
            raise ValueError("Invalid phone format")
        return v


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    phone: str
    role: Literal["STUDENT", "ADMIN"]
    email_verified: Optional[bool] = False
    created_at: datetime
    updated_at: Optional[datetime] = None


class UserListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List["UserResponse"]
    total: int
    page: int
    page_size: int


# Course Schemas
class CourseCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(min_length=3, max_length=200)
    description: str = Field(max_length=2000)
    capacity: int = Field(ge=1, le=500)
    start_date: date
    end_date: date
    status: Optional[Literal["ACTIVE", "INACTIVE"]] = "ACTIVE"

    @field_validator("end_date")
    @classmethod
    def validate_end_date(cls, v: date, info) -> date:
        start = info.data.get("start_date")
        if start and v <= start:
            raise ValueError("end_date must be after start_date")
        return v


class CourseUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, min_length=3, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    capacity: Optional[int] = Field(default=None, ge=1, le=500)
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    status: Optional[Literal["ACTIVE", "INACTIVE"]] = None


class CourseResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: str
    capacity: int
    enrolled_count: int = 0
    available_seats: Optional[int] = None
    start_date: date
    end_date: date
    status: Literal["ACTIVE", "INACTIVE"]
    created_at: datetime
    updated_at: Optional[datetime] = None


class CourseListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[CourseResponse]
    total: int
    page: int
    page_size: int


# Document Schemas
class DocumentUploadRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    document_type: Literal["ID_PROOF", "ADDRESS_PROOF", "EDUCATIONAL_CERTIFICATE"]
    file_name: str = Field(max_length=255)
    content_type: Literal["application/pdf", "image/jpeg", "image/png"]
    file_size: int = Field(ge=1, le=5242880)


class DocumentUploadResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    upload_url: str
    expires_at: datetime


class DocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    document_type: Literal["ID_PROOF", "ADDRESS_PROOF", "EDUCATIONAL_CERTIFICATE"]
    file_name: str
    content_type: str
    file_size: int
    status: Literal["PENDING", "UPLOADED", "VERIFIED", "REJECTED"]
    download_url: Optional[str] = None
    created_at: datetime
    updated_at: Optional[datetime] = None


class DocumentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[DocumentResponse]


# Application Schemas
class ApplicationCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    course_id: str


class ApplicationUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    course_id: Optional[str] = None


class ApplicationReviewRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    decision: Literal["APPROVED", "REJECTED"]
    review_comments: Optional[str] = Field(default=None, max_length=1000)


class ApplicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    course_id: str
    status: Literal["DRAFT", "SUBMITTED", "UNDER_REVIEW", "APPROVED", "REJECTED"]
    review_comments: Optional[str] = None
    reviewed_by: Optional[str] = None
    reviewed_at: Optional[datetime] = None
    submitted_at: Optional[datetime] = None
    created_at: datetime
    updated_at: Optional[datetime] = None


class ApplicationDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    course_id: str
    status: Literal["DRAFT", "SUBMITTED", "UNDER_REVIEW", "APPROVED", "REJECTED"]
    review_comments: Optional[str] = None
    reviewed_by: Optional[str] = None
    reviewed_at: Optional[datetime] = None
    submitted_at: Optional[datetime] = None
    user: UserResponse
    course: CourseResponse
    documents: List[DocumentResponse]
    created_at: datetime
    updated_at: Optional[datetime] = None


class ApplicationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ApplicationDetailResponse]
    total: int
    page: int
    page_size: int


# Audit Log Schemas
class AuditLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    admin_id: str
    admin_name: Optional[str] = None
    action: Literal[
        "APPLICATION_APPROVED",
        "APPLICATION_REJECTED",
        "COURSE_CREATED",
        "COURSE_UPDATED",
        "COURSE_DELETED",
    ]
    entity_type: Literal["APPLICATION", "COURSE"]
    entity_id: str
    details: Optional[dict[str, Any]] = None
    created_at: datetime


class AuditLogListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AuditLogResponse]
    total: int
    page: int
    page_size: int


# Dashboard Stats
class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_students: int
    pending_applications: int
    approved_applications: int
    rejected_applications: int
    total_courses: int
    active_courses: int