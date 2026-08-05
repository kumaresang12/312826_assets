from pydantic import BaseModel, ConfigDict, Field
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
    email: str = Field(max_length=255)
    name: str = Field(max_length=255)
    role: Literal["admin", "teacher"]
    phone: Optional[str] = Field(None, max_length=20)
    is_active: bool = True

class UserRequest(UserBase):
    password: Optional[str] = Field(None, min_length=6, max_length=128)

class UserResponse(UserBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

class LoginRequest(BaseModel):
    email: str
    password: str = Field(min_length=6)

class LoginResponse(BaseModel):
    user: UserResponse
    token: str
    expires_at: Optional[datetime] = None

# Class Schemas
class ClassBase(BaseModel):
    name: str = Field(max_length=100)
    grade: str = Field(max_length=10)
    section: str = Field(max_length=10)
    teacher_id: Optional[str] = None
    room_number: Optional[str] = Field(None, max_length=50)
    capacity: Optional[int] = Field(None, ge=1, le=100)

class ClassRequest(ClassBase):
    pass

class ClassResponse(ClassBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    teacher_name: Optional[str] = None
    student_count: int = 0
    created_at: datetime
    updated_at: datetime

# Student Schemas
class StudentBase(BaseModel):
    name: str = Field(max_length=255)
    roll_number: str = Field(max_length=50)
    class_id: str
    email: Optional[str] = Field(None, max_length=255)
    phone: Optional[str] = Field(None, max_length=20)
    parent_name: Optional[str] = Field(None, max_length=255)
    parent_phone: Optional[str] = Field(None, max_length=20)
    address: Optional[str] = Field(None, max_length=500)
    date_of_birth: Optional[date] = None

class StudentRequest(StudentBase):
    pass

class StudentResponse(StudentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    class_name: Optional[str] = None
    attendance_percentage: float = 0.0
    total_days: int = 0
    present_days: int = 0
    created_at: datetime
    updated_at: datetime

class StudentListResponse(BaseModel):
    items: List[StudentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int

# Attendance Schemas
class AttendanceRecord(BaseModel):
    student_id: str
    status: Literal["present", "absent", "leave"]
    notes: Optional[str] = Field(None, max_length=500)

class AttendanceRequest(BaseModel):
    class_id: str
    date: date
    records: List[AttendanceRecord]

class AttendanceRecordResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    student_name: Optional[str] = None
    student_roll_number: Optional[str] = None
    class_id: str
    class_name: Optional[str] = None
    date: date
    status: Literal["present", "absent", "leave"]
    notes: Optional[str] = None
    marked_by: Optional[str] = None
    marked_by_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime

class AttendanceUpdateRequest(BaseModel):
    status: Literal["present", "absent", "leave"]
    notes: Optional[str] = Field(None, max_length=500)

class AttendanceResponse(BaseModel):
    message: str
    created_count: int
    updated_count: int
    records: Optional[List[AttendanceRecordResponse]] = None

class AttendanceListResponse(BaseModel):
    items: List[AttendanceRecordResponse]
    total: int
    page: int
    page_size: int
    total_pages: int

# Dashboard Schemas
class DashboardStats(BaseModel):
    total_students: int
    present_today: int
    absent_today: int
    on_leave_today: int
    attendance_percentage: float
    recent_attendance: Optional[List[AttendanceRecordResponse]] = None

class DailyStats(BaseModel):
    date: date
    present: int
    absent: int
    leave: int
    percentage: float

class AttendanceDistribution(BaseModel):
    present: int
    absent: int
    leave: int

class AttendanceTrends(BaseModel):
    daily_stats: List[DailyStats]
    distribution: AttendanceDistribution

# Reports Schemas
class ReportSummary(BaseModel):
    total_days: int
    total_students: int
    overall_percentage: float
    present_total: Optional[int] = 0
    absent_total: Optional[int] = 0
    leave_total: Optional[int] = 0

class ClassStats(BaseModel):
    class_id: str
    class_name: str
    student_count: int
    attendance_percentage: float
    present_days: Optional[int] = 0
    total_possible_days: Optional[int] = 0

class StudentStats(BaseModel):
    student_id: str
    student_name: str
    roll_number: Optional[str] = None
    class_name: str
    attendance_percentage: float
    present_days: int
    absent_days: int
    leave_days: int
    total_days: int

class AttendanceReport(BaseModel):
    summary: ReportSummary
    class_stats: List[ClassStats]
    student_stats: List[StudentStats]

class ExportRequest(BaseModel):
    format: Literal["pdf", "excel"]
    class_id: Optional[str] = None
    date_from: date
    date_to: date

class ExportResponse(BaseModel):
    download_url: str
    filename: str
    expires_at: datetime