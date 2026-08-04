from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime, date

# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# User Schemas
class UserBase(BaseModel):
    email: str = Field(..., max_length=100)
    first_name: str = Field(..., max_length=50)
    last_name: str = Field(..., max_length=50)
    role: Literal["teacher", "admin"]
    status: Literal["active", "inactive"] = "active"

class UserCreate(UserBase):
    password: str = Field(..., min_length=6)

class UserUpdate(BaseModel):
    email: Optional[str] = Field(None, max_length=100)
    first_name: Optional[str] = Field(None, max_length=50)
    last_name: Optional[str] = Field(None, max_length=50)
    role: Optional[Literal["teacher", "admin"]] = None
    status: Optional[Literal["active", "inactive"]] = None

class UserResponse(UserBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

class UserListResponse(BaseModel):
    items: List[UserResponse]
    total: int
    page: int
    page_size: int

# Login Schemas
class LoginRequest(BaseModel):
    email: str = Field(..., format="email")
    password: str = Field(..., min_length=6)

class LoginResponse(BaseModel):
    user: UserResponse
    token: str

# Class Schemas
class ClassBase(BaseModel):
    name: str = Field(..., max_length=100)
    grade: str = Field(..., max_length=20)
    teacher_id: str

class CreateClassRequest(ClassBase):
    pass

class UpdateClassRequest(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    grade: Optional[str] = Field(None, max_length=20)
    teacher_id: Optional[str] = None

class ClassResponse(ClassBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    teacher_name: str
    student_count: int
    created_at: datetime
    updated_at: datetime

class ClassListResponse(BaseModel):
    items: List[ClassResponse]
    total: int
    page: int
    page_size: int

# Student Schemas
class StudentBase(BaseModel):
    first_name: str = Field(..., max_length=50)
    last_name: str = Field(..., max_length=50)
    student_number: str = Field(..., max_length=20)
    email: str = Field(..., max_length=100)
    class_id: str
    status: Literal["active", "inactive"] = "active"

class CreateStudentRequest(StudentBase):
    pass

class UpdateStudentRequest(BaseModel):
    first_name: Optional[str] = Field(None, max_length=50)
    last_name: Optional[str] = Field(None, max_length=50)
    email: Optional[str] = Field(None, max_length=100)
    class_id: Optional[str] = None
    status: Optional[Literal["active", "inactive"]] = None

class StudentResponse(StudentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    class_name: str
    grade: str
    attendance_rate: float
    created_at: datetime
    updated_at: datetime

class StudentListResponse(BaseModel):
    items: List[StudentResponse]
    total: int
    page: int
    page_size: int

# Attendance Schemas
class AttendanceBase(BaseModel):
    student_id: str
    class_id: str
    date: date
    status: Literal["present", "absent", "late"]
    marked_by: str
    notes: Optional[str] = Field(None, max_length=500)

class AttendanceRecord(BaseModel):
    student_id: str
    status: Literal["present", "absent", "late"]
    notes: Optional[str] = Field(None, max_length=500)

class MarkAttendanceRequest(BaseModel):
    class_id: str
    date: date
    attendance_records: List[AttendanceRecord]

class AttendanceResponse(AttendanceBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_name: str
    class_name: str
    created_at: datetime
    updated_at: datetime

class AttendanceListResponse(BaseModel):
    items: List[AttendanceResponse]
    total: int
    page: int
    page_size: int

# Dashboard Schemas
class DashboardStatsResponse(BaseModel):
    total_students: int
    total_classes: int
    attendance_rate: float
    recent_attendance: List[AttendanceResponse]

# Reports Schemas
class StudentSummary(BaseModel):
    student_id: str
    student_name: str
    present_days: int
    absent_days: int
    late_days: int
    attendance_rate: float

class SummaryStats(BaseModel):
    total_students: int
    total_days: int
    overall_attendance_rate: float

class AttendanceSummaryResponse(BaseModel):
    summary_stats: SummaryStats
    student_summaries: List[StudentSummary]