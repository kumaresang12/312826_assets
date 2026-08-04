from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime, date

# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# Auth Schemas
class LoginRequest(BaseModel):
    email: str = Field(..., pattern=r'^[^@]+@[^@]+\.[^@]+$')
    password: str = Field(..., min_length=6)

class AuthResponse(BaseModel):
    user: "UserResponse"
    token: str

# User Schemas
class UserBase(BaseModel):
    name: str = Field(..., max_length=100)
    email: str = Field(..., max_length=255, pattern=r'^[^@]+@[^@]+\.[^@]+$')
    role: Literal['admin', 'teacher']
    phone: Optional[str] = Field(None, max_length=20)

class UserRequest(UserBase):
    password: Optional[str] = Field(None, min_length=6)

class UserResponse(UserBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    last_login: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

# Class Schemas
class ClassBase(BaseModel):
    name: str = Field(..., max_length=100)
    section: Optional[str] = Field(None, max_length=10)
    teacher_id: Optional[str] = None
    max_students: int = Field(45, ge=1, le=100)

class ClassRequest(ClassBase):
    pass

class ClassResponse(ClassBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    teacher_name: Optional[str] = None
    current_students: int = 0
    created_at: datetime
    updated_at: datetime

# Student Schemas
class StudentBase(BaseModel):
    name: str = Field(..., max_length=100)
    roll_number: str = Field(..., max_length=20)
    class_id: str
    email: Optional[str] = Field(None, max_length=255, pattern=r'^[^@]+@[^@]+\.[^@]+$')
    phone: Optional[str] = Field(None, max_length=20)
    status: Literal['active', 'inactive'] = 'active'

class StudentRequest(StudentBase):
    pass

class StudentResponse(StudentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    class_name: Optional[str] = None
    attendance_percentage: float = 0.0
    created_at: datetime
    updated_at: datetime

class StudentListResponse(BaseModel):
    data: List[StudentResponse]
    pagination: dict[str, int]

# Attendance Schemas
class AttendanceRecordRequest(BaseModel):
    student_id: str
    status: Literal['present', 'absent', 'late']

class AttendanceRequest(BaseModel):
    class_id: str
    date: date
    notes: Optional[str] = Field(None, max_length=500)
    records: List[AttendanceRecordRequest]

class AttendanceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    student_name: Optional[str] = None
    roll_number: Optional[str] = None
    class_id: str
    class_name: Optional[str] = None
    date: date
    status: Literal['present', 'absent', 'late']
    notes: Optional[str] = None
    marked_by: str
    marked_by_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime

# Dashboard Schemas
class DashboardStats(BaseModel):
    total_classes: int
    present_today: int
    absent_today: int
    average_percentage: float

# Report Schemas
class ReportSummary(BaseModel):
    total_students: int
    total_days: int
    average_attendance: float
    present_count: int
    absent_count: int

class ReportStudentData(BaseModel):
    student_id: str
    student_name: str
    roll_number: Optional[str] = None
    present_days: int
    absent_days: int
    percentage: float

class ReportResponse(BaseModel):
    summary: ReportSummary
    data: List[ReportStudentData]

# Settings Schemas
class SettingsBase(BaseModel):
    attendance_deadline: str = Field("18:00", pattern=r'^([01]?[0-9]|2[0-3]):[0-5][0-9]$')
    default_class_size: int = Field(45, ge=1, le=100)
    academic_year: str = Field("2024-2025", pattern=r'^[0-9]{4}-[0-9]{4}$')
    school_name: Optional[str] = Field(None, max_length=200)

class SettingsRequest(SettingsBase):
    pass

class SettingsResponse(SettingsBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    updated_at: datetime