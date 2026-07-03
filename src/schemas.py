from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime, date

# Error Response Schema
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# User Schemas
class RegisterRequest(BaseModel):
    email: str = Field(..., max_length=255)
    password: str = Field(..., min_length=12)
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    student_id: Optional[str] = Field(None, max_length=20)

class EmailVerifyRequest(BaseModel):
    token: str

class LoginRequest(BaseModel):
    email: str
    password: str

class User(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str = Field(..., max_length=255)
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    student_id: Optional[str] = Field(None, max_length=20)
    email_verified: bool
    profile_complete: Optional[bool] = None
    created_at: datetime
    updated_at: datetime

class LoginResponse(BaseModel):
    user: User
    token: str

# User Profile Schemas
class UserProfile(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    phone: Optional[str] = Field(None, max_length=20)
    date_of_birth: Optional[date] = None
    pronouns: Optional[str] = Field(None, max_length=50)
    program: Optional[str] = Field(None, max_length=100)
    major: Optional[str] = Field(None, max_length=100)
    graduation_date: Optional[date] = None
    enrollment_status: Optional[Literal['full_time', 'part_time', 'not_enrolled']] = None
    profile_photo_url: Optional[str] = None
    privacy_setting: Literal['public', 'instructors_only', 'private'] = 'instructors_only'
    bio: Optional[str] = Field(None, max_length=500)
    created_at: datetime
    updated_at: datetime

class UpdateProfileRequest(BaseModel):
    phone: Optional[str] = Field(None, max_length=20)
    date_of_birth: Optional[date] = None
    pronouns: Optional[str] = Field(None, max_length=50)
    program: Optional[str] = Field(None, max_length=100)
    major: Optional[str] = Field(None, max_length=100)
    graduation_date: Optional[date] = None
    enrollment_status: Optional[Literal['full_time', 'part_time', 'not_enrolled']] = None
    profile_photo_url: Optional[str] = None
    privacy_setting: Optional[Literal['public', 'instructors_only', 'private']] = None
    bio: Optional[str] = Field(None, max_length=500)

# User Preferences Schemas
class UserPreferences(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    email_notifications: bool = True
    sms_notifications: bool = False
    push_notifications: bool = True
    language: Literal['en', 'es', 'fr', 'de', 'zh'] = 'en'
    timezone: str = 'America/New_York'
    theme: Literal['light', 'dark', 'auto'] = 'light'
    accessibility_large_text: bool = False
    accessibility_high_contrast: bool = False
    two_factor_enabled: bool = False
    created_at: datetime
    updated_at: datetime

class UpdatePreferencesRequest(BaseModel):
    email_notifications: Optional[bool] = None
    sms_notifications: Optional[bool] = None
    push_notifications: Optional[bool] = None
    language: Optional[Literal['en', 'es', 'fr', 'de', 'zh']] = None
    timezone: Optional[str] = None
    theme: Optional[Literal['light', 'dark', 'auto']] = None
    accessibility_large_text: Optional[bool] = None
    accessibility_high_contrast: Optional[bool] = None
    two_factor_enabled: Optional[bool] = None

# Course Schemas
class Course(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    course_code: str = Field(..., max_length=20)
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(None, max_length=1000)
    department: str = Field(..., max_length=100)
    credits: int = Field(..., ge=0, le=10)
    semester: Literal['fall', 'spring', 'summer']
    year: Optional[int] = Field(None, ge=2020, le=2030)
    instructor_name: Optional[str] = Field(None, max_length=200)
    max_enrollment: Optional[int] = Field(None, ge=1)
    current_enrollment: Optional[int] = Field(None, ge=0)
    schedule: Optional[str] = Field(None, max_length=100)
    location: Optional[str] = Field(None, max_length=100)
    prerequisites: Optional[str] = Field(None, max_length=500)
    created_at: datetime
    updated_at: datetime

class CoursesResponse(BaseModel):
    courses: List[Course]
    total: int = Field(..., ge=0)
    page: int = Field(..., ge=1)
    page_size: int = Field(..., ge=1)

# Enrollment Schemas
class Enrollment(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    course_id: str
    status: Literal['enrolled', 'completed', 'dropped', 'waitlisted']
    grade: Optional[str] = Field(None, max_length=5)
    enrolled_at: datetime
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

class CreateEnrollmentRequest(BaseModel):
    user_id: str
    course_id: str

class EnrollmentWithCourse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    course_id: str
    status: Literal['enrolled', 'completed', 'dropped', 'waitlisted']
    grade: Optional[str] = Field(None, max_length=5)
    enrolled_at: datetime
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime
    course: Course

class EnrollmentsResponse(BaseModel):
    enrollments: List[EnrollmentWithCourse]

# Dashboard Schemas
class DashboardStats(BaseModel):
    total_courses: int = Field(..., ge=0)
    active_enrollments: int = Field(..., ge=0)
    completed_courses: int = Field(..., ge=0)
    total_credits: int = Field(..., ge=0)

class UpcomingDeadline(BaseModel):
    id: str
    title: str
    due_date: datetime
    course_title: str

class DashboardData(BaseModel):
    user: User
    stats: DashboardStats
    recent_enrollments: List[EnrollmentWithCourse]
    upcoming_deadlines: List[UpcomingDeadline]