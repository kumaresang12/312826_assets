from datetime import datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict, field_validator


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Student Schemas
class StudentCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: str = Field(..., max_length=255)
    full_name: str = Field(..., min_length=2, max_length=150)
    phone: Optional[str] = Field(default=None, max_length=20)
    program: str = Field(..., max_length=100)
    department: Optional[str] = Field(default=None, max_length=100)


class StudentUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    full_name: Optional[str] = Field(default=None, min_length=2, max_length=150)
    phone: Optional[str] = Field(default=None, max_length=20)
    program: Optional[str] = Field(default=None, max_length=100)
    department: Optional[str] = Field(default=None, max_length=100)
    status: Optional[Literal["pending", "active", "inactive"]] = None


class StudentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_number: str
    email: str
    full_name: str
    phone: Optional[str] = None
    program: str
    department: Optional[str] = None
    status: Literal["pending", "active", "inactive"]
    created_at: datetime
    updated_at: datetime


class StudentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[StudentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Exam Schemas
class ExamCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(..., min_length=3, max_length=200)
    exam_code: str = Field(..., min_length=2, max_length=20)
    description: Optional[str] = Field(default=None, max_length=1000)
    exam_date: datetime
    duration_minutes: int = Field(..., ge=15, le=480)
    max_score: float = Field(..., gt=0)
    passing_score: Optional[float] = Field(default=None, ge=0)
    location: Optional[str] = Field(default=None, max_length=200)
    eligible_programs: Optional[List[str]] = None


class ExamUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, min_length=3, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    exam_date: Optional[datetime] = None
    duration_minutes: Optional[int] = Field(default=None, ge=15, le=480)
    max_score: Optional[float] = Field(default=None, gt=0)
    passing_score: Optional[float] = Field(default=None, ge=0)
    location: Optional[str] = Field(default=None, max_length=200)
    eligible_programs: Optional[List[str]] = None
    status: Optional[Literal["draft", "published", "completed", "cancelled"]] = None


class ExamResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    exam_code: str
    description: Optional[str] = None
    exam_date: datetime
    duration_minutes: int
    max_score: float
    passing_score: Optional[float] = None
    location: Optional[str] = None
    eligible_programs: List[str] = []
    status: Literal["draft", "published", "completed", "cancelled"]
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


# Registration Schemas
class RegistrationCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    student_id: str
    exam_id: str
    notes: Optional[str] = Field(default=None, max_length=500)


class RegistrationUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Optional[Literal["pending", "confirmed", "cancelled", "completed"]] = None
    notes: Optional[str] = Field(default=None, max_length=500)


class RegistrationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    exam_id: str
    student_name: str
    student_number: str
    exam_title: str
    exam_code: str
    exam_date: datetime
    status: Literal["pending", "confirmed", "cancelled", "completed"]
    notes: Optional[str] = None
    registration_date: datetime
    created_at: datetime
    updated_at: datetime


class RegistrationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[RegistrationResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Result Schemas
class ResultCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    student_id: str
    exam_id: str
    score: float = Field(..., ge=0)
    remarks: Optional[str] = Field(default=None, max_length=500)


class ResultUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    score: Optional[float] = Field(default=None, ge=0)
    grade: Optional[Literal["A", "B", "C", "D", "F"]] = None
    remarks: Optional[str] = Field(default=None, max_length=500)
    status: Optional[Literal["pending", "published"]] = None


class ResultResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    exam_id: str
    student_name: str
    student_number: str
    exam_title: str
    exam_code: str
    score: float
    max_score: float
    percentage: float
    grade: Literal["A", "B", "C", "D", "F"]
    passed: bool
    remarks: Optional[str] = None
    status: Literal["pending", "published"]
    created_at: datetime
    updated_at: datetime


class ResultListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ResultResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_students: int
    active_students: int
    total_exams: int
    upcoming_exams: int
    total_registrations: int
    pending_results: int
    recent_exams: List[ExamResponse]
    recent_registrations: List[RegistrationResponse]