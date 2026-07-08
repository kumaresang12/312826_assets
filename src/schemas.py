from pydantic import BaseModel, ConfigDict, Field, field_validator
from typing import Optional, List, Literal, Any
from datetime import datetime, date
from enum import Enum

# Base schemas
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

class AuthResponse(BaseModel):
    token: str
    user_type: Literal["student", "admin"]
    expires_in: int
    user_id: Optional[str] = None

# Student schemas
class StudentInfo(BaseModel):
    student_id: str
    name: str
    email: str = Field(..., pattern=r"^[^@]+@[^@]+\.[^@]+$")
    department: str
    program: str

class StudentBase(BaseModel):
    name: str = Field(..., max_length=200)
    email: str = Field(..., pattern=r"^[^@]+@[^@]+\.[^@]+$", max_length=255)
    department: str = Field(..., max_length=100)
    program: str = Field(..., max_length=100)
    enrollment_status: Literal["active", "inactive", "graduated", "suspended"]
    enrollment_date: date
    phone: Optional[str] = Field(None, max_length=20)
    address: Optional[str] = None

class StudentCreate(StudentBase):
    password: str = Field(..., min_length=12)

class UpdateStudentRequest(BaseModel):
    name: Optional[str] = Field(None, max_length=200)
    email: Optional[str] = Field(None, pattern=r"^[^@]+@[^@]+\.[^@]+$", max_length=255)
    department: Optional[str] = Field(None, max_length=100)
    program: Optional[str] = Field(None, max_length=100)
    enrollment_status: Optional[Literal["active", "inactive", "graduated", "suspended"]] = None
    phone: Optional[str] = Field(None, max_length=20)
    address: Optional[str] = None

class Student(StudentBase):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    student_id: str
    created_at: datetime
    updated_at: datetime

class StudentsList(BaseModel):
    items: List[Student]
    total: int
    page: int
    page_size: int
    total_pages: int

# Grade schemas
class Grade(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    course_code: str
    course_title: str
    semester: str
    academic_year: str
    grade: Literal["A", "B", "C", "D", "F", "I", "W"]
    gpa_points: float = Field(..., ge=0.0, le=4.0)
    credits: int = Field(..., ge=1, le=6)
    midterm_score: Optional[float] = Field(None, ge=0, le=100)
    final_score: Optional[float] = Field(None, ge=0, le=100)
    project_score: Optional[float] = Field(None, ge=0, le=100)
    participation_score: Optional[float] = Field(None, ge=0, le=100)
    instructor_feedback: Optional[str] = Field(None, max_length=1000)
    comments: Optional[str] = Field(None, max_length=500)
    created_at: datetime

class GradesList(BaseModel):
    items: List[Grade]
    total: int
    page: int
    page_size: int
    total_pages: int

# Dashboard schemas
class StudentDashboard(BaseModel):
    student_info: StudentInfo
    current_semester: dict[str, Any]
    cumulative_stats: dict[str, Any]
    grade_distribution: dict[str, int]
    recent_results: List[Grade]

class AdminDashboard(BaseModel):
    stats: dict[str, Any]
    recent_uploads: List[Any]
    system_health: dict[str, Any]

# Transcript schemas  
class Transcript(BaseModel):
    student_info: StudentInfo
    academic_record: List[dict[str, Any]]
    summary: dict[str, Any]

# Upload schemas
class Upload(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    filename: str
    status: Literal["validating", "valid", "invalid", "published", "scheduled", "failed"]
    semester: str
    academic_year: str
    uploaded_by: str
    file_size: int
    total_records: Optional[int] = None
    valid_records: Optional[int] = None
    error_count: Optional[int] = None
    validation_errors: Optional[List[dict[str, Any]]] = None
    published_at: Optional[datetime] = None
    scheduled_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

class UploadResult(BaseModel):
    upload_id: str
    status: Literal["valid", "invalid"]
    message: str
    total_records: int
    valid_records: int
    error_count: int
    preview_url: Optional[str] = None

class UploadsList(BaseModel):
    items: List[Upload]
    total: int
    page: int
    page_size: int
    total_pages: int

class PublicationReport(BaseModel):
    period: dict[str, Any]
    summary: dict[str, Any]
    details: List[dict[str, Any]]

# Auth schemas
class LoginRequest(BaseModel):
    identifier: str
    password: str = Field(..., min_length=12)

class ResetPasswordRequest(BaseModel):
    email: str = Field(..., pattern=r"^[^@]+@[^@]+\.[^@]+$")

class PublishUploadRequest(BaseModel):
    publish_type: Literal["immediate", "scheduled"]
    scheduled_at: Optional[datetime] = None
    notify_students: bool = True