from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime, date

# Error Response Schema
class ErrorResponse(BaseModel):
    status_code: int = Field(..., example=422)
    error_type: str = Field(..., example="validation_error")
    message: str = Field(..., example="Invalid input")
    details: Optional[dict[str, Any]] = None

# User Schemas
class UserBase(BaseModel):
    email: str = Field(..., max_length=255)
    role: Literal["student", "admin"]
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    is_active: bool = True

class UserCreateRequest(UserBase):
    password: Optional[str] = Field(None, min_length=8)

class UserUpdateRequest(BaseModel):
    email: Optional[str] = Field(None, max_length=255)
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    is_active: Optional[bool] = None

class UserResponse(UserBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    sso_provider: Optional[Literal["google", "microsoft", "local"]] = None
    sso_id: Optional[str] = None
    last_login: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

# Profile Schemas
class ProfileBase(BaseModel):
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    program: str = Field(..., max_length=100)
    year_level: Literal["1", "2", "3", "4", "graduate"]

class ProfileCreateRequest(ProfileBase):
    date_of_birth: date
    phone: Optional[str] = Field(None, max_length=20)
    address: Optional[str] = Field(None, max_length=500)
    emergency_contact_name: Optional[str] = Field(None, max_length=100)
    emergency_contact_phone: Optional[str] = Field(None, max_length=20)
    student_id: Optional[str] = Field(None, max_length=20)

class ProfileUpdateRequest(BaseModel):
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    phone: Optional[str] = Field(None, max_length=20)
    address: Optional[str] = Field(None, max_length=500)
    emergency_contact_name: Optional[str] = Field(None, max_length=100)
    emergency_contact_phone: Optional[str] = Field(None, max_length=20)
    program: Optional[str] = Field(None, max_length=100)
    year_level: Optional[Literal["1", "2", "3", "4", "graduate"]] = None

class ProfileResponse(ProfileBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    date_of_birth: Optional[date] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None
    student_id: Optional[str] = None
    created_at: datetime
    updated_at: datetime

# Course Schemas
class CourseBase(BaseModel):
    title: str = Field(..., max_length=200)
    credits: int = Field(..., ge=1, le=10)
    level: Literal["beginner", "intermediate", "advanced"]
    capacity: int = Field(..., ge=1)
    start_date: date
    end_date: date

class CourseCreateRequest(CourseBase):
    code: str = Field(..., max_length=20)
    description: Optional[str] = None
    category: Optional[str] = Field(None, max_length=100)
    instructor: Optional[str] = Field(None, max_length=100)
    semester: Optional[str] = Field(None, max_length=50)
    prerequisites: Optional[str] = None
    is_active: bool = True

class CourseUpdateRequest(BaseModel):
    title: Optional[str] = Field(None, max_length=200)
    description: Optional[str] = None
    credits: Optional[int] = Field(None, ge=1, le=10)
    level: Optional[Literal["beginner", "intermediate", "advanced"]] = None
    category: Optional[str] = Field(None, max_length=100)
    instructor: Optional[str] = Field(None, max_length=100)
    capacity: Optional[int] = Field(None, ge=1)
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    semester: Optional[str] = Field(None, max_length=50)
    prerequisites: Optional[str] = None
    is_active: Optional[bool] = None

class CourseResponse(CourseBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    code: str
    description: Optional[str] = None
    category: Optional[str] = None
    instructor: Optional[str] = None
    enrolled_count: int
    semester: Optional[str] = None
    prerequisites: Optional[str] = None
    is_active: bool
    created_at: datetime
    updated_at: datetime

# Enrollment Request Schemas
class EnrollmentRequestCreateRequest(BaseModel):
    course_id: str
    notes: Optional[str] = Field(None, max_length=500)

class EnrollmentRequestResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    student_name: str
    course_id: str
    course_title: str
    course_code: str
    status: Literal["pending", "approved", "rejected"]
    notes: Optional[str] = None
    admin_notes: Optional[str] = None
    reviewed_by: Optional[str] = None
    reviewed_at: Optional[datetime] = None
    created_at: datetime

# Enrollment Schemas
class EnrollmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    student_name: str
    course_id: str
    course_title: str
    course_code: str
    enrollment_date: date
    semester: Optional[str] = None
    grade: Optional[str] = None
    created_at: datetime

# Audit Log Schema
class AuditLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    user_email: str
    action: str
    resource_type: str
    resource_id: Optional[str] = None
    changes: Optional[dict[str, Any]] = None
    ip_address: Optional[str] = None
    user_agent: Optional[str] = None
    timestamp: datetime

# Auth Schemas
class LoginRequest(BaseModel):
    login_type: Literal["credentials", "google", "microsoft"]
    email: Optional[str] = None
    password: Optional[str] = None
    sso_code: Optional[str] = None
    sso_state: Optional[str] = None

class LoginResponse(BaseModel):
    access_token: str
    refresh_token: str
    user: UserResponse
    requires_profile_setup: bool

class RefreshTokenRequest(BaseModel):
    refresh_token: str

class RefreshTokenResponse(BaseModel):
    access_token: str

# Pagination Schemas
class PaginatedUsers(BaseModel):
    items: List[UserResponse]
    total: int
    page: int
    page_size: int

class PaginatedProfiles(BaseModel):
    items: List[ProfileResponse]
    total: int
    page: int
    page_size: int

class PaginatedCourses(BaseModel):
    items: List[CourseResponse]
    total: int
    page: int
    page_size: int

class PaginatedEnrollmentRequests(BaseModel):
    items: List[EnrollmentRequestResponse]
    total: int
    page: int
    page_size: int

class PaginatedEnrollments(BaseModel):
    items: List[EnrollmentResponse]
    total: int
    page: int
    page_size: int

class PaginatedAuditLogs(BaseModel):
    items: List[AuditLogResponse]
    total: int
    page: int
    page_size: int

# Bulk Operations
class BulkCreateUsersResponse(BaseModel):
    created_count: int
    errors: List[dict[str, Any]]

# Status Update Schema
class EnrollmentRequestStatusUpdate(BaseModel):
    status: Literal["approved", "rejected"]
    admin_notes: Optional[str] = None