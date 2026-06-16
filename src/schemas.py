from pydantic import BaseModel, ConfigDict, Field, field_validator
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
    student_number: str = Field(..., max_length=20)
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    email: str = Field(..., max_length=255)
    phone: Optional[str] = Field(None, max_length=20)
    date_of_birth: date
    address: Optional[str] = Field(None, max_length=500)
    city: Optional[str] = Field(None, max_length=100)
    state: Optional[str] = Field(None, max_length=50)
    zip_code: Optional[str] = Field(None, max_length=20)
    program: Optional[str] = Field(None, max_length=200)
    major: Optional[str] = Field(None, max_length=200)
    enrollment_date: Optional[date] = None
    expected_graduation: Optional[date] = None
    status: Optional[Literal['active', 'inactive', 'graduated', 'suspended', 'withdrawn']] = 'active'
    emergency_contact_name: Optional[str] = Field(None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(None, max_length=20)
    emergency_contact_relationship: Optional[str] = Field(None, max_length=50)


class StudentCreateRequest(StudentBase):
    pass


class StudentUpdateRequest(BaseModel):
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    email: Optional[str] = Field(None, max_length=255)
    phone: Optional[str] = Field(None, max_length=20)
    address: Optional[str] = Field(None, max_length=500)
    city: Optional[str] = Field(None, max_length=100)
    state: Optional[str] = Field(None, max_length=50)
    zip_code: Optional[str] = Field(None, max_length=20)
    program: Optional[str] = Field(None, max_length=200)
    major: Optional[str] = Field(None, max_length=200)
    expected_graduation: Optional[date] = None
    status: Optional[Literal['active', 'inactive', 'graduated', 'suspended', 'withdrawn']] = None
    emergency_contact_name: Optional[str] = Field(None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(None, max_length=20)
    emergency_contact_relationship: Optional[str] = Field(None, max_length=50)


class StudentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_number: str
    first_name: str
    last_name: str
    email: str
    phone: Optional[str] = None
    date_of_birth: date
    address: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    zip_code: Optional[str] = None
    program: Optional[str] = None
    major: Optional[str] = None
    enrollment_date: Optional[date] = None
    expected_graduation: Optional[date] = None
    status: Literal['active', 'inactive', 'graduated', 'suspended', 'withdrawn']
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None
    emergency_contact_relationship: Optional[str] = None
    attendance_percentage: Optional[float] = None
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
    course_code: str = Field(..., max_length=20)
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(None, max_length=2000)
    department: str = Field(..., max_length=100)
    credits: Optional[int] = Field(None, ge=1, le=12)
    semester: Literal['fall', 'spring', 'summer']
    academic_year: str = Field(..., max_length=9)
    instructor_name: Optional[str] = Field(None, max_length=200)
    schedule: Optional[str] = Field(None, max_length=500)
    location: Optional[str] = Field(None, max_length=100)
    max_enrollment: Optional[int] = Field(None, ge=1)


class CourseCreateRequest(CourseBase):
    pass


class CourseUpdateRequest(BaseModel):
    name: Optional[str] = Field(None, max_length=200)
    description: Optional[str] = Field(None, max_length=2000)
    instructor_name: Optional[str] = Field(None, max_length=200)
    schedule: Optional[str] = Field(None, max_length=500)
    location: Optional[str] = Field(None, max_length=100)
    max_enrollment: Optional[int] = Field(None, ge=1)


class CourseResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    course_code: str
    name: str
    description: Optional[str] = None
    department: str
    credits: Optional[int] = None
    semester: Literal['fall', 'spring', 'summer']
    academic_year: str
    instructor_name: Optional[str] = None
    schedule: Optional[str] = None
    location: Optional[str] = None
    max_enrollment: Optional[int] = None
    current_enrollment: Optional[int] = None
    average_attendance: Optional[float] = None
    created_at: datetime
    updated_at: datetime


class CourseListResponse(BaseModel):
    items: List[CourseResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Enrollment Schemas
class EnrollmentCreateRequest(BaseModel):
    student_id: str


class EnrollmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    course_id: str
    student_name: Optional[str] = None
    student_number: Optional[str] = None
    course_code: Optional[str] = None
    course_name: Optional[str] = None
    enrollment_date: date
    attendance_percentage: Optional[float] = None
    created_at: datetime


class EnrollmentListResponse(BaseModel):
    items: List[EnrollmentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Attendance Schemas
class AttendanceCreateRequest(BaseModel):
    student_id: str
    course_id: str
    attendance_date: date
    status: Literal['present', 'absent', 'late', 'excused', 'sick']
    notes: Optional[str] = Field(None, max_length=500)
    minutes_late: Optional[int] = Field(None, ge=0)


class AttendanceUpdateRequest(BaseModel):
    status: Literal['present', 'absent', 'late', 'excused', 'sick']
    notes: Optional[str] = Field(None, max_length=500)
    minutes_late: Optional[int] = Field(None, ge=0)
    modification_reason: str = Field(..., max_length=500)


class AttendanceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    course_id: str
    student_name: Optional[str] = None
    student_number: Optional[str] = None
    course_code: Optional[str] = None
    course_name: Optional[str] = None
    attendance_date: date
    status: Literal['present', 'absent', 'late', 'excused', 'sick']
    notes: Optional[str] = None
    minutes_late: Optional[int] = None
    recorded_by: Optional[str] = None
    last_modified_by: Optional[str] = None
    modification_reason: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class AttendanceListResponse(BaseModel):
    items: List[AttendanceResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Bulk Attendance
class BulkAttendanceRecord(BaseModel):
    student_id: str
    status: Literal['present', 'absent', 'late', 'excused', 'sick']
    notes: Optional[str] = Field(None, max_length=500)
    minutes_late: Optional[int] = Field(None, ge=0)


class BulkAttendanceRequest(BaseModel):
    course_id: str
    attendance_date: date
    records: List[BulkAttendanceRecord]


class BulkAttendanceError(BaseModel):
    student_id: str
    error: str


class BulkAttendanceResponse(BaseModel):
    success_count: int
    failed_count: int
    records: List[AttendanceResponse]
    errors: List[BulkAttendanceError]


# Dashboard Schemas
class AttendanceByStatus(BaseModel):
    present: int = 0
    absent: int = 0
    late: int = 0
    excused: int = 0
    sick: int = 0


class DashboardOverviewResponse(BaseModel):
    total_students: int
    active_students: int
    total_courses: int
    overall_attendance_rate: float
    at_risk_student_count: int
    todays_attendance_count: int
    todays_present_count: int
    todays_absent_count: int
    attendance_by_status: AttendanceByStatus
    last_updated: datetime


class AtRiskStudentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_number: str
    first_name: str
    last_name: str
    email: str
    program: Optional[str] = None
    attendance_percentage: float
    total_absences: int
    consecutive_absences: int
    risk_level: Literal['low', 'medium', 'high', 'critical']


class AtRiskStudentListResponse(BaseModel):
    items: List[AtRiskStudentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class AttendanceTrendDataPoint(BaseModel):
    date: date
    attendance_rate: float
    present_count: int
    absent_count: int
    total_count: int


class AttendanceTrendsResponse(BaseModel):
    period: Literal['daily', 'weekly', 'monthly']
    data_points: List[AttendanceTrendDataPoint]


class CoursePerformanceResponse(BaseModel):
    course_id: str
    course_code: str
    course_name: str
    department: str
    instructor_name: Optional[str] = None
    enrolled_students: int
    attendance_rate: float
    at_risk_count: int


class CoursePerformanceListResponse(BaseModel):
    items: List[CoursePerformanceResponse]


# Report Schemas
class ReportPeriod(BaseModel):
    start_date: date
    end_date: date


class ReportSummary(BaseModel):
    total_records: int
    overall_attendance_rate: float
    by_status: AttendanceByStatus


class AttendanceReportResponse(BaseModel):
    report_period: ReportPeriod
    summary: ReportSummary
    records: List[AttendanceResponse]


# Audit Log Schemas
class AuditLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    entity_type: Literal['student', 'attendance', 'course', 'enrollment']
    entity_id: str
    action: Literal['create', 'update', 'delete']
    changes: Optional[dict[str, Any]] = None
    performed_by: Optional[str] = None
    ip_address: Optional[str] = None
    created_at: datetime


class AuditLogListResponse(BaseModel):
    items: List[AuditLogResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Health Check
class HealthResponse(BaseModel):
    status: str
    timestamp: datetime