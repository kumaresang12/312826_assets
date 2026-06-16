from pydantic import BaseModel, ConfigDict, Field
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
    first_name: str = Field(max_length=50)
    last_name: str = Field(max_length=50)
    middle_name: Optional[str] = Field(default=None, max_length=50)
    date_of_birth: date
    grade_level: Literal["K", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"]
    enrollment_status: Literal["active", "inactive", "transferred", "graduated"]
    email: Optional[str] = Field(default=None, max_length=100)
    phone: Optional[str] = Field(default=None, max_length=20)
    address: Optional[str] = Field(default=None, max_length=255)
    emergency_contact_name: Optional[str] = Field(default=None, max_length=100)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)
    emergency_contact_relationship: Optional[str] = Field(default=None, max_length=50)
    has_iep: bool = False
    has_504_plan: bool = False
    accommodation_notes: Optional[str] = Field(default=None, max_length=1000)


class StudentCreate(StudentBase):
    pass


class StudentUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=50)
    last_name: Optional[str] = Field(default=None, max_length=50)
    middle_name: Optional[str] = Field(default=None, max_length=50)
    date_of_birth: Optional[date] = None
    grade_level: Optional[Literal["K", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"]] = None
    enrollment_status: Optional[Literal["active", "inactive", "transferred", "graduated"]] = None
    email: Optional[str] = Field(default=None, max_length=100)
    phone: Optional[str] = Field(default=None, max_length=20)
    address: Optional[str] = Field(default=None, max_length=255)
    emergency_contact_name: Optional[str] = Field(default=None, max_length=100)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)
    emergency_contact_relationship: Optional[str] = Field(default=None, max_length=50)
    has_iep: Optional[bool] = None
    has_504_plan: Optional[bool] = None
    accommodation_notes: Optional[str] = Field(default=None, max_length=1000)


class StudentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_number: str
    first_name: str
    last_name: str
    middle_name: Optional[str] = None
    full_name: str
    date_of_birth: date
    grade_level: str
    enrollment_status: str
    email: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None
    emergency_contact_relationship: Optional[str] = None
    has_iep: bool
    has_504_plan: bool
    has_accommodation: bool
    accommodation_notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class StudentListResponse(BaseModel):
    items: List[StudentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Class Schemas
class ClassBase(BaseModel):
    class_name: str = Field(max_length=100)
    subject: str = Field(max_length=50)
    period: int = Field(ge=1, le=10)
    room_number: str = Field(max_length=20)
    teacher_name: Optional[str] = Field(default=None, max_length=100)
    grade_level: Optional[Literal["K", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"]] = None
    max_capacity: int = Field(default=30, ge=1, le=50)
    schedule_days: Optional[str] = Field(default=None, max_length=20)


class ClassCreate(ClassBase):
    pass


class ClassUpdate(BaseModel):
    class_name: Optional[str] = Field(default=None, max_length=100)
    subject: Optional[str] = Field(default=None, max_length=50)
    period: Optional[int] = Field(default=None, ge=1, le=10)
    room_number: Optional[str] = Field(default=None, max_length=20)
    teacher_name: Optional[str] = Field(default=None, max_length=100)
    grade_level: Optional[Literal["K", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"]] = None
    max_capacity: Optional[int] = Field(default=None, ge=1, le=50)
    schedule_days: Optional[str] = Field(default=None, max_length=20)


class ClassResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    class_name: str
    subject: str
    period: int
    room_number: str
    teacher_name: Optional[str] = None
    grade_level: Optional[str] = None
    max_capacity: int
    current_enrollment: int
    schedule_days: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ClassListResponse(BaseModel):
    items: List[ClassResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Enrollment Schemas
class EnrollmentCreate(BaseModel):
    student_id: str


class EnrollmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    class_id: str
    student_id: str
    student_name: str
    student_number: str
    enrolled_at: datetime


class EnrollmentListResponse(BaseModel):
    items: List[EnrollmentResponse]
    total: int


# Attendance Record Schemas
class AttendanceRecordBase(BaseModel):
    student_id: str
    class_id: str
    date: date
    status: Literal["present", "absent", "late", "excused", "unexcused"]
    reason_code: Optional[Literal["illness", "family_emergency", "appointment", "school_activity", "transportation", "other"]] = None
    notes: Optional[str] = Field(default=None, max_length=500)
    arrival_time: Optional[str] = None


class AttendanceRecordCreate(AttendanceRecordBase):
    pass


class AttendanceBatchRecordCreate(BaseModel):
    student_id: str
    status: Literal["present", "absent", "late", "excused", "unexcused"]
    reason_code: Optional[Literal["illness", "family_emergency", "appointment", "school_activity", "transportation", "other"]] = None
    notes: Optional[str] = Field(default=None, max_length=500)
    arrival_time: Optional[str] = None


class AttendanceBatchCreate(BaseModel):
    class_id: str
    date: date
    records: List[AttendanceBatchRecordCreate]


class AttendanceRecordUpdate(BaseModel):
    status: Optional[Literal["present", "absent", "late", "excused", "unexcused"]] = None
    reason_code: Optional[Literal["illness", "family_emergency", "appointment", "school_activity", "transportation", "other"]] = None
    notes: Optional[str] = Field(default=None, max_length=500)
    arrival_time: Optional[str] = None


class AttendanceRecordResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    student_name: str
    student_number: str
    class_id: str
    class_name: str
    date: date
    status: str
    reason_code: Optional[str] = None
    notes: Optional[str] = None
    arrival_time: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class AttendanceRecordListResponse(BaseModel):
    items: List[AttendanceRecordResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class AttendanceBatchResponse(BaseModel):
    created_count: int
    records: List[AttendanceRecordResponse]


# Attendance Summary
class AttendanceSummary(BaseModel):
    student_id: str
    student_name: str
    total_days: int
    present_count: int
    absent_count: int
    late_count: int
    excused_count: int
    unexcused_count: int
    attendance_rate: float
    is_chronic_absence: bool


# Dashboard Schemas
class DashboardStats(BaseModel):
    date: date
    total_students: int
    total_classes: int
    attendance_taken_today: int
    attendance_pending_today: int
    present_today: int
    absent_today: int
    late_today: int
    daily_attendance_rate: float
    chronic_absence_count: int
    students_with_accommodations: int


class ChronicAbsenceRecord(BaseModel):
    student_id: str
    student_name: str
    student_number: str
    grade_level: str
    total_days: int
    absent_days: int
    absence_rate: float
    has_accommodation: bool
    last_absence_date: Optional[date] = None


class ChronicAbsenceListResponse(BaseModel):
    items: List[ChronicAbsenceRecord]
    total: int
    page: int
    page_size: int
    total_pages: int


class AttendanceTrendPoint(BaseModel):
    date: date
    attendance_rate: float
    present_count: int
    absent_count: int
    total_count: int


class AttendanceTrendResponse(BaseModel):
    data_points: List[AttendanceTrendPoint]


# Report Schemas
class ReportCreate(BaseModel):
    report_type: Literal["daily_attendance", "weekly_summary", "monthly_summary", "chronic_absence", "compliance"]
    title: Optional[str] = Field(default=None, max_length=200)
    start_date: date
    end_date: date
    class_id: Optional[str] = None
    grade_level: Optional[Literal["K", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"]] = None
    include_details: bool = True


class ReportResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    report_number: str
    report_type: str
    title: Optional[str] = None
    status: str
    start_date: date
    end_date: date
    class_id: Optional[str] = None
    class_name: Optional[str] = None
    grade_level: Optional[str] = None
    include_details: bool
    file_url: Optional[str] = None
    error_message: Optional[str] = None
    created_at: datetime
    completed_at: Optional[datetime] = None


class ReportListResponse(BaseModel):
    items: List[ReportResponse]
    total: int
    page: int
    page_size: int
    total_pages: int