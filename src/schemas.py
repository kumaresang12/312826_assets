from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, Literal, Any
from datetime import datetime, date

class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

class StudentRegistrationRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: str = Field(min_length=2, max_length=50)
    last_name: str = Field(min_length=2, max_length=50)
    email: str = Field(max_length=255)
    password: str = Field(min_length=8, max_length=128)
    date_of_birth: date
    phone: Optional[str] = Field(None, max_length=20)
    course_id: str
    terms_accepted: bool

class StudentUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: Optional[str] = Field(None, min_length=2, max_length=50)
    last_name: Optional[str] = Field(None, min_length=2, max_length=50)
    phone: Optional[str] = Field(None, max_length=20)
    date_of_birth: Optional[date] = None

class CourseResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    description: str
    category: Literal['technology', 'business', 'design', 'marketing']
    level: Literal['beginner', 'intermediate', 'advanced']
    duration_weeks: int
    max_students: int
    enrolled_count: int
    price: float
    start_date: date
    end_date: Optional[date] = None
    status: Literal['active', 'upcoming', 'archived']
    created_at: datetime
    updated_at: datetime

class StudentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    first_name: str
    last_name: str
    email: str
    date_of_birth: date
    phone: Optional[str] = None
    email_verified: bool
    enrolled_course: Optional[CourseResponse] = None
    created_at: datetime
    updated_at: datetime

class LoginRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: str
    password: str

class RefreshTokenRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    refresh_token: str

class AuthResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    access_token: str
    refresh_token: str
    expires_in: int
    student: StudentResponse

class CourseCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(max_length=200)
    description: str
    category: Literal['technology', 'business', 'design', 'marketing']
    level: Literal['beginner', 'intermediate', 'advanced']
    duration_weeks: int = Field(ge=1, le=52)
    max_students: int = Field(gt=0)
    price: float = Field(ge=0)
    start_date: date
    end_date: Optional[date] = None

class CourseUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(None, max_length=200)
    description: Optional[str] = None
    level: Optional[Literal['beginner', 'intermediate', 'advanced']] = None
    duration_weeks: Optional[int] = Field(None, ge=1, le=52)
    max_students: Optional[int] = Field(None, gt=0)
    price: Optional[float] = Field(None, ge=0)
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    status: Optional[Literal['active', 'upcoming', 'archived']] = None

class EnrollmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student: StudentResponse
    course: CourseResponse
    status: Literal['enrolled', 'completed', 'dropped']
    enrolled_at: datetime
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime