from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime, date


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# User Schemas
class UserBase(BaseModel):
    email: str = Field(max_length=255)
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    role: Literal["faculty", "administrator", "department_head", "student", "system_admin"]
    status: Literal["active", "inactive", "suspended"] = "active"
    department_id: Optional[str] = None
    phone: Optional[str] = Field(default=None, max_length=20)
    mfa_enabled: bool = False


class UserCreate(UserBase):
    pass


class UserUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    role: Optional[Literal["faculty", "administrator", "department_head", "student", "system_admin"]] = None
    status: Optional[Literal["active", "inactive", "suspended"]] = None
    department_id: Optional[str] = None
    phone: Optional[str] = Field(default=None, max_length=20)
    mfa_enabled: Optional[bool] = None


class User(UserBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    last_login_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class UserListResponse(BaseModel):
    items: List[User]
    total: int
    page: int
    page_size: int
    total_pages: int


# Student Schemas
class StudentBase(BaseModel):
    user_id: str
    student_id_number: str = Field(max_length=50)
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    email: str = Field(max_length=255)
    date_of_birth: Optional[date] = None
    grade_level: Optional[str] = Field(default=None, max_length=50)
    department_id: Optional[str] = None
    enrollment_status: Literal["enrolled", "withdrawn", "graduated", "suspended", "on_leave"]
    enrollment_date: date
    photo_url: Optional[str] = Field(default=None, max_length=500)
    photo_privacy_enabled: bool = False
    sis_id: Optional[str] = Field(default=None, max_length=100)


class StudentCreate(StudentBase):
    pass


class StudentUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    email: Optional[str] = Field(default=None, max_length=255)
    date_of_birth: Optional[date] = None
    grade_level: Optional[str] = Field(default=None, max_length=50)
    department_id: Optional[str] = None
    enrollment_status: Optional[Literal["enrolled", "withdrawn", "graduated", "suspended", "on_leave"]] = None
    photo_url: Optional[str] = Field(default=None, max_length=500)
    photo_privacy_enabled: Optional[bool] = None


class Student(StudentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    last_sis_sync_at: Optional[datetime] = None
    is_at_risk: bool = False
    attendance_rate: Optional[float] = None
    created_at: datetime
    updated_at: datetime


class StudentListResponse(BaseModel):
    items: List[Student]
    total: int
    page: int
    page_size: int
    total_pages: int


class AttendanceSummary(BaseModel):
    student_id: str
    total_sessions: int
    present_count: int
    absent_count: int
    tardy_count: int
    excused_count: int
    attendance_rate: float
    start_date: date
    end_date: date


# Department Schemas
class DepartmentBase(BaseModel):
    name: str = Field(max_length=200)
    code: str = Field(max_length=20)
    description: Optional[str] = Field(default=None, max_length=1000)
    head_user_id: Optional[str] = None
    is_active: bool = True


class DepartmentCreate(DepartmentBase):
    pass


class DepartmentUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    code: Optional[str] = Field(default=None, max_length=20)
    description: Optional[str] = Field(default=None, max_length=1000)
    head_user_id: Optional[str] = None
    is_active: Optional[bool] = None


class Department(DepartmentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_count: int = 0
    course_count: int = 0
    created_at: datetime
    updated_at: datetime


class DepartmentListResponse(BaseModel):
    items: List[Department]
    total: int
    page: int
    page_size: int
    total_pages: int


class DepartmentAnalytics(BaseModel):
    department_id: str
    department_name: str
    total_students: int
    total_courses: int
    total_faculty: int
    average_attendance_rate: float
    at_risk_student_count: int
    chronic_absenteeism_rate: float
    period_start: date
    period_end: date


# Course Schemas
class CourseBase(BaseModel):
    course_code: str = Field(max_length=20)
    name: str = Field(max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    department_id: str
    faculty_id: str
    term: str = Field(max_length=50)
    start_date: date
    end_date: date
    schedule: Optional[str] = Field(default=None, max_length=500)
    location: Optional[str] = Field(default=None, max_length=200)
    max_enrollment: Optional[int] = Field(default=None, ge=1)
    status: Literal["active", "inactive", "completed", "cancelled"] = "active"
    attendance_policy: Optional[str] = Field(default=None, max_length=2000)
    sis_id: Optional[str] = Field(default=None, max_length=100)


class CourseCreate(CourseBase):
    pass


class CourseUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    faculty_id: Optional[str] = None
    schedule: Optional[str] = Field(default=None, max_length=500)
    location: Optional[str] = Field(default=None, max_length=200)
    max_enrollment: Optional[int] = Field(default=None, ge=1)
    status: Optional[Literal["active", "inactive", "completed", "cancelled"]] = None
    attendance_policy: Optional[str] = Field(default=None, max_length=2000)


class Course(CourseBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    current_enrollment: int = 0
    created_at: datetime
    updated_at: datetime


class CourseListResponse(BaseModel):
    items: List[Course]
    total: int
    page: int
    page_size: int
    total_pages: int


class RosterStudent(BaseModel):
    student_id: str
    student_id_number: str
    first_name: str
    last_name: str
    email: str
    photo_url: Optional[str] = None
    enrollment_status: Literal["active", "dropped", "completed", "withdrawn"]
    attendance_rate: Optional[float] = None


class CourseRoster(BaseModel):
    course_id: str
    course_name: str
    total_students: int
    students: List[RosterStudent]


# Enrollment Schemas
class EnrollmentBase(BaseModel):
    student_id: str
    course_id: str
    status: Literal["active", "dropped", "completed", "withdrawn"] = "active"
    enrollment_date: date
    drop_date: Optional[date] = None
    grade: Optional[str] = Field(default=None, max_length=10)
    notes: Optional[str] = Field(default=None, max_length=1000)
    sis_id: Optional[str] = Field(default=None, max_length=100)


class EnrollmentCreate(BaseModel):
    student_id: str
    course_id: str
    status: Literal["active", "dropped", "completed", "withdrawn"] = "active"
    enrollment_date: date
    notes: Optional[str] = Field(default=None, max_length=1000)
    sis_id: Optional[str] = Field(default=None, max_length=100)


class EnrollmentUpdate(BaseModel):
    status: Optional[Literal["active", "dropped", "completed", "withdrawn"]] = None
    drop_date: Optional[date] = None
    grade: Optional[str] = Field(default=None, max_length=10)
    notes: Optional[str] = Field(default=None, max_length=1000)


class Enrollment(EnrollmentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime


class EnrollmentListResponse(BaseModel):
    items: List[Enrollment]
    total: int
    page: int
    page_size: int
    total_pages: int


# Attendance Session Schemas
class AttendanceSessionBase(BaseModel):
    course_id: str
    faculty_id: str
    session_date: date
    start_time: Optional[str] = Field(default=None, max_length=10)
    end_time: Optional[str] = Field(default=None, max_length=10)
    notes: Optional[str] = Field(default=None, max_length=1000)


class AttendanceSessionCreate(AttendanceSessionBase):
    pass


class AttendanceSessionUpdate(BaseModel):
    start_time: Optional[str] = Field(default=None, max_length=10)
    end_time: Optional[str] = Field(default=None, max_length=10)
    notes: Optional[str] = Field(default=None, max_length=1000)


class AttendanceSession(AttendanceSessionBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal["open", "submitted", "finalized"] = "open"
    total_students: int = 0
    present_count: int = 0
    absent_count: int = 0
    tardy_count: int = 0
    excused_count: int = 0
    submitted_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class AttendanceSessionListResponse(BaseModel):
    items: List[AttendanceSession]
    total: int
    page: int
    page_size: int
    total_pages: int


# Attendance Record Schemas
class AttendanceRecordBase(BaseModel):
    session_id: str
    student_id: str
    course_id: str
    attendance_date: date
    status: Literal["present", "absent", "tardy", "excused"]
    marked_by_id: str
    notes: Optional[str] = Field(default=None, max_length=500)


class AttendanceRecordCreate(AttendanceRecordBase):
    pass


class AttendanceRecordUpdate(BaseModel):
    status: Optional[Literal["present", "absent", "tardy", "excused"]] = None
    notes: Optional[str] = Field(default=None, max_length=500)


class AttendanceRecord(AttendanceRecordBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    marked_at: datetime
    is_synced_to_sis: bool = False
    previous_status: Optional[Literal["present", "absent", "tardy", "excused"]] = None
    can_undo: bool = False
    created_at: datetime
    updated_at: datetime


class AttendanceRecordListResponse(BaseModel):
    items: List[AttendanceRecord]
    total: int
    page: int
    page_size: int
    total_pages: int


class BulkAttendanceRecordItem(BaseModel):
    student_id: str
    status: Literal["present", "absent", "tardy", "excused"]
    notes: Optional[str] = Field(default=None, max_length=500)


class BulkAttendanceCreate(BaseModel):
    session_id: str
    course_id: str
    attendance_date: date
    marked_by_id: str
    records: List[BulkAttendanceRecordItem]


class BulkAttendanceUpdate(BaseModel):
    session_id: str
    status: Literal["present", "absent", "tardy", "excused"]
    student_ids: Optional[List[str]] = None


class BulkAttendanceError(BaseModel):
    student_id: str
    error: str


class BulkAttendanceResponse(BaseModel):
    success_count: int
    failure_count: int
    records: List[AttendanceRecord]
    errors: List[BulkAttendanceError]


# SIS Integration Schemas
class SISIntegrationBase(BaseModel):
    name: str = Field(max_length=200)
    provider: str = Field(max_length=100)
    api_base_url: str = Field(max_length=500)
    sync_frequency: Literal["realtime", "hourly", "daily", "weekly"] = "daily"
    sync_students: bool = True
    sync_courses: bool = True
    sync_enrollments: bool = True
    export_attendance: bool = True
    webhook_enabled: bool = False
    webhook_url: Optional[str] = Field(default=None, max_length=500)


class SISIntegrationCreate(SISIntegrationBase):
    api_key: Optional[str] = Field(default=None, max_length=500)
    api_secret: Optional[str] = Field(default=None, max_length=500)


class SISIntegrationUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    api_base_url: Optional[str] = Field(default=None, max_length=500)
    api_key: Optional[str] = Field(default=None, max_length=500)
    api_secret: Optional[str] = Field(default=None, max_length=500)
    status: Optional[Literal["active", "inactive", "error", "pending"]] = None
    sync_frequency: Optional[Literal["realtime", "hourly", "daily", "weekly"]] = None
    sync_students: Optional[bool] = None
    sync_courses: Optional[bool] = None
    sync_enrollments: Optional[bool] = None
    export_attendance: Optional[bool] = None
    webhook_enabled: Optional[bool] = None
    webhook_url: Optional[str] = Field(default=None, max_length=500)


class SISIntegration(SISIntegrationBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal["active", "inactive", "error", "pending"] = "pending"
    last_sync_at: Optional[datetime] = None
    last_sync_status: Optional[Literal["success", "partial", "failed"]] = None
    error_message: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class SISIntegrationListResponse(BaseModel):
    items: List[SISIntegration]
    total: int
    page: int
    page_size: int
    total_pages: int


class SISSyncRequest(BaseModel):
    sync_type: Literal["full", "incremental", "students", "courses", "enrollments", "attendance_export"]
    force: bool = False


class SISSyncJob(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    integration_id: str
    sync_type: Literal["full", "incremental", "students", "courses", "enrollments", "attendance_export"]
    status: Literal["pending", "running", "completed", "failed"] = "pending"
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    records_processed: int = 0
    records_created: int = 0
    records_updated: int = 0
    records_failed: int = 0
    error_message: Optional[str] = None
    error_details: Optional[dict[str, Any]] = None
    created_at: datetime


class SISSyncJobListResponse(BaseModel):
    items: List[SISSyncJob]
    total: int
    page: int
    page_size: int
    total_pages: int


# Audit Log Schemas
class AuditLog(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: Optional[str] = None
    user_email: Optional[str] = None
    action: Literal["create", "read", "update", "delete", "login", "logout", "export", "sync"]
    entity_type: Literal["user", "student", "course", "enrollment", "attendance_record", "attendance_session", "sis_integration", "notification", "report"]
    entity_id: Optional[str] = None
    description: str
    ip_address: Optional[str] = None
    user_agent: Optional[str] = None
    changes: Optional[dict[str, Any]] = None
    created_at: datetime


class AuditLogListResponse(BaseModel):
    items: List[AuditLog]
    total: int
    page: int
    page_size: int
    total_pages: int


# Notification Schemas
class NotificationBase(BaseModel):
    user_id: str
    type: Literal["alert", "reminder", "info", "warning"]
    channel: Literal["email", "sms", "in_app", "push"]
    title: str = Field(max_length=200)
    message: str = Field(max_length=2000)
    entity_type: Optional[str] = Field(default=None, max_length=50)
    entity_id: Optional[str] = None
    action_url: Optional[str] = Field(default=None, max_length=500)


class NotificationCreate(NotificationBase):
    pass


class Notification(NotificationBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    is_read: bool = False
    read_at: Optional[datetime] = None
    sent_at: Optional[datetime] = None
    created_at: datetime


class NotificationListResponse(BaseModel):
    items: List[Notification]
    total: int
    page: int
    page_size: int
    total_pages: int
    unread_count: int


class MarkAllReadRequest(BaseModel):
    user_id: str


class MarkAllReadResponse(BaseModel):
    updated_count: int


# Report Schemas
class ReportBase(BaseModel):
    type: Literal["attendance_daily", "attendance_weekly", "attendance_monthly", "chronic_absenteeism", "department_analytics", "student_transcript", "reconciliation"]
    name: str = Field(max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    generated_by_id: str
    parameters: Optional[dict[str, Any]] = None
    file_format: Literal["pdf", "csv", "xlsx"] = "pdf"


class ReportCreate(ReportBase):
    pass


class Report(ReportBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal["pending", "generating", "completed", "failed"] = "pending"
    file_url: Optional[str] = None
    file_size_bytes: Optional[int] = None
    error_message: Optional[str] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    created_at: datetime


class ReportListResponse(BaseModel):
    items: List[Report]
    total: int
    page: int
    page_size: int
    total_pages: int


class ReportDownloadResponse(BaseModel):
    download_url: str
    expires_at: datetime


# Dashboard Schemas
class DashboardStats(BaseModel):
    total_students: int
    total_courses: int
    total_faculty: int
    today_attendance_rate: float
    week_attendance_rate: float
    at_risk_students: int
    chronic_absenteeism_count: int
    pending_sessions: int
    active_courses: int
    last_updated_at: datetime


class AttendanceTrendDataPoint(BaseModel):
    date: date
    attendance_rate: float
    present_count: int
    absent_count: int
    tardy_count: int
    excused_count: int
    total_sessions: int


class AttendanceTrends(BaseModel):
    period_start: date
    period_end: date
    granularity: Literal["daily", "weekly", "monthly"]
    data_points: List[AttendanceTrendDataPoint]


class AtRiskStudent(BaseModel):
    student_id: str
    student_id_number: str
    first_name: str
    last_name: str
    email: str
    department_name: Optional[str] = None
    attendance_rate: float
    total_absences: int
    consecutive_absences: int
    risk_level: Literal["low", "medium", "high", "critical"]
    last_attendance_date: Optional[date] = None


class AtRiskStudentListResponse(BaseModel):
    items: List[AtRiskStudent]
    total: int
    page: int
    page_size: int
    total_pages: int


# Alert Rule Schemas
class AlertRuleBase(BaseModel):
    name: str = Field(max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    type: Literal["chronic_absenteeism", "consecutive_absences", "low_attendance_rate", "custom"]
    is_active: bool = True
    threshold_value: float = Field(ge=0)
    threshold_unit: Literal["percentage", "count", "days"]
    notification_channels: List[Literal["email", "sms", "in_app", "push"]] = ["in_app"]
    notify_roles: List[Literal["faculty", "administrator", "department_head", "student"]] = ["faculty", "administrator"]
    created_by_id: str


class AlertRuleCreate(AlertRuleBase):
    pass


class AlertRuleUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    is_active: Optional[bool] = None
    threshold_value: Optional[float] = Field(default=None, ge=0)
    threshold_unit: Optional[Literal["percentage", "count", "days"]] = None
    notification_channels: Optional[List[Literal["email", "sms", "in_app", "push"]]] = None
    notify_roles: Optional[List[Literal["faculty", "administrator", "department_head", "student"]]] = None


class AlertRule(AlertRuleBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime


class AlertRuleListResponse(BaseModel):
    items: List[AlertRule]
    total: int
    page: int
    page_size: int
    total_pages: int


# System Settings Schemas
class SystemSettingsBase(BaseModel):
    institution_name: str = Field(max_length=200)
    timezone: str = Field(max_length=50)
    academic_year: str = Field(max_length=20)
    current_term: str = Field(max_length=50)
    undo_window_minutes: int = Field(ge=1, le=1440)
    session_timeout_minutes: int = Field(ge=5, le=480)
    chronic_absence_threshold_percentage: float = Field(ge=0, le=100)
    at_risk_threshold_percentage: float = Field(ge=0, le=100)
    photo_privacy_default: bool
    enable_offline_mode: bool
    dashboard_refresh_seconds: int = Field(ge=5, le=300)
    data_retention_years: int = Field(ge=1, le=10)
    audit_log_retention_years: int = Field(ge=1, le=10)


class SystemSettingsUpdate(BaseModel):
    institution_name: Optional[str] = Field(default=None, max_length=200)
    timezone: Optional[str] = Field(default=None, max_length=50)
    academic_year: Optional[str] = Field(default=None, max_length=20)
    current_term: Optional[str] = Field(default=None, max_length=50)
    undo_window_minutes: Optional[int] = Field(default=None, ge=1, le=1440)
    session_timeout_minutes: Optional[int] = Field(default=None, ge=5, le=480)
    chronic_absence_threshold_percentage: Optional[float] = Field(default=None, ge=0, le=100)
    at_risk_threshold_percentage: Optional[float] = Field(default=None, ge=0, le=100)
    photo_privacy_default: Optional[bool] = None
    enable_offline_mode: Optional[bool] = None
    dashboard_refresh_seconds: Optional[int] = Field(default=None, ge=5, le=300)
    data_retention_years: Optional[int] = Field(default=None, ge=1, le=10)
    audit_log_retention_years: Optional[int] = Field(default=None, ge=1, le=10)


class SystemSettings(SystemSettingsBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    updated_at: datetime
    updated_by_id: Optional[str] = None


# Health Check
class HealthResponse(BaseModel):
    status: str
    timestamp: datetime