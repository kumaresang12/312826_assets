from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime

# Error Response
class ErrorResponse(BaseModel):
    status_code: int = Field(example=422)
    error_type: str = Field(example="validation_error")
    message: str = Field(example="Invalid input")
    details: Optional[dict[str, Any]] = None

# User Schemas
class UserBase(BaseModel):
    email: str = Field(format="email")
    first_name: str
    last_name: str
    role: Literal["STUDENT", "FACULTY", "ADMIN"]

class UserCreate(UserBase):
    password: str = Field(min_length=8)
    first_name: str = Field(min_length=2, max_length=50)
    last_name: str = Field(min_length=2, max_length=50)

class UserResponse(UserBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

class UserListResponse(BaseModel):
    users: List[UserResponse]
    pagination: "PaginationResponse"

# Login
class LoginRequest(BaseModel):
    email: str = Field(format="email")
    password: str = Field(min_length=6)

class LoginResponse(BaseModel):
    user: UserResponse
    token: str

# Cohort Schemas
class CohortBase(BaseModel):
    name: str
    description: str
    enrollment_start: datetime
    enrollment_end: datetime
    capacity: int = Field(ge=1)

class CohortCreate(CohortBase):
    name: str = Field(min_length=3, max_length=100)
    description: str = Field(min_length=10)
    capacity: int = Field(ge=1, le=500)

class CohortUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=3, max_length=100)
    description: Optional[str] = Field(default=None, min_length=10)
    status: Optional[Literal["ACTIVE", "INACTIVE", "ARCHIVED"]] = None
    enrollment_start: Optional[datetime] = None
    enrollment_end: Optional[datetime] = None
    capacity: Optional[int] = Field(default=None, ge=1, le=500)

class CohortResponse(CohortBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal["ACTIVE", "INACTIVE", "ARCHIVED"]
    student_count: int = Field(ge=0)
    created_at: datetime
    updated_at: datetime

class CohortListResponse(BaseModel):
    cohorts: List[CohortResponse]
    pagination: "PaginationResponse"

# Course Schemas
class CourseBase(BaseModel):
    code: str
    title: str
    description: str
    instructor: str
    capacity: int = Field(ge=1)
    credits: int = Field(ge=1, le=6)

class CourseCreate(CourseBase):
    code: str = Field(pattern="^[A-Z]{3}[0-9]{3}$")
    title: str = Field(min_length=5, max_length=100)
    description: str = Field(min_length=20)
    instructor: str = Field(min_length=3, max_length=100)
    capacity: int = Field(ge=5, le=100)
    prerequisites: Optional[List[str]] = Field(default=[], max_length=5)

class CourseUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=5, max_length=100)
    description: Optional[str] = Field(default=None, min_length=20)
    instructor: Optional[str] = Field(default=None, min_length=3, max_length=100)
    capacity: Optional[int] = Field(default=None, ge=5, le=100)
    credits: Optional[int] = Field(default=None, ge=1, le=6)
    prerequisites: Optional[List[str]] = Field(default=None, max_length=5)

class CourseResponse(CourseBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    prerequisites: Optional[List[str]] = []
    created_at: datetime
    updated_at: datetime

class CourseListResponse(BaseModel):
    courses: List[CourseResponse]
    pagination: "PaginationResponse"

# Cart Schemas
class CartItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    course: CourseResponse
    added_at: datetime

class CartResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    items: List[CartItemResponse]
    total_credits: int = Field(ge=0)
    created_at: datetime
    updated_at: datetime

class CartItemCreate(BaseModel):
    course_id: str

# Enrollment Schemas
class EnrollmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student: UserResponse
    cohort: CohortResponse
    courses: List[CourseResponse]
    status: Literal["PENDING", "APPROVED", "REJECTED", "APPROVED_WITH_CONDITIONS"]
    feedback: Optional[str] = None
    reviewed_by: Optional[UserResponse] = None
    reviewed_at: Optional[datetime] = None
    submitted_at: datetime
    created_at: datetime
    updated_at: datetime

class EnrollmentListResponse(BaseModel):
    enrollments: List[EnrollmentResponse]
    pagination: "PaginationResponse"

class EnrollmentReview(BaseModel):
    status: Literal["APPROVED", "REJECTED", "APPROVED_WITH_CONDITIONS"]
    feedback: str = Field(min_length=10)

# Faculty Dashboard
class FacultyDashboardResponse(BaseModel):
    pending_count: int = Field(ge=0)
    total_reviewed: int = Field(ge=0)
    approval_rate: float = Field(ge=0, le=100)
    recent_activity: List[EnrollmentResponse] = Field(max_length=5)

# Pagination
class PaginationResponse(BaseModel):
    page: int = Field(ge=1)
    page_size: int = Field(ge=1)
    total_count: int = Field(ge=0)
    total_pages: int = Field(ge=0)

# Update forward references
UserListResponse.model_rebuild()
CohortListResponse.model_rebuild()
CourseListResponse.model_rebuild()
EnrollmentListResponse.model_rebuild()