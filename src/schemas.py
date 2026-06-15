from pydantic import BaseModel, ConfigDict, Field, EmailStr
from typing import Optional, List, Literal, Any
from datetime import datetime, date


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Student Schemas
class StudentBase(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    email: str = Field(max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    date_of_birth: date
    program: str = Field(max_length=100)
    enrollment_date: Optional[date] = None
    address: Optional[str] = Field(default=None, max_length=500)
    emergency_contact_name: Optional[str] = Field(default=None, max_length=100)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)
    status: Optional[Literal["active", "inactive", "graduated", "suspended"]] = "active"


class StudentCreate(StudentBase):
    pass


class StudentUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    program: Optional[str] = Field(default=None, max_length=100)
    address: Optional[str] = Field(default=None, max_length=500)
    emergency_contact_name: Optional[str] = Field(default=None, max_length=100)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)
    status: Optional[Literal["active", "inactive", "graduated", "suspended"]] = None


class StudentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_number: str
    first_name: str
    last_name: str
    email: str
    phone: Optional[str] = None
    date_of_birth: date
    program: str
    enrollment_date: Optional[date] = None
    address: Optional[str] = None
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None
    status: Literal["active", "inactive", "graduated", "suspended"]
    attendance_rate: Optional[float] = None
    created_at: datetime
    updated_at: datetime


class StudentListResponse(BaseModel):
    items: List[StudentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Course Schemas
class CourseBase(BaseModel):
    name: str = Field(max_length=200)
    course_code: str = Field(max_length=20)
    description: Optional[str] = Field(default=None, max_length=1000)
    instructor_name: Optional[str] = Field(default=None, max_length=100)
    start_date: date
    end_date: date
    schedule: Optional[str] = Field(default=None, max_length=200)
    room: Optional[str] = Field(default=None, max_length=50)
    capacity: Optional[int] = Field(default=None, ge=1, le=500)
    status: Optional[Literal["active", "inactive", "archived"]] = "active"


class CourseCreate(CourseBase):
    pass


class CourseUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    instructor_name: Optional[str] = Field(default=None, max_length=100)
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    schedule: Optional[str] = Field(default=None, max_length=200)
    room: Optional[str] = Field(default=None, max_length=50)
    capacity: Optional[int] = Field(default=None, ge=1, le=500)
    status: Optional[Literal["active", "inactive", "archived"]] = None


class CourseResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    course_code: str
    description: Optional[str] = None
    instructor_name: Optional[str] = None
    start_date: date
    end_date: date
    schedule: Optional[str] = None
    room: Optional[str] = None
    capacity: Optional[int] = None
    enrolled_count: Optional[int] = None
    status: Literal["active", "inactive", "archived"]
    created_at: datetime
    updated_at: datetime


class CourseListResponse(BaseModel):
    items: List[CourseResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Attendance Schemas
class AttendanceCreate(BaseModel):
    student_id: str
    course_id: str
    status: Literal["present", "absent", "late", "excused"]
    method: Literal["biometric", "qr_code", "manual"]
    notes: Optional[str] = Field(default=None, max_length=500)
    recorded_at: Optional[datetime] = None


class AttendanceUpdate(BaseModel):
    status: Optional[Literal["present", "absent", "late", "excused"]] = None
    notes: Optional[str] = Field(default=None, max_length=500)


class AttendanceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    student_name: Optional[str] = None
    student_number: Optional[str] = None
    course_id: str
    course_name: Optional[str] = None
    course_code: Optional[str] = None
    status: Literal["present", "absent", "late", "excused"]
    method: Literal["biometric", "qr_code", "manual"]
    notes: Optional[str] = None
    recorded_at: datetime
    created_at: datetime
    updated_at: datetime


class AttendanceListResponse(BaseModel):
    items: List[AttendanceResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class BulkAttendanceRecord(BaseModel):
    student_id: str
    status: Literal["present", "absent", "late", "excused"]
    notes: Optional[str] = Field(default=None, max_length=500)


class BulkAttendanceCreate(BaseModel):
    course_id: str
    records: List[BulkAttendanceRecord]
    method: Optional[Literal["biometric", "qr_code", "manual"]] = "manual"


class BulkAttendanceResponse(BaseModel):
    created_count: int
    records: List[AttendanceResponse]


# Leave Request Schemas
class LeaveRequestCreate(BaseModel):
    student_id: str
    leave_type: Literal["sick", "personal", "family_emergency", "other"]
    start_date: date
    end_date: date
    reason: str = Field(max_length=1000)
    supporting_document_url: Optional[str] = Field(default=None, max_length=500)


class LeaveRequestUpdate(BaseModel):
    leave_type: Optional[Literal["sick", "personal", "family_emergency", "other"]] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    reason: Optional[str] = Field(default=None, max_length=1000)
    supporting_document_url: Optional[str] = Field(default=None, max_length=500)


class LeaveRequestResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    request_number: str
    student_id: str
    student_name: Optional[str] = None
    student_number: Optional[str] = None
    leave_type: Literal["sick", "personal", "family_emergency", "other"]
    start_date: date
    end_date: date
    duration_days: Optional[int] = None
    reason: str
    supporting_document_url: Optional[str] = None
    status: Literal["pending", "approved", "rejected"]
    reviewer_notes: Optional[str] = None
    reviewed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class LeaveRequestListResponse(BaseModel):
    items: List[LeaveRequestResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class ApproveRequest(BaseModel):
    reviewer_notes: Optional[str] = Field(default=None, max_length=500)


class RejectRequest(BaseModel):
    rejection_reason: str = Field(max_length=500)


# Dashboard Schemas
class AttendanceByStatus(BaseModel):
    present: int = 0
    absent: int = 0
    late: int = 0
    excused: int = 0


class DashboardStats(BaseModel):
    total_students: int
    active_students: int
    total_courses: int
    active_courses: int
    today_attendance_count: int
    today_attendance_rate: float
    pending_leave_requests: int
    weekly_attendance_rate: float
    monthly_attendance_rate: float
    attendance_by_status: AttendanceByStatus


class TrendDataPoint(BaseModel):
    date: date
    present_count: int
    absent_count: int
    late_count: int
    excused_count: int
    attendance_rate: float


class AttendanceTrendResponse(BaseModel):
    data_points: List[TrendDataPoint]


class ReportPeriod(BaseModel):
    from_date: date = Field(alias="from")
    to_date: date = Field(alias="to")

    model_config = ConfigDict(populate_by_name=True)


class ReportSummary(BaseModel):
    total_records: int
    present_count: int
    absent_count: int
    late_count: int
    excused_count: int
    overall_attendance_rate: float


class AttendanceReport(BaseModel):
    report_period: ReportPeriod
    summary: ReportSummary
    records: List[AttendanceResponse]


class HealthResponse(BaseModel):
    status: str
    timestamp: datetime