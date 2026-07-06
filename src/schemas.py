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
    email: str = Field(..., max_length=150)
    password: str = Field(..., min_length=6)

class AuthResponse(BaseModel):
    token: str
    user: 'UserResponse'

# User Schemas
class UserBase(BaseModel):
    email: str = Field(..., max_length=150)
    first_name: str = Field(..., max_length=50)
    last_name: str = Field(..., max_length=50)
    role: Literal['student', 'teacher']
    student_id: Optional[str] = Field(None, max_length=20)
    phone: Optional[str] = Field(None, max_length=20)

class CreateUserRequest(UserBase):
    password: Optional[str] = Field(None, min_length=6)

class UpdateUserRequest(BaseModel):
    first_name: Optional[str] = Field(None, max_length=50)
    last_name: Optional[str] = Field(None, max_length=50)
    phone: Optional[str] = Field(None, max_length=20)
    status: Optional[Literal['active', 'inactive']] = None

class UserResponse(UserBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    full_name: str
    status: Literal['active', 'inactive']
    last_login: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

class UserListResponse(BaseModel):
    items: List[UserResponse]
    total: int
    page: int

# Class Schemas
class ClassBase(BaseModel):
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(None, max_length=500)
    start_date: Optional[date] = None
    end_date: Optional[date] = None

class CreateClassRequest(ClassBase):
    code: str = Field(..., max_length=20)
    teacher_id: str

class UpdateClassRequest(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    description: Optional[str] = Field(None, max_length=500)
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    status: Optional[Literal['active', 'inactive']] = None

class ClassResponse(ClassBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    code: str
    teacher_id: str
    teacher_name: Optional[str] = None
    status: Literal['active', 'inactive']
    student_count: int
    created_at: datetime
    updated_at: datetime

class ClassListResponse(BaseModel):
    items: List[ClassResponse]
    total: int
    page: int
    page_size: int

# Session Schemas
class SessionBase(BaseModel):
    title: str = Field(..., max_length=100)
    description: Optional[str] = Field(None, max_length=500)
    scheduled_date: date
    start_time: str = Field(..., pattern=r'^([01]?[0-9]|2[0-3]):[0-5][0-9]$')
    end_time: str = Field(..., pattern=r'^([01]?[0-9]|2[0-3]):[0-5][0-9]$')

class CreateSessionRequest(SessionBase):
    class_id: str

class UpdateSessionRequest(BaseModel):
    title: Optional[str] = Field(None, max_length=100)
    description: Optional[str] = Field(None, max_length=500)
    scheduled_date: Optional[date] = None
    start_time: Optional[str] = Field(None, pattern=r'^([01]?[0-9]|2[0-3]):[0-5][0-9]$')
    end_time: Optional[str] = Field(None, pattern=r'^([01]?[0-9]|2[0-3]):[0-5][0-9]$')
    status: Optional[Literal['active', 'completed', 'cancelled']] = None

class SessionResponse(SessionBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    class_id: str
    class_name: Optional[str] = None
    status: Literal['active', 'completed', 'cancelled']
    attendance_count: int
    total_students: int
    qr_code_active: bool
    created_at: datetime
    updated_at: datetime

class SessionListResponse(BaseModel):
    items: List[SessionResponse]
    total: int

# QR Code Schemas
class QRCodeResponse(BaseModel):
    qr_code: str
    token: str
    expires_at: datetime
    session_id: str

# Attendance Schemas
class MarkAttendanceRequest(BaseModel):
    session_id: str
    student_id: str
    status: Literal['present', 'absent', 'late']
    notes: Optional[str] = Field(None, max_length=500)

class BulkAttendanceRecord(BaseModel):
    student_id: str
    status: Literal['present', 'absent', 'late']
    notes: Optional[str] = Field(None, max_length=500)

class BulkAttendanceRequest(BaseModel):
    session_id: str
    attendance_records: List[BulkAttendanceRecord]

class QRScanRequest(BaseModel):
    token: str
    student_id: str

class AttendanceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    session_id: str
    student_id: str
    student_name: Optional[str] = None
    status: Literal['present', 'absent', 'late']
    method: Literal['manual', 'qr_code']
    marked_by: str
    marked_at: datetime
    notes: Optional[str] = Field(None, max_length=500)
    created_at: datetime

class AttendanceListResponse(BaseModel):
    items: List[AttendanceResponse]
    total: int

class BulkAttendanceResult(BaseModel):
    student_id: str
    success: bool
    error: Optional[str] = None
    attendance: Optional[AttendanceResponse] = None

class BulkAttendanceResponse(BaseModel):
    success_count: int
    failed_count: int
    results: List[BulkAttendanceResult]

# Appeal Schemas
class CreateAppealRequest(BaseModel):
    session_id: str
    student_id: str
    reason: str = Field(..., max_length=1000)
    evidence_url: Optional[str] = None

class UpdateAppealRequest(BaseModel):
    status: Literal['approved', 'rejected']
    reviewer_notes: Optional[str] = Field(None, max_length=500)

class AppealResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    session_id: str
    student_id: str
    student_name: Optional[str] = None
    session_title: Optional[str] = None
    class_name: Optional[str] = None
    reason: str
    evidence_url: Optional[str] = None
    status: Literal['pending', 'approved', 'rejected']
    reviewed_by: Optional[str] = None
    reviewer_name: Optional[str] = None
    reviewer_notes: Optional[str] = None
    reviewed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

class AppealListResponse(BaseModel):
    items: List[AppealResponse]
    total: int
    page: int

# Report Schemas
class AttendanceReportSummary(BaseModel):
    total_sessions: int
    total_students: int
    attendance_rate: float
    present_count: int
    absent_count: int
    late_count: int

class AttendanceReportDetail(BaseModel):
    student_id: str
    student_name: str
    total_sessions: int
    attended: int
    absent: int
    late: int
    attendance_rate: float

class AttendanceReportResponse(BaseModel):
    summary: AttendanceReportSummary
    details: List[AttendanceReportDetail]