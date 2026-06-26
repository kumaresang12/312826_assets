from datetime import datetime, date
from typing import Optional, List, Any, Literal
from pydantic import BaseModel, Field, ConfigDict, EmailStr


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Student Schemas
class StudentCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    full_name: str = Field(..., max_length=200)
    email: str = Field(..., max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    grade_level: Literal["9", "10", "11", "12"]
    emergency_contact_name: Optional[str] = Field(default=None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)
    status: Literal["active", "inactive", "graduated", "transferred"] = "active"


class StudentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    full_name: Optional[str] = Field(default=None, max_length=200)
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    grade_level: Optional[Literal["9", "10", "11", "12"]] = None
    emergency_contact_name: Optional[str] = Field(default=None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)
    status: Optional[Literal["active", "inactive", "graduated", "transferred"]] = None


class StudentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_number: str
    full_name: str
    email: str
    phone: Optional[str] = None
    grade_level: Literal["9", "10", "11", "12"]
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None
    status: Literal["active", "inactive", "graduated", "transferred"]
    enrolled_classes_count: int = 0
    created_at: datetime
    updated_at: datetime


# Class Schemas
class ClassCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    class_name: str = Field(..., max_length=200)
    course_code: str = Field(..., max_length=20)
    teacher_name: str = Field(..., max_length=200)
    schedule: Optional[str] = Field(default=None, max_length=100)
    academic_period: str = Field(..., max_length=50)
    room_number: Optional[str] = Field(default=None, max_length=20)


class ClassUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    class_name: Optional[str] = Field(default=None, max_length=200)
    course_code: Optional[str] = Field(default=None, max_length=20)
    teacher_name: Optional[str] = Field(default=None, max_length=200)
    schedule: Optional[str] = Field(default=None, max_length=100)
    academic_period: Optional[str] = Field(default=None, max_length=50)
    room_number: Optional[str] = Field(default=None, max_length=20)


class ClassResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    class_name: str
    course_code: str
    teacher_name: str
    schedule: Optional[str] = None
    academic_period: str
    room_number: Optional[str] = None
    enrollment_count: int = 0
    created_at: datetime
    updated_at: datetime


# Enrollment Schemas
class EnrollmentCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    student_id: str


class EnrollmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    class_id: str
    student_id: str
    enrolled_at: datetime


# Attendance Schemas
class AttendanceCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    student_id: str
    class_id: str
    date: date
    time_in: Optional[str] = None
    status: Literal["present", "absent", "late", "excused"]
    notes: Optional[str] = Field(default=None, max_length=500)


class AttendanceUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    time_in: Optional[str] = None
    status: Optional[Literal["present", "absent", "late", "excused"]] = None
    notes: Optional[str] = Field(default=None, max_length=500)


class AttendanceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    student_name: str
    class_id: str
    class_name: str
    date: date
    time_in: Optional[str] = None
    status: Literal["present", "absent", "late", "excused"]
    notes: Optional[str] = None
    recorded_by: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class BulkAttendanceRecord(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    student_id: str
    status: Literal["present", "absent", "late", "excused"]
    time_in: Optional[str] = None
    notes: Optional[str] = Field(default=None, max_length=500)


class BulkAttendanceCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    class_id: str
    date: date
    records: List[BulkAttendanceRecord]


class BulkAttendanceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    created_count: int
    records: List[AttendanceResponse]


# Dashboard Stats
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    date: date
    total_students: int
    total_classes: int
    present_count: int
    absent_count: int
    late_count: int
    excused_count: int
    attendance_rate: float
    classes_needing_attendance: int


# Report Schemas
class StudentSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    student_id: str
    student_name: str
    present_days: int
    absent_days: int
    late_days: int
    excused_days: int
    attendance_rate: float


class StatusBreakdown(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    present: int
    absent: int
    late: int
    excused: int


class AttendanceSummaryReport(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    date_from: date
    date_to: date
    total_records: int
    overall_attendance_rate: float
    status_breakdown: StatusBreakdown
    student_summaries: List[StudentSummary]


# Paginated Response Schemas
class PaginatedStudentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[StudentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedClassResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ClassResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedAttendanceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AttendanceResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class ClassStudentsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[StudentResponse]
    total: int