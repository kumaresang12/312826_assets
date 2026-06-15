from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime, date


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Tenant Schemas
class TenantBase(BaseModel):
    name: str = Field(max_length=200)
    code: str = Field(max_length=50)
    address: Optional[str] = Field(default=None, max_length=500)
    phone: Optional[str] = Field(default=None, max_length=20)
    email: Optional[str] = Field(default=None, max_length=255)
    website: Optional[str] = Field(default=None, max_length=255)
    logo_url: Optional[str] = Field(default=None, max_length=500)
    timezone: str = Field(default="UTC", max_length=50)
    status: Literal["active", "inactive", "suspended"] = "active"


class TenantCreate(TenantBase):
    pass


class TenantUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    address: Optional[str] = Field(default=None, max_length=500)
    phone: Optional[str] = Field(default=None, max_length=20)
    email: Optional[str] = Field(default=None, max_length=255)
    website: Optional[str] = Field(default=None, max_length=255)
    logo_url: Optional[str] = Field(default=None, max_length=500)
    timezone: Optional[str] = Field(default=None, max_length=50)
    status: Optional[Literal["active", "inactive", "suspended"]] = None


class TenantResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    code: str
    address: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    website: Optional[str] = None
    logo_url: Optional[str] = None
    timezone: str
    status: Literal["active", "inactive", "suspended"]
    created_at: datetime
    updated_at: datetime


# User Schemas
class UserBase(BaseModel):
    email: str = Field(max_length=255)
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    phone: Optional[str] = Field(default=None, max_length=20)
    role: Literal["director", "coordinator", "instructor", "student", "admin"]
    tenant_id: str
    avatar_url: Optional[str] = Field(default=None, max_length=500)
    status: Literal["active", "inactive", "pending"] = "pending"


class UserCreate(UserBase):
    pass


class UserUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    phone: Optional[str] = Field(default=None, max_length=20)
    role: Optional[Literal["director", "coordinator", "instructor", "student", "admin"]] = None
    avatar_url: Optional[str] = Field(default=None, max_length=500)
    status: Optional[Literal["active", "inactive", "pending"]] = None


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    first_name: str
    last_name: str
    full_name: str
    phone: Optional[str] = None
    role: Literal["director", "coordinator", "instructor", "student", "admin"]
    tenant_id: str
    tenant_name: str
    avatar_url: Optional[str] = None
    status: Literal["active", "inactive", "pending"]
    last_login_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


# Student Schemas
class StudentBase(BaseModel):
    user_id: str
    program_id: str
    cohort_id: Optional[str] = None
    enrollment_date: date
    expected_graduation_date: Optional[date] = None
    date_of_birth: Optional[date] = None
    gender: Optional[Literal["male", "female", "other", "prefer_not_to_say"]] = None
    nationality: Optional[str] = Field(default=None, max_length=100)
    national_id: Optional[str] = Field(default=None, max_length=50)
    address: Optional[str] = Field(default=None, max_length=500)
    emergency_contact_name: Optional[str] = Field(default=None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)
    medical_notes: Optional[str] = Field(default=None, max_length=1000)
    status: Literal["active", "graduated", "withdrawn", "suspended", "on_leave"] = "active"


class StudentCreate(StudentBase):
    pass


class StudentUpdate(BaseModel):
    program_id: Optional[str] = None
    cohort_id: Optional[str] = None
    expected_graduation_date: Optional[date] = None
    date_of_birth: Optional[date] = None
    gender: Optional[Literal["male", "female", "other", "prefer_not_to_say"]] = None
    nationality: Optional[str] = Field(default=None, max_length=100)
    national_id: Optional[str] = Field(default=None, max_length=50)
    address: Optional[str] = Field(default=None, max_length=500)
    emergency_contact_name: Optional[str] = Field(default=None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)
    medical_notes: Optional[str] = Field(default=None, max_length=1000)
    status: Optional[Literal["active", "graduated", "withdrawn", "suspended", "on_leave"]] = None


class StudentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_number: str
    user_id: str
    user: Optional["UserResponse"] = None
    program_id: str
    program_name: str
    cohort_id: Optional[str] = None
    cohort_name: Optional[str] = None
    enrollment_date: date
    expected_graduation_date: Optional[date] = None
    date_of_birth: Optional[date] = None
    gender: Optional[str] = None
    nationality: Optional[str] = None
    national_id: Optional[str] = None
    address: Optional[str] = None
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None
    medical_notes: Optional[str] = None
    status: Literal["active", "graduated", "withdrawn", "suspended", "on_leave"]
    attendance_rate: Optional[float] = None
    tenant_id: str
    created_at: datetime
    updated_at: datetime


# Document Schemas
class DocumentCreate(BaseModel):
    document_type: Literal["transcript", "id_card", "certificate", "photo", "medical", "other"]
    file_name: str = Field(max_length=255)
    file_url: str = Field(max_length=500)
    file_size: Optional[int] = Field(default=None, ge=0)
    mime_type: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)


class DocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    document_type: Literal["transcript", "id_card", "certificate", "photo", "medical", "other"]
    file_name: str
    file_url: str
    file_size: Optional[int] = None
    mime_type: Optional[str] = None
    description: Optional[str] = None
    uploaded_by: str
    created_at: datetime


# Program Schemas
class ProgramBase(BaseModel):
    name: str = Field(max_length=200)
    code: str = Field(max_length=50)
    description: Optional[str] = Field(default=None, max_length=2000)
    duration_months: Optional[int] = Field(default=None, ge=1, le=120)
    total_credits: Optional[int] = Field(default=None, ge=0)
    tenant_id: str
    status: Literal["active", "inactive", "archived"] = "active"


class ProgramCreate(ProgramBase):
    pass


class ProgramUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    duration_months: Optional[int] = Field(default=None, ge=1, le=120)
    total_credits: Optional[int] = Field(default=None, ge=0)
    status: Optional[Literal["active", "inactive", "archived"]] = None


class ProgramResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    code: str
    description: Optional[str] = None
    duration_months: Optional[int] = None
    total_credits: Optional[int] = None
    tenant_id: str
    status: Literal["active", "inactive", "archived"]
    student_count: int
    created_at: datetime
    updated_at: datetime


# Cohort Schemas
class CohortBase(BaseModel):
    name: str = Field(max_length=100)
    program_id: str
    start_date: date
    end_date: date
    max_capacity: Optional[int] = Field(default=None, ge=1)
    description: Optional[str] = Field(default=None, max_length=1000)
    status: Literal["upcoming", "active", "completed"] = "upcoming"


class CohortCreate(CohortBase):
    pass


class CohortUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    max_capacity: Optional[int] = Field(default=None, ge=1)
    description: Optional[str] = Field(default=None, max_length=1000)
    status: Optional[Literal["upcoming", "active", "completed"]] = None


class CohortResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    program_id: str
    program_name: str
    start_date: date
    end_date: date
    max_capacity: Optional[int] = None
    current_enrollment: int
    description: Optional[str] = None
    status: Literal["upcoming", "active", "completed"]
    tenant_id: str
    created_at: datetime
    updated_at: datetime


# Course Schemas
class CourseBase(BaseModel):
    name: str = Field(max_length=200)
    code: str = Field(max_length=50)
    program_id: str
    instructor_id: Optional[str] = None
    description: Optional[str] = Field(default=None, max_length=2000)
    credits: Optional[int] = Field(default=None, ge=0, le=20)
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    status: Literal["scheduled", "in_progress", "completed", "cancelled"] = "scheduled"


class CourseCreate(CourseBase):
    pass


class CourseUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    instructor_id: Optional[str] = None
    description: Optional[str] = Field(default=None, max_length=2000)
    credits: Optional[int] = Field(default=None, ge=0, le=20)
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    status: Optional[Literal["scheduled", "in_progress", "completed", "cancelled"]] = None


class CourseResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    code: str
    program_id: str
    program_name: str
    instructor_id: Optional[str] = None
    instructor_name: Optional[str] = None
    description: Optional[str] = None
    credits: Optional[int] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    status: Literal["scheduled", "in_progress", "completed", "cancelled"]
    session_count: int
    enrolled_count: int
    tenant_id: str
    created_at: datetime
    updated_at: datetime


# Session Schemas
class SessionBase(BaseModel):
    course_id: str
    session_date: date
    start_time: str
    end_time: str
    location_id: Optional[str] = None
    instructor_id: Optional[str] = None
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    status: Literal["scheduled", "in_progress", "completed", "cancelled"] = "scheduled"


class SessionCreate(SessionBase):
    pass


class SessionUpdate(BaseModel):
    session_date: Optional[date] = None
    start_time: Optional[str] = None
    end_time: Optional[str] = None
    location_id: Optional[str] = None
    instructor_id: Optional[str] = None
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    status: Optional[Literal["scheduled", "in_progress", "completed", "cancelled"]] = None


class SessionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    course_id: str
    course_name: str
    session_date: date
    start_time: str
    end_time: str
    location_id: Optional[str] = None
    location_name: Optional[str] = None
    instructor_id: Optional[str] = None
    instructor_name: Optional[str] = None
    title: Optional[str] = None
    description: Optional[str] = None
    status: Literal["scheduled", "in_progress", "completed", "cancelled"]
    attendance_count: int
    expected_count: int
    attendance_rate: Optional[float] = None
    tenant_id: str
    created_at: datetime
    updated_at: datetime


# Attendance Schemas
class AttendanceBase(BaseModel):
    student_id: str
    session_id: str
    status: Literal["present", "absent", "late", "excused"]
    check_in_method: Literal["biometric", "qr_code", "manual"] = "manual"
    check_in_time: Optional[datetime] = None
    check_out_time: Optional[datetime] = None
    notes: Optional[str] = Field(default=None, max_length=500)


class AttendanceCreate(AttendanceBase):
    pass


class AttendanceUpdate(BaseModel):
    status: Optional[Literal["present", "absent", "late", "excused"]] = None
    check_out_time: Optional[datetime] = None
    notes: Optional[str] = Field(default=None, max_length=500)


class AttendanceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    student_name: str
    student_number: str
    session_id: str
    session_date: date
    course_name: str
    status: Literal["present", "absent", "late", "excused"]
    check_in_method: Literal["biometric", "qr_code", "manual"]
    check_in_time: Optional[datetime] = None
    check_out_time: Optional[datetime] = None
    notes: Optional[str] = None
    recorded_by: Optional[str] = None
    tenant_id: str
    created_at: datetime
    updated_at: datetime


# Leave Request Schemas
class LeaveRequestBase(BaseModel):
    student_id: str
    leave_type: Literal["sick", "personal", "academic", "emergency", "other"]
    start_date: date
    end_date: date
    reason: str = Field(max_length=1000)
    supporting_document_url: Optional[str] = Field(default=None, max_length=500)


class LeaveRequestCreate(LeaveRequestBase):
    pass


class LeaveRequestUpdate(BaseModel):
    leave_type: Optional[Literal["sick", "personal", "academic", "emergency", "other"]] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    reason: Optional[str] = Field(default=None, max_length=1000)
    supporting_document_url: Optional[str] = Field(default=None, max_length=500)


class LeaveRequestResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    request_number: str
    student_id: str
    student_name: str
    student_number: str
    leave_type: Literal["sick", "personal", "academic", "emergency", "other"]
    start_date: date
    end_date: date
    total_days: int
    reason: str
    supporting_document_url: Optional[str] = None
    status: Literal["pending", "approved", "rejected", "cancelled"]
    reviewed_by: Optional[str] = None
    reviewer_name: Optional[str] = None
    reviewed_at: Optional[datetime] = None
    approver_notes: Optional[str] = None
    rejection_reason: Optional[str] = None
    tenant_id: str
    created_at: datetime
    updated_at: datetime


# Biometric Device Schemas
class BiometricDeviceBase(BaseModel):
    name: str = Field(max_length=100)
    device_serial: str = Field(max_length=100)
    device_type: Literal["fingerprint", "facial", "card_reader"]
    location_id: str
    tenant_id: str
    ip_address: Optional[str] = Field(default=None, max_length=45)
    firmware_version: Optional[str] = Field(default=None, max_length=50)
    status: Literal["online", "offline", "maintenance"] = "offline"


class BiometricDeviceCreate(BiometricDeviceBase):
    pass


class BiometricDeviceUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    location_id: Optional[str] = None
    ip_address: Optional[str] = Field(default=None, max_length=45)
    firmware_version: Optional[str] = Field(default=None, max_length=50)
    status: Optional[Literal["online", "offline", "maintenance"]] = None


class BiometricDeviceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    device_serial: str
    device_type: Literal["fingerprint", "facial", "card_reader"]
    location_id: str
    location_name: str
    ip_address: Optional[str] = None
    firmware_version: Optional[str] = None
    status: Literal["online", "offline", "maintenance"]
    last_heartbeat: Optional[datetime] = None
    tenant_id: str
    created_at: datetime
    updated_at: datetime


# Location Schemas
class LocationBase(BaseModel):
    name: str = Field(max_length=200)
    code: Optional[str] = Field(default=None, max_length=50)
    location_type: Literal["building", "room", "lab", "auditorium"]
    parent_location_id: Optional[str] = None
    capacity: Optional[int] = Field(default=None, ge=0)
    floor: Optional[str] = Field(default=None, max_length=20)
    building: Optional[str] = Field(default=None, max_length=100)
    address: Optional[str] = Field(default=None, max_length=500)
    tenant_id: str


class LocationCreate(LocationBase):
    pass


class LocationUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    code: Optional[str] = Field(default=None, max_length=50)
    location_type: Optional[Literal["building", "room", "lab", "auditorium"]] = None
    parent_location_id: Optional[str] = None
    capacity: Optional[int] = Field(default=None, ge=0)
    floor: Optional[str] = Field(default=None, max_length=20)
    building: Optional[str] = Field(default=None, max_length=100)
    address: Optional[str] = Field(default=None, max_length=500)


class LocationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    code: Optional[str] = None
    location_type: Literal["building", "room", "lab", "auditorium"]
    parent_location_id: Optional[str] = None
    parent_location_name: Optional[str] = None
    capacity: Optional[int] = None
    floor: Optional[str] = None
    building: Optional[str] = None
    address: Optional[str] = None
    device_count: int
    tenant_id: str
    created_at: datetime
    updated_at: datetime


# Dashboard Schemas
class DashboardOverview(BaseModel):
    total_students: int
    active_students: int
    total_courses: int
    active_courses: int
    today_sessions: int
    today_attendance_rate: float
    pending_leave_requests: int
    devices_online: int
    devices_offline: int
    weekly_attendance_summary: List[dict[str, Any]]
    recent_alerts: List[dict[str, Any]]


class DashboardWidgetBase(BaseModel):
    user_id: str
    widget_type: Literal["attendance_chart", "student_stats", "course_summary", "leave_requests", "recent_activity", "alerts", "calendar"]
    title: str = Field(max_length=100)
    position_x: int = Field(default=0, ge=0)
    position_y: int = Field(default=0, ge=0)
    width: int = Field(default=4, ge=1, le=12)
    height: int = Field(default=2, ge=1, le=6)
    config: Optional[dict[str, Any]] = None


class DashboardWidgetCreate(DashboardWidgetBase):
    pass


class DashboardWidgetUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=100)
    position_x: Optional[int] = Field(default=None, ge=0)
    position_y: Optional[int] = Field(default=None, ge=0)
    width: Optional[int] = Field(default=None, ge=1, le=12)
    height: Optional[int] = Field(default=None, ge=1, le=6)
    config: Optional[dict[str, Any]] = None


class DashboardWidgetResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    widget_type: str
    title: str
    position_x: int
    position_y: int
    width: int
    height: int
    config: Optional[dict[str, Any]] = None
    created_at: datetime
    updated_at: datetime


# Report Schemas
class ReportBase(BaseModel):
    report_type: Literal["attendance_summary", "student_performance", "course_analytics", "exception_summary", "custom"]
    title: str = Field(max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    tenant_id: str
    parameters: Optional[dict[str, Any]] = None
    output_format: Literal["pdf", "csv", "xlsx"] = "pdf"


class ReportCreate(ReportBase):
    pass


class ReportResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    report_number: str
    report_type: Literal["attendance_summary", "student_performance", "course_analytics", "exception_summary", "custom"]
    title: str
    description: Optional[str] = None
    parameters: Optional[dict[str, Any]] = None
    output_format: str
    status: Literal["pending", "generating", "completed", "failed"]
    file_url: Optional[str] = None
    file_size: Optional[int] = None
    error_message: Optional[str] = None
    generated_by: str
    generated_at: Optional[datetime] = None
    tenant_id: str
    created_at: datetime
    updated_at: datetime


# Report Schedule Schemas
class ReportScheduleBase(BaseModel):
    name: str = Field(max_length=200)
    report_type: Literal["attendance_summary", "student_performance", "course_analytics", "exception_summary", "custom"]
    schedule_cron: str = Field(max_length=100)
    tenant_id: str
    parameters: Optional[dict[str, Any]] = None
    output_format: Literal["pdf", "csv", "xlsx"] = "pdf"
    recipients: Optional[List[str]] = None
    is_active: bool = True


class ReportScheduleCreate(ReportScheduleBase):
    pass


class ReportScheduleUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    schedule_cron: Optional[str] = Field(default=None, max_length=100)
    parameters: Optional[dict[str, Any]] = None
    output_format: Optional[Literal["pdf", "csv", "xlsx"]] = None
    recipients: Optional[List[str]] = None
    is_active: Optional[bool] = None


class ReportScheduleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    report_type: str
    schedule_cron: str
    parameters: Optional[dict[str, Any]] = None
    output_format: str
    recipients: Optional[List[str]] = None
    is_active: bool
    last_run_at: Optional[datetime] = None
    next_run_at: Optional[datetime] = None
    tenant_id: str
    created_at: datetime
    updated_at: datetime


# Audit Log Schema
class AuditLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: Optional[str] = None
    user_name: Optional[str] = None
    action: Literal["create", "read", "update", "delete", "login", "logout"]
    entity_type: str
    entity_id: Optional[str] = None
    old_values: Optional[dict[str, Any]] = None
    new_values: Optional[dict[str, Any]] = None
    ip_address: Optional[str] = None
    user_agent: Optional[str] = None
    tenant_id: str
    created_at: datetime


# Notification Schema
class NotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    notification_type: Literal["attendance_alert", "leave_approval", "report_ready", "system", "reminder"]
    title: str
    message: str
    data: Optional[dict[str, Any]] = None
    is_read: bool
    read_at: Optional[datetime] = None
    created_at: datetime


# System Settings Schemas
class SystemSettingsUpdate(BaseModel):
    tenant_id: Optional[str] = None
    late_threshold_minutes: Optional[int] = Field(default=None, ge=1, le=60)
    absence_alert_threshold: Optional[int] = Field(default=None, ge=1, le=30)
    qr_code_expiry_minutes: Optional[int] = Field(default=None, ge=1, le=60)
    allow_manual_attendance: Optional[bool] = None
    require_location_verification: Optional[bool] = None
    default_session_duration_minutes: Optional[int] = Field(default=None, ge=15, le=480)
    attendance_reminder_enabled: Optional[bool] = None
    attendance_reminder_minutes_before: Optional[int] = Field(default=None, ge=5, le=60)


class SystemSettingsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    tenant_id: str
    late_threshold_minutes: int
    absence_alert_threshold: int
    qr_code_expiry_minutes: int
    allow_manual_attendance: bool
    require_location_verification: bool
    default_session_duration_minutes: int
    attendance_reminder_enabled: bool
    attendance_reminder_minutes_before: int
    created_at: datetime
    updated_at: datetime


# QR Code Response
class QRCodeResponse(BaseModel):
    qr_code_data: str
    qr_code_image_url: str
    expires_at: datetime
    session_id: str


# Check-in Schemas
class QRCheckInRequest(BaseModel):
    qr_code_data: str = Field(max_length=500)
    student_id: str
    device_info: Optional[str] = Field(default=None, max_length=255)
    location: Optional[dict[str, float]] = None


class BiometricCheckInRequest(BaseModel):
    biometric_data: str
    device_id: str
    session_id: Optional[str] = None


class BulkAttendanceRecord(BaseModel):
    student_id: str
    status: Literal["present", "absent", "late", "excused"]
    notes: Optional[str] = Field(default=None, max_length=500)


class BulkAttendanceRequest(BaseModel):
    session_id: str
    records: List[BulkAttendanceRecord]


class BulkAttendanceResponse(BaseModel):
    success_count: int
    failed_count: int
    records: List[AttendanceResponse]
    errors: List[dict[str, Any]]


# Duplicate Check Schema
class DuplicateCheckRequest(BaseModel):
    email: str = Field(max_length=255)
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    date_of_birth: Optional[date] = None


class DuplicateCheckResponse(BaseModel):
    is_duplicate: bool
    matches: List[StudentResponse]
    confidence_score: float


# Pagination wrapper
class PaginatedResponse(BaseModel):
    items: List[Any]
    total: int
    page: int
    page_size: int
    total_pages: int