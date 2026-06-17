from datetime import datetime
from typing import Optional, List, Any, Literal
from pydantic import BaseModel, Field, ConfigDict, EmailStr


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Student schemas
class StudentRegistrationRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: EmailStr = Field(..., max_length=255)
    password: str = Field(..., min_length=8, max_length=128)
    first_name: str = Field(..., min_length=1, max_length=100)
    last_name: str = Field(..., min_length=1, max_length=100)
    phone: Optional[str] = Field(default=None, max_length=20)
    program: Optional[str] = Field(default=None, max_length=100)
    department: Optional[str] = Field(default=None, max_length=100)


class StudentUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    last_name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    phone: Optional[str] = Field(default=None, max_length=20)
    program: Optional[str] = Field(default=None, max_length=100)
    department: Optional[str] = Field(default=None, max_length=100)
    status: Optional[Literal['active', 'inactive', 'pending']] = None


class StudentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    first_name: str
    last_name: str
    phone: Optional[str] = None
    program: Optional[str] = None
    department: Optional[str] = None
    status: Literal['active', 'inactive', 'pending']
    role: Literal['student', 'admin']
    created_at: datetime
    updated_at: datetime


class StudentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[StudentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Login schemas
class LoginRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: EmailStr = Field(..., max_length=255)
    password: str = Field(..., min_length=1, max_length=128)


class LoginResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    access_token: str
    token_type: str = "Bearer"
    expires_in: int
    user: StudentResponse


# Exam schemas
class ExamCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=200)
    code: str = Field(..., min_length=1, max_length=20)
    description: Optional[str] = Field(default=None, max_length=2000)
    exam_date: datetime
    duration_minutes: int = Field(..., ge=1, le=480)
    location: Optional[str] = Field(default=None, max_length=200)
    max_score: float = Field(..., gt=0)
    passing_score: float = Field(..., ge=0)
    registration_deadline: Optional[datetime] = None
    status: Optional[Literal['draft', 'published', 'completed', 'cancelled']] = 'draft'


class ExamUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, min_length=1, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    exam_date: Optional[datetime] = None
    duration_minutes: Optional[int] = Field(default=None, ge=1, le=480)
    location: Optional[str] = Field(default=None, max_length=200)
    max_score: Optional[float] = Field(default=None, gt=0)
    passing_score: Optional[float] = Field(default=None, ge=0)
    registration_deadline: Optional[datetime] = None
    status: Optional[Literal['draft', 'published', 'completed', 'cancelled']] = None


class ExamResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    code: str
    description: Optional[str] = None
    exam_date: datetime
    duration_minutes: int
    location: Optional[str] = None
    max_score: float
    passing_score: float
    registration_deadline: Optional[datetime] = None
    status: Literal['draft', 'published', 'completed', 'cancelled']
    registered_count: int
    created_at: datetime
    updated_at: datetime


class ExamListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ExamResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Registration schemas
class RegistrationCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    student_id: str
    exam_id: str


class RegistrationUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Optional[Literal['pending', 'confirmed', 'cancelled']] = None


class RegistrationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    exam_id: str
    student_name: str
    student_email: str
    exam_name: str
    exam_code: str
    exam_date: datetime
    status: Literal['pending', 'confirmed', 'cancelled']
    registered_at: datetime
    updated_at: datetime


class RegistrationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[RegistrationResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Result schemas
class ResultCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    student_id: str
    exam_id: str
    score: float = Field(..., ge=0)
    remarks: Optional[str] = Field(default=None, max_length=500)


class ResultUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    score: Optional[float] = Field(default=None, ge=0)
    remarks: Optional[str] = Field(default=None, max_length=500)


class ResultResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    exam_id: str
    student_name: str
    student_email: str
    exam_name: str
    exam_code: str
    score: float
    max_score: float
    passing_score: float
    passed: bool
    percentage: float
    remarks: Optional[str] = None
    status: Literal['pending', 'published']
    published_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class ResultListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ResultResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard schemas
class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_students: int
    active_students: int
    total_exams: int
    upcoming_exams: int
    total_registrations: int
    pending_results: int
    pass_rate: float