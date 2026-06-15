from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime, date


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


class PaginationMeta(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total: int
    page: int
    page_size: int
    total_pages: int


# Auth Schemas
class LoginRequest(BaseModel):
    email: str
    password: str


class RefreshTokenRequest(BaseModel):
    refresh_token: str


class MfaVerifyRequest(BaseModel):
    code: str


class MfaSetupResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    secret: Optional[str] = None
    qr_code_url: Optional[str] = None
    backup_codes: Optional[List[str]] = None


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    first_name: str
    last_name: str
    full_name: Optional[str] = None
    role: Literal["faculty", "administrator", "student", "system_admin"]
    department_id: Optional[str] = None
    department_name: Optional[str] = None
    phone: Optional[str] = None
    employee_id: Optional[str] = None
    status: Literal["active", "inactive", "suspended"]
    mfa_enabled: bool = False
    last_login_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class AuthTokenResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    access_token: Optional[str] = None
    refresh_token: Optional[str] = None
    token_type: str = "Bearer"
    expires_in: Optional[int] = None
    user: Optional[UserResponse] = None
    requires_mfa: bool = False


class UserCreateRequest(BaseModel):
    email: str
    first_name: str
    last_name: str
    role: Literal["faculty", "administrator", "student", "system_admin"]
    department_id: Optional[str] = None
    phone: Optional[str] = None
    employee_id: Optional[str] = None


class UserUpdateRequest(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    role: Optional[Literal["faculty", "administrator", "student", "system_admin"]] = None
    department_id: Optional[str] = None
    phone: Optional[str] = None
    status: Optional[Literal["active", "inactive", "suspended"]] = None
    employee_id: Optional[str] = None


class UserListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[UserResponse]
    meta: PaginationMeta


# Department Schemas
class DepartmentCreateRequest(BaseModel):
    name: str
    code: str
    description: Optional[str] = None
    head_user_id: Optional[str] = None


class DepartmentUpdateRequest(BaseModel):
    name: Optional[str] = None
    code: Optional[str] = None
    description: Optional[str] = None
    head_user_id: Optional[str] = None
    status: Optional[Literal["active", "inactive"]] = None


class DepartmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    code: str
    description: Optional[str] = None
    head_user_id: Optional[str] = None
    head_user_name: Optional[str] = None
    status: Literal["active", "inactive"]
    student_count: int = 0
    course_count: int = 0
    faculty_count: int = 0
    created_at: datetime
    updated_at: datetime


class DepartmentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[DepartmentResponse]
    meta: PaginationMeta


# Student Schemas
class StudentCreateRequest(BaseModel):
    student_id_number: str
    first_name: str
    last_name: str
    email: str
    phone: Optional[str] = None
    date_of_birth: Optional[date] = None
    grade_level: Optional[str] = None
    department_id: Optional[str] = None
    enrollment_date: Optional[date] = None
    photo_url: Optional[str] = None
    photo_privacy_enabled: bool = False
    guardian_name: Optional[str] = None
    guardian_email: Optional[str] = None
    guardian_phone: Optional[str] = None
    address: Optional[str] = None


class StudentUpdateRequest(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    date_of_birth: Optional[date] = None
    grade_level: Optional[str] = None
    department_id: Optional[str] = None
    status: Optional[Literal["active", "inactive", "graduated", "withdrawn", "suspended"]] = None
    photo_url: Optional[str] = None
    photo_privacy_enabled: Optional[bool] = None
    guardian_name: Optional[str] = None
    guardian_email: Optional[str] = None
    guardian_phone: Optional[str] = None
    address: Optional[str] = None


class StudentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id_number: str
    first_name: str
    last_name: str
    full_name: Optional[str] = None
    email: str
    phone: Optional[str] = None
    date_of_birth: Optional[date] = None
    grade_level: Optional[str] = None
    department_id: Optional[str] = None
    department_name: Optional[str] = None
    status: Literal["active", "inactive", "graduated", "withdrawn", "suspended"]
    enrollment_date: Optional[date] = None
    photo_url: Optional[str] = None
    photo_privacy_enabled: bool = False
    guardian_name: Optional[str] = None
    guardian_email: Optional[str] = None
    guardian_phone: Optional[str] = None
    address: Optional[str] = None
    attendance_rate: Optional[float] = None
    at_risk: bool = False
    sis_external_id: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class StudentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[StudentResponse]
    meta: PaginationMeta


# Term Schemas
class TermCreateRequest(BaseModel):
    name: str
    start_date: date
    end_date: date
    academic_year: str
    description: Optional[str] = None


class TermUpdateRequest(BaseModel):
    name: Optional[str] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    academic_year: Optional[str] = None
    description: Optional[str] = None
    status: Optional[Literal["upcoming", "active", "completed"]] = None


class TermResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    start_date: date
    end_date: date
    academic_year: str
    description: Optional[str] = None
    status: Literal["upcoming", "active", "completed"]
    course_count: int = 0
    created_at: datetime
    updated_at: datetime


class TermListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TermResponse]
    meta: PaginationMeta


# Course Schemas
class CourseCreateRequest(BaseModel):
    course_code: str
    course_name: str
    description: Optional[str] = None
    department_id: Optional[str] = None
    term_id: str
    instructor_id: Optional[str] = None
    credits: Optional[int] = None
    max_enrollment: Optional[int] = None
    location: Optional[str] = None
    schedule: Optional[str] = None


class CourseUpdateRequest(BaseModel):
    course_name: Optional[str] = None
    description: Optional[str] = None
    department_id: Optional[str] = None
    instructor_id: Optional[str] = None
    credits: Optional[int] = None
    max_enrollment: Optional[int] = None
    location: Optional[str] = None
    schedule: Optional[str] = None
    status: Optional[Literal["active", "inactive", "completed", "cancelled"]] = None


class CourseResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    course_code: str
    course_name: str
    description: Optional[str] = None
    department_id: Optional[str] = None
    department_name: Optional[str] = None
    term_id: str
    term_name: Optional[str] = None
    instructor_id: Optional[str] = None
    instructor_name: Optional[str] = None
    credits: Optional[int] = None
    max_enrollment: Optional[int] = None
    current_enrollment: int = 0
    location: Optional[str] = None
    schedule: Optional[str] = None
    status: Literal["active", "inactive", "completed", "cancelled"]
    attendance_rate: Optional[float] = None
    sis_external_id: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class CourseListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[CourseResponse]
    meta: PaginationMeta


class RosterStudent(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    student: StudentResponse
    enrollment_id: str
    enrollment_status: Literal["enrolled", "dropped", "completed", "waitlisted"]
    enrolled_at: datetime


class CourseRosterResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    course: CourseResponse
    students: List[RosterStudent]
    total_students: int


# Class Session Schemas
class ClassSessionCreateRequest(BaseModel):
    session_date: date
    start_time: str
    end_time: str
    location: Optional[str] = None
    notes: Optional[str] = None
    session_type: Literal["regular", "makeup", "exam", "special"] = "regular"


class ClassSessionUpdateRequest(BaseModel):
    session_date: Optional[date] = None
    start_time: Optional[str] = None
    end_time: Optional[str] = None
    location: Optional[str] = None
    notes: Optional[str] = None
    session_type: Optional[Literal["regular", "makeup", "exam", "special"]] = None
    status: Optional[Literal["scheduled", "in_progress", "completed", "cancelled"]] = None


class ClassSessionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    course_id: str
    course_code: Optional[str] = None
    course_name: Optional[str] = None
    session_date: date
    start_time: str
    end_time: str
    location: Optional[str] = None
    notes: Optional[str] = None
    session_type: Literal["regular", "makeup", "exam", "special"]
    status: Literal["scheduled", "in_progress", "completed", "cancelled"]
    attendance_submitted: bool = False
    attendance_submitted_at: Optional[datetime] = None
    present_count: int = 0
    absent_count: int = 0
    total_students: int = 0
    created_at: datetime
    updated_at: datetime


class ClassSessionListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ClassSessionResponse]
    meta: PaginationMeta


# Enrollment Schemas
class EnrollmentCreateRequest(BaseModel):
    student_id: str
    course_id: str


class EnrollmentUpdateRequest(BaseModel):
    status: Optional[Literal["enrolled", "dropped", "completed", "waitlisted"]] = None


class EnrollmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    student_name: Optional[str] = None
    student_id_number: Optional[str] = None
    course_id: str
    course_code: Optional[str] = None
    course_name: Optional[str] = None
    status: Literal["enrolled", "dropped", "completed", "waitlisted"]
    enrolled_at: datetime
    dropped_at: Optional[datetime] = None
    attendance_rate: Optional[float] = None
    created_at: datetime
    updated_at: datetime


class EnrollmentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[EnrollmentResponse]
    meta: PaginationMeta


class BulkEnrollmentRequest(BaseModel):
    course_id: str
    student_ids: List[str]


class BulkOperationError(BaseModel):
    index: Optional[int] = None
    entity_id: Optional[str] = None
    error_message: Optional[str] = None


class BulkOperationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    operation_id: str
    total_count: int
    success_count: int
    failure_count: int
    errors: List[BulkOperationError] = []
    created_at: datetime


# Attendance Schemas
class AttendanceMarkRequest(BaseModel):
    session_id: str
    student_id: str
    status: Literal["present", "absent", "late", "excused", "partial", "not_marked"]
    notes: Optional[str] = None
    arrival_time: Optional[datetime] = None
    departure_time: Optional[datetime] = None


class AttendanceUpdateRequest(BaseModel):
    status: Optional[Literal["present", "absent", "late", "excused", "partial", "not_marked"]] = None
    notes: Optional[str] = None
    modification_reason: Optional[str] = None
    arrival_time: Optional[datetime] = None
    departure_time: Optional[datetime] = None


class AttendanceUndoRequest(BaseModel):
    reason: str


class AttendanceRecordResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    session_id: str
    session_date: Optional[date] = None
    student_id: str
    student_name: Optional[str] = None
    student_id_number: Optional[str] = None
    student_photo_url: Optional[str] = None
    course_id: Optional[str] = None
    course_code: Optional[str] = None
    course_name: Optional[str] = None
    status: Literal["present", "absent", "late", "excused", "partial", "not_marked"]
    notes: Optional[str] = None
    arrival_time: Optional[datetime] = None
    departure_time: Optional[datetime] = None
    marked_by_id: Optional[str] = None
    marked_by_name: Optional[str] = None
    marked_at: datetime
    can_undo: bool = False
    undo_deadline: Optional[datetime] = None
    is_offline_sync: bool = False
    modification_count: int = 0
    created_at: datetime
    updated_at: datetime


class AttendanceRecordListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AttendanceRecordResponse]
    meta: PaginationMeta


class AttendanceSummary(BaseModel):
    present: int = 0
    absent: int = 0
    late: int = 0
    excused: int = 0
    partial: int = 0
    not_marked: int = 0
    total: int = 0
    attendance_rate: float = 0.0


class SessionAttendanceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    session: ClassSessionResponse
    attendance_records: List[AttendanceRecordResponse]
    summary: AttendanceSummary


class BulkAttendanceRecord(BaseModel):
    student_id: str
    status: Literal["present", "absent", "late", "excused", "partial", "not_marked"]
    notes: Optional[str] = None


class BulkAttendanceRequest(BaseModel):
    session_id: str
    records: List[BulkAttendanceRecord]


class AttendanceSubmitRequest(BaseModel):
    session_id: str
    confirm_unmarked_as_absent: bool = False


class AttendanceSubmitSummary(BaseModel):
    present: int = 0
    absent: int = 0
    late: int = 0
    excused: int = 0
    partial: int = 0
    total: int = 0


class AttendanceSubmitResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    session_id: str
    submitted_at: datetime
    summary: AttendanceSubmitSummary


# Offline Sync Schemas
class OfflineSyncRecord(BaseModel):
    local_id: str
    session_id: str
    student_id: str
    status: Literal["present", "absent", "late", "excused", "partial", "not_marked"]
    notes: Optional[str] = None
    marked_at: datetime


class OfflineSyncRequest(BaseModel):
    device_id: str
    records: List[OfflineSyncRecord]


class OfflineSyncResult(BaseModel):
    local_id: str
    server_id: Optional[str] = None
    status: Literal["synced", "conflict", "failed"]
    conflict_resolution: Optional[str] = None
    error_message: Optional[str] = None


class OfflineSyncResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    sync_id: str
    synced_count: int
    conflict_count: int
    failed_count: int
    results: List[OfflineSyncResult]
    synced_at: datetime


class OfflineSyncItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    device_id: str
    local_id: str
    session_id: str
    student_id: str
    status: Literal["pending", "syncing", "synced", "failed"]
    sync_attempts: int = 0
    last_error: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class OfflineSyncListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[OfflineSyncItem]
    meta: PaginationMeta


# SIS Integration Schemas
class SisIntegrationCreateRequest(BaseModel):
    name: str
    provider: str
    api_base_url: str
    api_key: Optional[str] = None
    client_id: Optional[str] = None
    client_secret: Optional[str] = None
    sync_frequency_minutes: int = 60
    enabled_sync_types: List[str] = ["students", "courses", "enrollments"]
    field_mappings: Optional[dict[str, str]] = None


class SisIntegrationUpdateRequest(BaseModel):
    name: Optional[str] = None
    api_base_url: Optional[str] = None
    api_key: Optional[str] = None
    client_id: Optional[str] = None
    client_secret: Optional[str] = None
    sync_frequency_minutes: Optional[int] = None
    enabled_sync_types: Optional[List[str]] = None
    field_mappings: Optional[dict[str, str]] = None
    status: Optional[Literal["active", "inactive", "error", "syncing"]] = None


class SisIntegrationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    provider: str
    api_base_url: str
    status: Literal["active", "inactive", "error", "syncing"]
    sync_frequency_minutes: int
    enabled_sync_types: List[str]
    last_sync_at: Optional[datetime] = None
    last_sync_status: Optional[str] = None
    last_error_message: Optional[str] = None
    next_scheduled_sync: Optional[datetime] = None
    total_synced_students: int = 0
    total_synced_courses: int = 0
    created_at: datetime
    updated_at: datetime


class SisIntegrationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[SisIntegrationResponse]
    meta: PaginationMeta


class SisSyncTriggerRequest(BaseModel):
    sync_type: Literal["full", "incremental", "students", "courses", "enrollments", "attendance_export"]


class SisSyncJobResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    integration_id: str
    integration_name: Optional[str] = None
    sync_type: Literal["full", "incremental", "students", "courses", "enrollments", "attendance_export"]
    status: Literal["pending", "running", "completed", "failed", "cancelled"]
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    records_processed: int = 0
    records_created: int = 0
    records_updated: int = 0
    records_failed: int = 0
    error_message: Optional[str] = None
    error_details: Optional[dict[str, Any]] = None
    created_at: datetime


class SisSyncJobListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[SisSyncJobResponse]
    meta: PaginationMeta


class SisConnectionTestResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    success: bool
    message: str
    response_time_ms: int = 0
    api_version: Optional[str] = None
    tested_at: datetime


# Report Schemas
class ReportGenerateRequest(BaseModel):
    report_type: Literal["attendance_summary", "chronic_absenteeism", "course_attendance", "student_attendance", "department_overview", "at_risk_students"]
    format: Literal["pdf", "csv", "xlsx"]
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    term_id: Optional[str] = None
    department_id: Optional[str] = None
    course_id: Optional[str] = None
    student_id: Optional[str] = None
    include_charts: bool = True
    anonymize_data: bool = False


class ReportResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    report_type: Literal["attendance_summary", "chronic_absenteeism", "course_attendance", "student_attendance", "department_overview", "at_risk_students"]
    format: Literal["pdf", "csv", "xlsx"]
    status: Literal["pending", "generating", "completed", "failed"]
    file_name: Optional[str] = None
    file_size_bytes: Optional[int] = None
    parameters: dict[str, Any] = {}
    generated_by_id: Optional[str] = None
    generated_by_name: Optional[str] = None
    error_message: Optional[str] = None
    created_at: datetime
    completed_at: Optional[datetime] = None
    expires_at: Optional[datetime] = None


class ReportListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ReportResponse]
    meta: PaginationMeta


class ReportDownloadResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    download_url: str
    expires_at: datetime
    file_name: str
    file_size_bytes: int = 0


# Report Schedule Schemas
class ReportScheduleCreateRequest(BaseModel):
    name: str
    report_type: Literal["attendance_summary", "chronic_absenteeism", "course_attendance", "student_attendance", "department_overview", "at_risk_students"]
    frequency: Literal["daily", "weekly", "monthly"]
    format: Literal["pdf", "csv", "xlsx"]
    recipients: List[str]
    schedule_time: str = "08:00"
    schedule_day_of_week: Optional[int] = None
    schedule_day_of_month: Optional[int] = None
    term_id: Optional[str] = None
    department_id: Optional[str] = None
    include_charts: bool = True


class ReportScheduleUpdateRequest(BaseModel):
    name: Optional[str] = None
    frequency: Optional[Literal["daily", "weekly", "monthly"]] = None
    format: Optional[Literal["pdf", "csv", "xlsx"]] = None
    recipients: Optional[List[str]] = None
    schedule_time: Optional[str] = None
    schedule_day_of_week: Optional[int] = None
    schedule_day_of_month: Optional[int] = None
    term_id: Optional[str] = None
    department_id: Optional[str] = None
    include_charts: Optional[bool] = None
    is_active: Optional[bool] = None


class ReportScheduleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    report_type: Literal["attendance_summary", "chronic_absenteeism", "course_attendance", "student_attendance", "department_overview", "at_risk_students"]
    frequency: Literal["daily", "weekly", "monthly"]
    format: Literal["pdf", "csv", "xlsx"]
    recipients: List[str]
    schedule_time: str
    schedule_day_of_week: Optional[int] = None
    schedule_day_of_month: Optional[int] = None
    term_id: Optional[str] = None
    department_id: Optional[str] = None
    include_charts: bool = True
    is_active: bool = True
    last_run_at: Optional[datetime] = None
    next_run_at: Optional[datetime] = None
    created_by_id: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ReportScheduleListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ReportScheduleResponse]
    meta: PaginationMeta


# Dashboard Schemas
class DashboardOverviewResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_students: int = 0
    total_courses: int = 0
    active_sessions_today: int = 0
    overall_attendance_rate: float = 0.0
    attendance_rate_trend: float = 0.0
    at_risk_students_count: int = 0
    chronic_absenteeism_rate: float = 0.0
    pending_attendance_submissions: int = 0
    recent_sync_status: Literal["success", "partial", "failed", "none"] = "none"
    period_start: date
    period_end: date


class AttendanceTrendDataPoint(BaseModel):
    date: date
    attendance_rate: float
    present_count: int = 0
    absent_count: int = 0
    total_count: int = 0


class AttendanceTrendResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    data_points: List[AttendanceTrendDataPoint]
    average_rate: float = 0.0
    min_rate: float = 0.0
    max_rate: float = 0.0
    granularity: Literal["daily", "weekly", "monthly"]


class CourseAffected(BaseModel):
    course_id: str
    course_code: str
    course_name: str
    attendance_rate: float


class AtRiskStudentItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    student: StudentResponse
    attendance_rate: float
    absences_count: int = 0
    consecutive_absences: int = 0
    at_risk_since: date
    courses_affected: List[CourseAffected] = []


class AtRiskStudentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AtRiskStudentItem]
    meta: PaginationMeta
    threshold_used: float


class CourseAttendanceSummaryItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    course_id: str
    course_code: str
    course_name: str
    instructor_name: Optional[str] = None
    department_name: Optional[str] = None
    total_students: int = 0
    total_sessions: int = 0
    attendance_rate: float = 0.0
    at_risk_students: int = 0


class CourseAttendanceSummaryListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[CourseAttendanceSummaryItem]
    meta: PaginationMeta


# Notification Schemas
class NotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    type: Literal["alert", "info", "warning", "success"]
    category: Literal["attendance", "sync", "report", "system", "chronic_absence"]
    title: str
    message: str
    is_read: bool = False
    read_at: Optional[datetime] = None
    action_url: Optional[str] = None
    metadata: Optional[dict[str, Any]] = None
    created_at: datetime


class NotificationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[NotificationResponse]
    meta: PaginationMeta
    unread_count: int = 0


# Alert Rule Schemas
class AlertRuleCreateRequest(BaseModel):
    name: str
    description: Optional[str] = None
    type: Literal["chronic_absence", "attendance_threshold", "sync_failure", "custom"]
    threshold: float
    threshold_period_days: int = 30
    notification_channels: List[Literal["email", "in_app", "sms", "webhook"]]
    recipient_roles: Optional[List[Literal["faculty", "administrator", "system_admin"]]] = None
    recipient_user_ids: Optional[List[str]] = None
    department_id: Optional[str] = None
    course_id: Optional[str] = None


class AlertRuleUpdateRequest(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    threshold: Optional[float] = None
    threshold_period_days: Optional[int] = None
    notification_channels: Optional[List[Literal["email", "in_app", "sms", "webhook"]]] = None
    recipient_roles: Optional[List[Literal["faculty", "administrator", "system_admin"]]] = None
    recipient_user_ids: Optional[List[str]] = None
    is_active: Optional[bool] = None


class AlertRuleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    type: Literal["chronic_absence", "attendance_threshold", "sync_failure", "custom"]
    threshold: float
    threshold_period_days: int
    notification_channels: List[str]
    recipient_roles: Optional[List[str]] = None
    recipient_user_ids: Optional[List[str]] = None
    department_id: Optional[str] = None
    course_id: Optional[str] = None
    is_active: bool = True
    last_triggered_at: Optional[datetime] = None
    trigger_count: int = 0
    created_by_id: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class AlertRuleListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AlertRuleResponse]
    meta: PaginationMeta


# Audit Log Schemas
class AuditLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: Optional[str] = None
    user_email: Optional[str] = None
    user_name: Optional[str] = None
    action: str
    entity_type: str
    entity_id: Optional[str] = None
    entity_name: Optional[str] = None
    result: Literal["success", "failure"]
    ip_address: Optional[str] = None
    user_agent: Optional[str] = None
    request_path: Optional[str] = None
    request_method: Optional[str] = None
    changes: Optional[dict[str, Any]] = None
    error_message: Optional[str] = None
    created_at: datetime


class AuditLogListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AuditLogResponse]
    meta: PaginationMeta


# Settings Schemas
class SystemSettingsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    attendance_undo_window_minutes: int = 5
    chronic_absence_threshold_percent: float = 80.0
    session_timeout_minutes: int = 60
    default_timezone: str = "UTC"
    photo_privacy_default: bool = False
    mfa_required_roles: List[str] = []
    api_rate_limit_per_minute: int = 1000
    data_retention_years: int = 7
    audit_log_retention_years: int = 5
    updated_at: Optional[datetime] = None
    updated_by_name: Optional[str] = None


class SystemSettingsUpdateRequest(BaseModel):
    attendance_undo_window_minutes: Optional[int] = None
    chronic_absence_threshold_percent: Optional[float] = None
    session_timeout_minutes: Optional[int] = None
    default_timezone: Optional[str] = None
    photo_privacy_default: Optional[bool] = None
    mfa_required_roles: Optional[List[str]] = None
    api_rate_limit_per_minute: Optional[int] = None


class UserPreferencesResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    user_id: str
    theme: Literal["light", "dark", "system"] = "system"
    language: str = "en"
    timezone: str = "UTC"
    date_format: str = "YYYY-MM-DD"
    time_format: Literal["12h", "24h"] = "24h"
    notifications_enabled: bool = True
    email_notifications: bool = True
    sms_notifications: bool = False
    default_course_view: Literal["list", "grid", "calendar"] = "list"
    rows_per_page: int = 20
    updated_at: datetime


class UserPreferencesUpdateRequest(BaseModel):
    theme: Optional[Literal["light", "dark", "system"]] = None
    language: Optional[str] = None
    timezone: Optional[str] = None
    date_format: Optional[str] = None
    time_format: Optional[Literal["12h", "24h"]] = None
    notifications_enabled: Optional[bool] = None
    email_notifications: Optional[bool] = None
    sms_notifications: Optional[bool] = None
    default_course_view: Optional[Literal["list", "grid", "calendar"]] = None
    rows_per_page: Optional[int] = None


class MarkAllReadResponse(BaseModel):
    updated_count: int