"""Pydantic schemas for request/response validation."""
from datetime import datetime, date
from typing import Optional, List, Any, Literal
from pydantic import BaseModel, ConfigDict, Field


# Pagination
class PaginationMeta(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    page: int
    page_size: int
    total_items: int
    total_pages: int


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Student Schemas
class StudentCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    student_id_number: str = Field(max_length=50)
    first_name: str = Field(max_length=100)
    middle_name: Optional[str] = Field(default=None, max_length=100)
    last_name: str = Field(max_length=100)
    suffix: Optional[str] = Field(default=None, max_length=20)
    date_of_birth: date
    gender: Optional[Literal['male', 'female', 'other', 'prefer_not_to_say']] = None
    grade_level: str = Field(max_length=20)
    section: str = Field(max_length=50)
    enrollment_date: Optional[date] = None
    status: Optional[Literal['active', 'inactive', 'transferred', 'graduated']] = 'active'
    address_line_1: Optional[str] = Field(default=None, max_length=255)
    address_line_2: Optional[str] = Field(default=None, max_length=255)
    city: Optional[str] = Field(default=None, max_length=100)
    state: Optional[str] = Field(default=None, max_length=100)
    zip_code: Optional[str] = Field(default=None, max_length=20)
    country: Optional[str] = Field(default=None, max_length=100)
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=30)
    medical_conditions: Optional[str] = None
    allergies: Optional[str] = None
    medications: Optional[str] = None
    blood_type: Optional[Literal['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'unknown']] = None
    medical_notes: Optional[str] = None
    photo_url: Optional[str] = Field(default=None, max_length=500)


class StudentUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: Optional[str] = Field(default=None, max_length=100)
    middle_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    suffix: Optional[str] = Field(default=None, max_length=20)
    date_of_birth: Optional[date] = None
    gender: Optional[Literal['male', 'female', 'other', 'prefer_not_to_say']] = None
    grade_level: Optional[str] = Field(default=None, max_length=20)
    section: Optional[str] = Field(default=None, max_length=50)
    status: Optional[Literal['active', 'inactive', 'transferred', 'graduated']] = None
    address_line_1: Optional[str] = Field(default=None, max_length=255)
    address_line_2: Optional[str] = Field(default=None, max_length=255)
    city: Optional[str] = Field(default=None, max_length=100)
    state: Optional[str] = Field(default=None, max_length=100)
    zip_code: Optional[str] = Field(default=None, max_length=20)
    country: Optional[str] = Field(default=None, max_length=100)
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=30)
    medical_conditions: Optional[str] = None
    allergies: Optional[str] = None
    medications: Optional[str] = None
    blood_type: Optional[Literal['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'unknown']] = None
    medical_notes: Optional[str] = None
    photo_url: Optional[str] = Field(default=None, max_length=500)


class EmergencyContactResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    first_name: str
    last_name: str
    full_name: Optional[str] = None
    relationship: str
    phone_primary: str
    phone_secondary: Optional[str] = None
    email: Optional[str] = None
    is_primary: bool
    can_pickup: bool
    receive_notifications: bool
    priority: int
    created_at: datetime
    updated_at: datetime


class StudentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id_number: str
    first_name: str
    middle_name: Optional[str] = None
    last_name: str
    suffix: Optional[str] = None
    full_name: Optional[str] = None
    date_of_birth: date
    gender: Optional[Literal['male', 'female', 'other', 'prefer_not_to_say']] = None
    grade_level: str
    section: str
    enrollment_date: Optional[date] = None
    status: Literal['active', 'inactive', 'transferred', 'graduated']
    address_line_1: Optional[str] = None
    address_line_2: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    zip_code: Optional[str] = None
    country: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    medical_conditions: Optional[str] = None
    allergies: Optional[str] = None
    medications: Optional[str] = None
    blood_type: Optional[str] = None
    medical_notes: Optional[str] = None
    photo_url: Optional[str] = None
    attendance_percentage: Optional[float] = None
    is_chronic_absentee: Optional[bool] = None
    emergency_contacts: Optional[List[EmergencyContactResponse]] = None
    created_at: datetime
    updated_at: datetime


class StudentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[StudentResponse]
    meta: PaginationMeta


class BulkImportError(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    row: int
    field: Optional[str] = None
    message: str


class BulkImportResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_rows: int
    successful: int
    failed: int
    duplicates_skipped: int
    errors: List[BulkImportError]


class DuplicateStudentGroup(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    match_score: float
    match_reason: str
    students: List[StudentResponse]


class DuplicateStudentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[DuplicateStudentGroup]
    meta: PaginationMeta


class MergeStudentsRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    primary_student_id: str
    secondary_student_ids: List[str] = Field(min_length=1, max_length=5)


# Emergency Contact Schemas
class EmergencyContactCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    student_id: str
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    relationship: Literal['mother', 'father', 'guardian', 'grandparent', 'sibling', 'aunt', 'uncle', 'other']
    phone_primary: str = Field(max_length=30)
    phone_secondary: Optional[str] = Field(default=None, max_length=30)
    email: Optional[str] = Field(default=None, max_length=255)
    is_primary: Optional[bool] = False
    can_pickup: Optional[bool] = True
    receive_notifications: Optional[bool] = True
    priority: Optional[int] = Field(default=None, ge=1, le=5)


class EmergencyContactUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    relationship: Optional[Literal['mother', 'father', 'guardian', 'grandparent', 'sibling', 'aunt', 'uncle', 'other']] = None
    phone_primary: Optional[str] = Field(default=None, max_length=30)
    phone_secondary: Optional[str] = Field(default=None, max_length=30)
    email: Optional[str] = Field(default=None, max_length=255)
    is_primary: Optional[bool] = None
    can_pickup: Optional[bool] = None
    receive_notifications: Optional[bool] = None
    priority: Optional[int] = Field(default=None, ge=1, le=5)


class EmergencyContactListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[EmergencyContactResponse]
    meta: PaginationMeta


# Class Schemas
class ClassCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=100)
    grade_level: str = Field(max_length=20)
    section: Optional[str] = Field(default=None, max_length=50)
    academic_year: str = Field(max_length=20)
    teacher_id: Optional[str] = None
    room_number: Optional[str] = Field(default=None, max_length=20)
    capacity: Optional[int] = Field(default=None, ge=1, le=100)


class ClassUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    grade_level: Optional[str] = Field(default=None, max_length=20)
    section: Optional[str] = Field(default=None, max_length=50)
    teacher_id: Optional[str] = None
    room_number: Optional[str] = Field(default=None, max_length=20)
    capacity: Optional[int] = Field(default=None, ge=1, le=100)


class ClassResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    grade_level: str
    section: Optional[str] = None
    academic_year: str
    teacher_id: Optional[str] = None
    teacher_name: Optional[str] = None
    room_number: Optional[str] = None
    capacity: Optional[int] = None
    student_count: Optional[int] = None
    attendance_percentage_today: Optional[float] = None
    created_at: datetime
    updated_at: datetime


class ClassListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ClassResponse]
    meta: PaginationMeta


class ClassEnrollmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    class_id: str
    student_id: str
    enrolled_at: datetime


class AddStudentToClassRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    student_id: str


# Attendance Schemas
class AttendanceCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    student_id: str
    class_id: str
    date: date
    status: Literal['present', 'absent', 'late', 'leave']
    arrival_time: Optional[str] = None
    departure_time: Optional[str] = None
    notes: Optional[str] = Field(default=None, max_length=500)


class AttendanceUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Literal['present', 'absent', 'late', 'leave']
    arrival_time: Optional[str] = None
    departure_time: Optional[str] = None
    notes: Optional[str] = Field(default=None, max_length=500)
    correction_reason: str = Field(max_length=500)


class AttendanceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    student_name: Optional[str] = None
    student_id_number: Optional[str] = None
    class_id: str
    class_name: Optional[str] = None
    date: date
    status: Literal['present', 'absent', 'late', 'leave']
    arrival_time: Optional[str] = None
    departure_time: Optional[str] = None
    notes: Optional[str] = None
    marked_by_id: Optional[str] = None
    marked_by_name: Optional[str] = None
    is_corrected: Optional[bool] = None
    correction_reason: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class AttendanceListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AttendanceResponse]
    meta: PaginationMeta


class BulkAttendanceRecord(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    student_id: str
    status: Literal['present', 'absent', 'late', 'leave']
    arrival_time: Optional[str] = None
    notes: Optional[str] = Field(default=None, max_length=500)


class BulkAttendanceRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    class_id: str
    date: date
    attendance_records: List[BulkAttendanceRecord] = Field(min_length=1)


class BulkAttendanceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    class_id: str
    date: date
    total_students: int
    marked_count: int
    present_count: int
    absent_count: int
    late_count: int
    leave_count: int
    attendance_records: List[AttendanceResponse]


# Audit Trail Schemas
class AuditTrailEntry(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    entity_type: str
    entity_id: str
    action: Literal['create', 'update', 'delete', 'view', 'export']
    changes: dict[str, Any]
    previous_values: Optional[dict[str, Any]] = None
    user_id: str
    user_name: str
    ip_address: Optional[str] = None
    user_agent: Optional[str] = None
    created_at: datetime


class AuditTrailListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AuditTrailEntry]
    meta: PaginationMeta


# Dashboard Schemas
class AttendanceToday(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    present: int
    absent: int
    late: int
    leave: int
    not_marked: int
    attendance_percentage: float


class ClassAttendance(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    class_id: str
    class_name: str
    grade_level: str
    student_count: int
    present_count: int
    attendance_percentage: float


class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    date: date
    total_students: int
    total_classes: int
    attendance_today: AttendanceToday
    chronic_absenteeism_count: int
    pending_notifications: int
    classes_attendance: List[ClassAttendance]


class AttendanceDataPoint(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    date: date
    attendance_percentage: float
    present: int
    absent: int
    late: int
    leave: int


class AttendanceTrendsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    period: str
    start_date: date
    end_date: date
    average_attendance_percentage: float
    data_points: List[AttendanceDataPoint]


class ChronicAbsenteeStudent(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    student_id: str
    student_name: str
    student_id_number: str
    grade_level: str
    section: str
    absence_rate: float
    total_absences: int
    total_school_days: int
    last_absence_date: Optional[date] = None
    notification_sent: bool


class ChronicAbsenteeismResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ChronicAbsenteeStudent]
    meta: PaginationMeta


class DashboardWidgetConfig(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    widget_id: str
    widget_type: Literal['stats_card', 'attendance_chart', 'chronic_alerts', 'class_list', 'recent_activity', 'quick_search']
    title: str
    position: int
    is_visible: bool
    config: Optional[dict[str, Any]] = None


class DashboardWidgetsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    widgets: List[DashboardWidgetConfig]


class DashboardWidgetsUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    widgets: List[DashboardWidgetConfig]


# Notification Schemas
class NotificationCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    type: Literal['absence', 'chronic_absenteeism', 'report', 'system']
    recipient_type: Literal['parent', 'teacher', 'admin']
    recipient_id: str
    student_id: Optional[str] = None
    title: str = Field(max_length=200)
    message: str
    channel: Optional[Literal['email', 'sms', 'both']] = 'email'


class NotificationUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Optional[Literal['pending', 'sent', 'failed', 'read']] = None


class NotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    type: str
    recipient_type: str
    recipient_id: str
    recipient_name: Optional[str] = None
    recipient_email: Optional[str] = None
    recipient_phone: Optional[str] = None
    student_id: Optional[str] = None
    student_name: Optional[str] = None
    title: str
    message: str
    channel: str
    status: Literal['pending', 'sent', 'failed', 'read']
    sent_at: Optional[datetime] = None
    read_at: Optional[datetime] = None
    error_message: Optional[str] = None
    retry_count: int
    created_at: datetime
    updated_at: datetime


class NotificationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[NotificationResponse]
    meta: PaginationMeta


# Report Schemas
class ReportGenerateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    type: Literal['daily_attendance', 'weekly_attendance', 'monthly_attendance', 'student_directory', 'emergency_contacts', 'chronic_absenteeism']
    format: Literal['pdf', 'excel', 'csv']
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    class_id: Optional[str] = None
    grade_level: Optional[str] = None
    include_medical_info: Optional[bool] = False


class ReportResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    type: str
    format: str
    status: Literal['pending', 'generating', 'completed', 'failed']
    file_name: Optional[str] = None
    file_size: Optional[int] = None
    file_url: Optional[str] = None
    parameters: Optional[dict[str, Any]] = None
    generated_by_id: str
    generated_by_name: Optional[str] = None
    error_message: Optional[str] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class ReportListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ReportResponse]
    meta: PaginationMeta


# Report Schedule Schemas
class ReportScheduleCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=200)
    type: Literal['daily_attendance', 'weekly_attendance', 'monthly_attendance', 'student_directory', 'emergency_contacts', 'chronic_absenteeism']
    format: Literal['pdf', 'excel', 'csv']
    frequency: Literal['daily', 'weekly', 'monthly']
    day_of_week: Optional[int] = Field(default=None, ge=0, le=6)
    day_of_month: Optional[int] = Field(default=None, ge=1, le=28)
    time_of_day: str
    class_id: Optional[str] = None
    grade_level: Optional[str] = None
    recipients: List[str] = Field(min_length=1)
    is_active: Optional[bool] = True


class ReportScheduleUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=200)
    format: Optional[Literal['pdf', 'excel', 'csv']] = None
    frequency: Optional[Literal['daily', 'weekly', 'monthly']] = None
    day_of_week: Optional[int] = Field(default=None, ge=0, le=6)
    day_of_month: Optional[int] = Field(default=None, ge=1, le=28)
    time_of_day: Optional[str] = None
    class_id: Optional[str] = None
    grade_level: Optional[str] = None
    recipients: Optional[List[str]] = Field(default=None, min_length=1)
    is_active: Optional[bool] = None


class ReportScheduleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    type: str
    format: str
    frequency: str
    day_of_week: Optional[int] = None
    day_of_month: Optional[int] = None
    time_of_day: str
    class_id: Optional[str] = None
    class_name: Optional[str] = None
    grade_level: Optional[str] = None
    recipients: List[str]
    is_active: bool
    last_run_at: Optional[datetime] = None
    next_run_at: Optional[datetime] = None
    created_by_id: str
    created_by_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ReportScheduleListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ReportScheduleResponse]
    meta: PaginationMeta


# User Schemas
class UserCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: str = Field(max_length=255)
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    role: Literal['admin', 'administrator', 'office_staff', 'teacher', 'parent']
    phone: Optional[str] = Field(default=None, max_length=30)
    status: Optional[Literal['active', 'inactive', 'suspended']] = 'active'


class UserUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    role: Optional[Literal['admin', 'administrator', 'office_staff', 'teacher', 'parent']] = None
    phone: Optional[str] = Field(default=None, max_length=30)
    status: Optional[Literal['active', 'inactive', 'suspended']] = None


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    first_name: str
    last_name: str
    full_name: Optional[str] = None
    role: str
    phone: Optional[str] = None
    status: str
    last_login_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class UserListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[UserResponse]
    meta: PaginationMeta


# Audit Log Schemas
class AuditLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    entity_type: str
    entity_id: str
    action: str
    changes: dict[str, Any]
    previous_values: Optional[dict[str, Any]] = None
    user_id: str
    user_name: str
    user_email: Optional[str] = None
    ip_address: Optional[str] = None
    user_agent: Optional[str] = None
    created_at: datetime


class AuditLogListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AuditLogResponse]
    meta: PaginationMeta


# Settings Schemas
class SettingsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    school_name: str
    school_address: Optional[str] = None
    school_phone: Optional[str] = None
    school_email: Optional[str] = None
    timezone: str
    date_format: str
    time_format: str
    chronic_absenteeism_threshold: float
    absence_notification_delay_minutes: int
    auto_send_absence_notifications: bool
    default_notification_channel: Literal['email', 'sms', 'both']
    current_academic_year_id: Optional[str] = None
    current_academic_year: Optional[str] = None


class SettingsUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    school_name: Optional[str] = Field(default=None, max_length=200)
    school_address: Optional[str] = Field(default=None, max_length=500)
    school_phone: Optional[str] = Field(default=None, max_length=30)
    school_email: Optional[str] = Field(default=None, max_length=255)
    timezone: Optional[str] = Field(default=None, max_length=50)
    date_format: Optional[str] = Field(default=None, max_length=20)
    time_format: Optional[str] = Field(default=None, max_length=20)
    chronic_absenteeism_threshold: Optional[float] = Field(default=None, ge=0, le=100)
    absence_notification_delay_minutes: Optional[int] = Field(default=None, ge=0, le=120)
    auto_send_absence_notifications: Optional[bool] = None
    default_notification_channel: Optional[Literal['email', 'sms', 'both']] = None
    current_academic_year_id: Optional[str] = None


# Academic Year Schemas
class AcademicYearCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=50)
    start_date: date
    end_date: date
    is_current: Optional[bool] = False


class AcademicYearUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=50)
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    is_current: Optional[bool] = None


class AcademicYearResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    start_date: date
    end_date: date
    is_current: bool
    total_school_days: Optional[int] = None
    created_at: datetime
    updated_at: datetime


class AcademicYearListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AcademicYearResponse]
    meta: PaginationMeta