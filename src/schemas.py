from datetime import datetime, date
from typing import Optional, Any, Literal
from pydantic import BaseModel, ConfigDict, Field, EmailStr


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Student Schemas
class StudentCreate(BaseModel):
    email: EmailStr = Field(..., max_length=255)
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    phone_number: Optional[str] = Field(default=None, max_length=20)
    date_of_birth: Optional[date] = None


class StudentUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    status: Optional[Literal['active', 'inactive', 'suspended']] = None


class StudentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    first_name: str
    last_name: str
    status: Literal['active', 'inactive', 'suspended']
    onboarding_status: Literal['not_started', 'in_progress', 'completed']
    onboarding_progress_percentage: int
    created_at: datetime
    updated_at: datetime


# Profile Schemas
class ProfileUpdate(BaseModel):
    phone_number: Optional[str] = Field(default=None, max_length=20)
    date_of_birth: Optional[date] = None
    address: Optional[str] = Field(default=None, max_length=255)
    city: Optional[str] = Field(default=None, max_length=100)
    state: Optional[str] = Field(default=None, max_length=100)
    postal_code: Optional[str] = Field(default=None, max_length=20)
    country: Optional[str] = Field(default=None, max_length=100)
    bio: Optional[str] = None
    emergency_contact_name: Optional[str] = Field(default=None, max_length=100)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)


class ProfileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    phone_number: Optional[str] = None
    date_of_birth: Optional[date] = None
    address: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    postal_code: Optional[str] = None
    country: Optional[str] = None
    bio: Optional[str] = None
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None
    created_at: datetime
    updated_at: datetime


# Onboarding Step Schemas
class OnboardingStepCreate(BaseModel):
    title: str = Field(..., max_length=255)
    description: Optional[str] = None
    order_index: int = Field(..., ge=1)
    required: bool = True


class OnboardingStepUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=255)
    description: Optional[str] = None
    order_index: Optional[int] = Field(default=None, ge=1)
    required: Optional[bool] = None


class OnboardingStepResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    description: Optional[str] = None
    order_index: int
    required: bool
    created_at: datetime


# Onboarding Progress Schemas
class OnboardingProgressUpdate(BaseModel):
    status: Literal['pending', 'in_progress', 'completed', 'skipped']
    data: Optional[dict[str, Any]] = None


class OnboardingProgressResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    step_id: str
    step_title: str
    step_order_index: int
    status: Literal['pending', 'in_progress', 'completed', 'skipped']
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    data: Optional[dict[str, Any]] = None
    created_at: datetime
    updated_at: datetime


# Course Schemas
class CourseCreate(BaseModel):
    title: str = Field(..., max_length=255)
    description: Optional[str] = None
    code: str = Field(..., max_length=50)
    credits: int = Field(default=3, ge=1, le=12)
    status: Literal['draft', 'published', 'archived'] = 'draft'
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    capacity: Optional[int] = Field(default=None, ge=1)


class CourseUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=255)
    description: Optional[str] = None
    credits: Optional[int] = Field(default=None, ge=1, le=12)
    status: Optional[Literal['draft', 'published', 'archived']] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    capacity: Optional[int] = Field(default=None, ge=1)


class CourseResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    description: Optional[str] = None
    code: str
    credits: int
    status: Literal['draft', 'published', 'archived']
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    capacity: Optional[int] = None
    enrolled_count: int
    available_seats: Optional[int] = None
    created_at: datetime
    updated_at: datetime


# Enrollment Schemas
class EnrollmentCreate(BaseModel):
    student_id: str
    course_id: str


class EnrollmentUpdate(BaseModel):
    status: Optional[Literal['enrolled', 'completed', 'dropped']] = None
    progress_percentage: Optional[int] = Field(default=None, ge=0, le=100)
    grade: Optional[str] = Field(default=None, max_length=2)


class EnrollmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    student_name: str
    course_id: str
    course_title: str
    course_code: str
    status: Literal['enrolled', 'completed', 'dropped']
    progress_percentage: int
    grade: Optional[str] = None
    enrolled_at: datetime
    completed_at: Optional[datetime] = None


# Document Schemas
class DocumentCreate(BaseModel):
    student_id: str
    document_type: Literal['transcript', 'diploma', 'id', 'proof_of_address', 'other']
    file_name: str = Field(..., max_length=255)
    file_size: int = Field(..., ge=1)
    file_type: Optional[str] = Field(default=None, max_length=50)
    s3_key: str = Field(..., max_length=500)


class DocumentUpdate(BaseModel):
    verification_status: Optional[Literal['pending', 'verified', 'rejected']] = None
    rejection_reason: Optional[str] = None


class DocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    student_name: str
    document_type: Literal['transcript', 'diploma', 'id', 'proof_of_address', 'other']
    file_name: str
    file_size: int
    file_type: Optional[str] = None
    verification_status: Literal['pending', 'verified', 'rejected']
    rejection_reason: Optional[str] = None
    verified_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


# Dashboard Stats
class DashboardStats(BaseModel):
    total_students: int
    active_students: int
    students_onboarding_complete: int
    students_onboarding_in_progress: int
    total_courses: int
    published_courses: int
    total_enrollments: int
    pending_documents: int


# List Response Schemas
class StudentListResponse(BaseModel):
    items: list[StudentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class OnboardingStepListResponse(BaseModel):
    items: list[OnboardingStepResponse]
    total: int


class OnboardingProgressListResponse(BaseModel):
    items: list[OnboardingProgressResponse]
    total_steps: int
    completed_steps: int
    overall_progress_percentage: int


class CourseListResponse(BaseModel):
    items: list[CourseResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class EnrollmentListResponse(BaseModel):
    items: list[EnrollmentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class DocumentListResponse(BaseModel):
    items: list[DocumentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int