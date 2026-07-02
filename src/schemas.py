from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime, date

# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# Dashboard Stats
class DashboardTrend(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    date: date
    attendance_rate: float

class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_students: int = Field(..., ge=0)
    present_today: int = Field(..., ge=0)
    absent_today: int = Field(..., ge=0)
    tardy_today: int = Field(..., ge=0)
    attendance_rate: float = Field(..., ge=0, le=100)
    chronic_absenteeism_rate: float = Field(..., ge=0, le=100)
    recent_trends: Optional[List[DashboardTrend]] = None

# Class schemas
class ClassBase(BaseModel):
    name: str = Field(..., max_length=100)
    grade_level: str = Field(..., max_length=10)
    subject: Optional[str] = Field(None, max_length=50)
    room_number: Optional[str] = Field(None, max_length=20)
    campus_id: str
    teacher_id: str
    capacity: Optional[int] = Field(None, ge=1, le=50)
    schedule: Optional[str] = Field(None, max_length=200)

class ClassCreateRequest(ClassBase):
    pass

class ClassUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(None, max_length=100)
    subject: Optional[str] = Field(None, max_length=50)
    room_number: Optional[str] = Field(None, max_length=20)
    capacity: Optional[int] = Field(None, ge=1, le=50)
    schedule: Optional[str] = Field(None, max_length=200)

class ClassResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str = Field(..., max_length=100)
    grade_level: str = Field(..., max_length=10)
    subject: Optional[str] = Field(None, max_length=50)
    room_number: Optional[str] = Field(None, max_length=20)
    campus_id: str
    teacher_id: str
    teacher_name: Optional[str] = None
    campus_name: Optional[str] = None
    capacity: Optional[int] = Field(None, ge=1, le=50)
    enrolled_count: Optional[int] = Field(None, ge=0)
    schedule: Optional[str] = Field(None, max_length=200)
    created_at: datetime
    updated_at: datetime

class ClassListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ClassResponse]
    total: int = Field(..., ge=0)
    page: int = Field(..., ge=1)
    page_size: int = Field(..., ge=1)

# Student schemas
class StudentBase(BaseModel):
    first_name: str = Field(..., max_length=50)
    last_name: str = Field(..., max_length=50)
    middle_name: Optional[str] = Field(None, max_length=50)
    grade_level: str = Field(..., max_length=10)
    date_of_birth: Optional[date] = None
    gender: Optional[Literal['M', 'F', 'Other']] = None
    parent_email: Optional[str] = Field(None, max_length=100)
    parent_phone: Optional[str] = Field(None, max_length=20)
    emergency_contact: Optional[str] = Field(None, max_length=100)

class StudentCreateRequest(StudentBase):
    student_number: str = Field(..., max_length=20)
    campus_id: str

class StudentUpdateRequest(StudentBase):
    first_name: Optional[str] = Field(None, max_length=50)
    last_name: Optional[str] = Field(None, max_length=50)
    grade_level: Optional[str] = Field(None, max_length=10)
    status: Optional[Literal['active', 'inactive', 'transferred']] = None

class StudentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_number: str = Field(..., max_length=20)
    first_name: str = Field(..., max_length=50)
    last_name: str = Field(..., max_length=50)
    middle_name: Optional[str] = Field(None, max_length=50)
    full_name: Optional[str] = None
    grade_level: str = Field(..., max_length=10)
    date_of_birth: Optional[date] = None
    gender: Optional[Literal['M', 'F', 'Other']] = None
    campus_id: str
    campus_name: Optional[str] = None
    status: Literal['active', 'inactive', 'transferred'] = 'active'
    parent_email: Optional[str] = Field(None, max_length=100)
    parent_phone: Optional[str] = Field(None, max_length=20)
    emergency_contact: Optional[str] = Field(None, max_length=100)
    attendance_rate: Optional[float] = Field(None, ge=0, le=100)
    created_at: datetime
    updated_at: datetime

class StudentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[StudentResponse]
    total: int = Field(..., ge=0)
    page: int = Field(..., ge=1)
    page_size: int = Field(..., ge=1)

# Attendance schemas
class AttendanceRecord(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    student_id: str
    status: Literal['present', 'absent', 'tardy', 'excused']
    notes: Optional[str] = Field(None, max_length=500)

class AttendanceMarkRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    date: date
    records: List[AttendanceRecord]

class AttendanceUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Optional[Literal['present', 'absent', 'tardy', 'excused']] = None
    notes: Optional[str] = Field(None, max_length=500)

class AttendanceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    student_name: Optional[str] = None
    class_id: str
    class_name: Optional[str] = None
    date: date
    status: Literal['present', 'absent', 'tardy', 'excused']
    notes: Optional[str] = Field(None, max_length=500)
    marked_by: Optional[str] = None
    marked_by_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime

class AttendanceMarkResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    marked_count: int = Field(..., ge=0)
    records: List[AttendanceResponse]

class AttendanceListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AttendanceResponse]
    total: int = Field(..., ge=0)
    page: int = Field(..., ge=1)
    page_size: int = Field(..., ge=1)

# Class attendance schemas
class ClassAttendanceStudent(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    student_id: str
    student_name: str
    student_number: Optional[str] = None
    status: Literal['present', 'absent', 'tardy', 'excused']
    notes: Optional[str] = None
    attendance_id: Optional[str] = None

class AttendanceSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_students: int = Field(..., ge=0)
    present: int = Field(..., ge=0)
    absent: int = Field(..., ge=0)
    tardy: int = Field(..., ge=0)
    excused: int = Field(..., ge=0)

class ClassAttendanceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    class_id: str
    class_name: Optional[str] = None
    date: date
    students: List[ClassAttendanceStudent]
    summary: Optional[AttendanceSummary] = None

# Student attendance schemas
class StudentAttendanceSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_days: int = Field(..., ge=0)
    present: int = Field(..., ge=0)
    absent: int = Field(..., ge=0)
    tardy: int = Field(..., ge=0)
    excused: int = Field(..., ge=0)
    attendance_rate: float = Field(..., ge=0, le=100)

class StudentAttendanceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    student_id: str
    student_name: Optional[str] = None
    records: List[AttendanceResponse]
    summary: Optional[StudentAttendanceSummary] = None

# Notification schemas
class NotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    student_name: Optional[str] = None
    type: Literal['sms', 'email', 'push', 'voice']
    status: Literal['pending', 'sent', 'delivered', 'failed'] = 'pending'
    message: str = Field(..., max_length=1000)
    recipient: Optional[str] = Field(None, max_length=100)
    sent_at: Optional[datetime] = None
    delivered_at: Optional[datetime] = None
    error_message: Optional[str] = Field(None, max_length=500)
    created_at: datetime
    updated_at: datetime

class NotificationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[NotificationResponse]
    total: int = Field(..., ge=0)
    page: int = Field(..., ge=1)
    page_size: int = Field(..., ge=1)