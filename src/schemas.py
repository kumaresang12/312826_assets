from datetime import datetime, date
from typing import Optional, List, Any, Literal
from pydantic import BaseModel, ConfigDict, Field, field_validator


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Student Schemas
class StudentBase(BaseModel):
    first_name: str = Field(..., min_length=1, max_length=100)
    last_name: str = Field(..., min_length=1, max_length=100)
    email: str = Field(..., max_length=255)
    phone: Optional[str] = Field(None, max_length=20)
    date_of_birth: Optional[date] = None
    grade_level: Literal["freshman", "sophomore", "junior", "senior"]
    class_id: Optional[str] = None
    photo_url: Optional[str] = Field(None, max_length=500)
    emergency_contact_name: Optional[str] = Field(None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(None, max_length=20)
    status: Literal["active", "inactive", "graduated", "transferred"]
    enrollment_date: date
    notes: Optional[str] = Field(None, max_length=1000)


class StudentCreate(StudentBase):
    pass


class StudentUpdate(BaseModel):
    first_name: Optional[str] = Field(None, min_length=1, max_length=100)
    last_name: Optional[str] = Field(None, min_length=1, max_length=100)
    email: Optional[str] = Field(None, max_length=255)
    phone: Optional[str] = Field(None, max_length=20)
    date_of_birth: Optional[date] = None
    grade_level: Optional[Literal["freshman", "sophomore", "junior", "senior"]] = None
    class_id: Optional[str] = None
    photo_url: Optional[str] = Field(None, max_length=500)
    emergency_contact_name: Optional[str] = Field(None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(None, max_length=20)
    status: Optional[Literal["active", "inactive", "graduated", "transferred"]] = None
    notes: Optional[str] = Field(None, max_length=1000)


class StudentResponse(StudentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_number: str
    class_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class StudentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[StudentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Class Schemas
class ClassBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = Field(None, max_length=500)
    academic_year: str = Field(..., min_length=9, max_length=9, pattern=r"^\d{4}-\d{4}$")
    room_number: Optional[str] = Field(None, max_length=20)
    schedule: Optional[str] = Field(None, max_length=100)
    capacity: int = Field(..., ge=1, le=500)
    status: Literal["active", "inactive", "archived"]


class ClassCreate(ClassBase):
    pass


class ClassUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=100)
    description: Optional[str] = Field(None, max_length=500)
    academic_year: Optional[str] = Field(None, min_length=9, max_length=9, pattern=r"^\d{4}-\d{4}$")
    room_number: Optional[str] = Field(None, max_length=20)
    schedule: Optional[str] = Field(None, max_length=100)
    capacity: Optional[int] = Field(None, ge=1, le=500)
    status: Optional[Literal["active", "inactive", "archived"]] = None


class ClassResponse(ClassBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    class_code: str
    student_count: int = 0
    created_at: datetime
    updated_at: datetime


class ClassListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ClassResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class ClassStudentsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[StudentResponse]
    total: int


# Attendance Schemas
class AttendanceRecordBase(BaseModel):
    student_id: str
    class_id: str
    attendance_date: date
    status: Literal["present", "absent", "late", "excused", "early_departure"]
    check_in_time: Optional[str] = None
    check_out_time: Optional[str] = None
    notes: Optional[str] = Field(None, max_length=500)
    recorded_by: Optional[str] = Field(None, max_length=100)


class AttendanceCreate(AttendanceRecordBase):
    pass


class AttendanceUpdate(BaseModel):
    status: Optional[Literal["present", "absent", "late", "excused", "early_departure"]] = None
    check_in_time: Optional[str] = None
    check_out_time: Optional[str] = None
    notes: Optional[str] = Field(None, max_length=500)
    version: Optional[int] = Field(None, ge=1)


class AttendanceRecordResponse(AttendanceRecordBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_name: str
    student_number: str
    class_name: str
    version: int
    created_at: datetime
    updated_at: datetime


class AttendanceListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AttendanceRecordResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Bulk Attendance Schemas
class BulkAttendanceRecordItem(BaseModel):
    student_id: str
    status: Literal["present", "absent", "late", "excused", "early_departure"]
    check_in_time: Optional[str] = None
    notes: Optional[str] = Field(None, max_length=500)


class BulkAttendanceCreate(BaseModel):
    class_id: str
    attendance_date: date
    records: List[BulkAttendanceRecordItem] = Field(..., min_length=1)
    recorded_by: Optional[str] = Field(None, max_length=100)


class BulkAttendanceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    success: bool
    created_count: int
    updated_count: int
    validation_passed: bool
    records: List[AttendanceRecordResponse]


class ValidationResult(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    is_valid: bool
    total_students_in_class: int
    records_provided: int
    missing_students: List[str]
    duplicate_records: List[str]
    invalid_students: List[str]
    errors: List[str]


# Report Schemas
class WeeklyTrendItem(BaseModel):
    date: date
    attendance_rate: float


class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    date: date
    total_students: int
    total_classes: int
    attendance_recorded_today: int
    present_today: int
    absent_today: int
    late_today: int
    excused_today: int
    attendance_rate_today: float
    classes_completed_today: int
    classes_pending_today: int
    weekly_trend: List[WeeklyTrendItem]


class SummaryByStatus(BaseModel):
    present: int = 0
    absent: int = 0
    late: int = 0
    excused: int = 0
    early_departure: int = 0


class AttendanceSummaryDataItem(BaseModel):
    period: str
    total_records: int
    present: int
    absent: int
    late: int
    excused: int
    attendance_rate: float


class AttendanceSummaryReport(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    date_from: date
    date_to: date
    total_school_days: int
    overall_attendance_rate: float
    summary_by_status: SummaryByStatus
    data: List[AttendanceSummaryDataItem]


class StudentAttendanceReport(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    student: StudentResponse
    date_from: date
    date_to: date
    total_school_days: int
    days_present: int
    days_absent: int
    days_late: int
    days_excused: int
    attendance_rate: float
    recent_absences: List[AttendanceRecordResponse]