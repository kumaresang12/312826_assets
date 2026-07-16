from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime, date

class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None

class UserRegisterRequest(BaseModel):
    email: str = Field(..., max_length=254)
    password: str = Field(..., min_length=12, max_length=128)

class UserUpdateRequest(BaseModel):
    first_name: Optional[str] = Field(None, max_length=50)
    last_name: Optional[str] = Field(None, max_length=50)
    date_of_birth: Optional[date] = None
    bio: Optional[str] = Field(None, max_length=500)
    linkedin_url: Optional[str] = Field(None, max_length=255)
    github_url: Optional[str] = Field(None, max_length=255)
    portfolio_url: Optional[str] = Field(None, max_length=255)
    institution: Optional[str] = Field(None, max_length=100)
    program: Optional[str] = Field(None, max_length=100)
    graduation_year: Optional[int] = Field(None, ge=1950, le=2050)
    learning_goals: Optional[List[str]] = None
    learning_pace: Optional[Literal['slow', 'moderate', 'fast']] = None
    language: Optional[str] = Field(None, max_length=10)
    timezone: Optional[str] = Field(None, max_length=50)

class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    date_of_birth: Optional[date] = None
    account_state: Literal['registered', 'verified', 'onboarding', 'active']
    profile_picture_url: Optional[str] = None
    bio: Optional[str] = None
    linkedin_url: Optional[str] = None
    github_url: Optional[str] = None
    portfolio_url: Optional[str] = None
    institution: Optional[str] = None
    program: Optional[str] = None
    graduation_year: Optional[int] = None
    learning_goals: Optional[List[str]] = None
    learning_pace: Optional[Literal['slow', 'moderate', 'fast']] = None
    language: Optional[str] = None
    timezone: Optional[str] = None
    created_at: datetime
    updated_at: datetime

class OAuthCallbackRequest(BaseModel):
    code: str
    state: Optional[str] = None

class AuthResponse(BaseModel):
    user: UserResponse
    access_token: str
    refresh_token: str
    expires_in: int

class EmailVerificationRequest(BaseModel):
    token: str

class OnboardingStageRequest(BaseModel):
    stage_data: Optional[dict] = None

class OnboardingProgressResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    current_stage: int
    completed_stages: List[int]
    stage_data: dict
    is_complete: bool
    created_at: datetime
    updated_at: datetime

class CourseResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    description: str
    category: Literal['programming', 'design', 'business', 'science', 'language']
    level: Literal['beginner', 'intermediate', 'advanced']
    duration_weeks: int
    instructor_name: str
    enrollment_count: int
    rating: Optional[float] = None
    is_active: bool
    created_at: datetime
    updated_at: datetime

class EnrollmentCreateRequest(BaseModel):
    course_id: str

class EnrollmentUpdateRequest(BaseModel):
    status: Literal['active', 'completed', 'dropped']

class EnrollmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    course_id: str
    course: CourseResponse
    status: Literal['active', 'completed', 'dropped']
    progress_percentage: int
    enrolled_at: datetime
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime