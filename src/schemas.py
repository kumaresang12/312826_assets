from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, ConfigDict, Field


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Class schemas
class ClassBase(BaseModel):
    name: str = Field(..., max_length=100)
    section: str = Field(..., max_length=20)
    academic_year: str = Field(..., max_length=20)


class ClassCreate(ClassBase):
    pass


class ClassUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    section: Optional[str] = Field(default=None, max_length=20)
    academic_year: Optional[str] = Field(default=None, max_length=20)


class ClassResponse(ClassBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_count: int = 0
    created_at: datetime
    updated_at: datetime


# Student schemas
class StudentBase(BaseModel):
    name: str = Field(..., max_length=200)
    roll_number: str = Field(..., max_length=20)


class StudentCreate(StudentBase):
    class_id: str
    email: Optional[str] = Field(default=None, max_length=255)


class StudentUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    roll_number: Optional[str] = Field(default=None, max_length=20)
    email: Optional[str] = Field(default=None, max_length=255)
    is_active: Optional[bool] = None


class StudentResponse(StudentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    class_id: str
    class_name: Optional[str] = None
    email: Optional[str] = None
    is_active: bool = True
    created_at: datetime
    updated_at: datetime


class StudentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[StudentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Attendance record item
class AttendanceRecordItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    student_id: str
    student_name: Optional[str] = None
    roll_number: Optional[str] = None
    status: Literal["present", "absent"]


# Attendance schemas
class AttendanceCreate(BaseModel):
    class_id: str
    date: date
    records: List[AttendanceRecordItem]


class AttendanceUpdate(BaseModel):
    records: List[AttendanceRecordItem]


class AttendanceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    class_id: str
    class_name: Optional[str] = None
    date: date
    records: List[AttendanceRecordItem]
    status: Literal["draft", "submitted"]
    present_count: int = 0
    absent_count: int = 0
    total_count: int = 0
    is_editable: bool = True
    submitted_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class AttendanceListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AttendanceResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Attendance draft schemas
class AttendanceDraftCreate(BaseModel):
    date: date
    records: List[AttendanceRecordItem]


class AttendanceDraftResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    class_id: str
    date: date
    records: List[AttendanceRecordItem]
    last_saved_at: datetime


# Audit log schemas
class AuditLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    attendance_id: str
    action_type: Literal["CREATE", "EDIT"]
    old_values: Optional[dict[str, Any]] = None
    new_values: dict[str, Any]
    created_at: datetime


# Dashboard schemas
class RecentAttendanceItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    class_id: str
    class_name: str
    date: date
    present_count: int
    absent_count: int
    status: Literal["draft", "submitted"]


class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_classes: int
    total_students: int
    attendance_today: int
    pending_attendance_today: int
    average_attendance_rate: float
    recent_attendance: List[RecentAttendanceItem]