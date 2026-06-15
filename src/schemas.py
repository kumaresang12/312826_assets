from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime, date


class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Student Schemas
class StudentCreate(BaseModel):
    student_id_number: str = Field(max_length=50)
    first_name: str = Field(max_length=100)
    middle_name: Optional[str] = Field(default=None, max_length=100)
    last_name: str = Field(max_length=100)
    date_of_birth: date
    gender: Literal["male", "female", "other"]
    grade_id: str
    section_id: str
    enrollment_date: Optional[date] = None
    status: Optional[Literal["active", "inactive", "transferred", "graduated"]] = "active"
    address_line1: Optional[str] = Field(default=None, max_length=255)
    address_line2: Optional[str] = Field(default=None, max_length=255)
    city: Optional[str] = Field(default=None, max_length=100)
    state: Optional[str] = Field(default=None, max_length=100)
    postal_code: Optional[str] = Field(default=None, max_length=20)
    country: Optional[str] = Field(default=None, max_length=100)
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    photo_url: Optional[str] = Field(default=None, max_length=500)


class StudentUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    middle_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    date_of_birth: Optional[date] = None
    gender: Optional[Literal["male", "female", "other"]] = None
    grade_id: Optional[str] = None
    section_id: Optional[str] = None
    status: Optional[Literal["active", "inactive", "transferred", "graduated"]] = None
    address_line1: Optional[str] = Field(default=None, max_length=255)
    address_line2: Optional[str] = Field(default=None, max_length=255)
    city: Optional[str] = Field(default=None, max_length=100)
    state: Optional[str] = Field(default=None, max_length=100)
    postal_code: Optional[str] = Field(default=None, max_length=20)
    country: Optional[str] = Field(default=None, max_length=100)
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    photo_url: Optional[str] = Field(default=None, max_length=500)


class StudentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id_number: str
    first_name: str
    middle_name: Optional[str] = None
    last_name: str
    full_name: str
    date_of_birth: date
    gender: Literal["male", "female", "other"]
    grade_id: str
    grade_name: str
    section_id: str
    section_name: str
    enrollment_date: Optional[date] = None
    status: Literal["active", "inactive", "transferred", "graduated"]
    address_line1: Optional[str] = None
    address_line2: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    postal_code: Optional[str] = None
    country: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    photo_url: Optional[str] = None
    attendance_percentage: float
    is_chronic_absentee: bool
    created_at: datetime
    updated_at: datetime


class StudentListResponse(BaseModel):
    items: List[StudentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Emergency Contact Schemas
class EmergencyContactCreate(BaseModel):
    name: str = Field(max_length=200)
    relationship: Literal["parent", "guardian", "grandparent", "sibling", "aunt_uncle", "other"]
    phone_primary: str = Field(max_length=20)
    phone_secondary: Optional[str] = Field(default=None, max_length=20)
    email: Optional[str] = Field(default=None, max_length=255)
    is_primary: Optional[bool] = False
    can_pickup: Optional[bool] = True
    priority: Optional[int] = Field(default=1, ge=1, le=5)


class EmergencyContactUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    relationship: Optional[Literal["parent", "guardian", "grandparent", "sibling", "aunt_uncle", "other"]] = None
    phone_primary: Optional[str] = Field(default=None, max_length=20)
    phone_secondary: Optional[str] = Field(default=None, max_length=20)
    email: Optional[str] = Field(default=None, max_length=255)
    is_primary: Optional[bool] = None
    can_pickup: Optional[bool] = None
    priority: Optional[int] = Field(default=None, ge=1, le=5)


class EmergencyContactResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    name: str
    relationship: Literal["parent", "guardian", "grandparent", "sibling", "aunt_uncle", "other"]
    phone_primary: str
    phone_secondary: Optional[str] = None
    email: Optional[str] = None
    is_primary: bool
    can_pickup: bool
    priority: int
    created_at: datetime
    updated_at: datetime


# Medical Info Schemas
class MedicalInfoUpdate(BaseModel):
    blood_type: Optional[Literal["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-", "unknown"]] = None
    allergies: Optional[str] = Field(default=None, max_length=2000)
    medications: Optional[str] = Field(default=None, max_length=2000)
    medical_conditions: Optional[str] = Field(default=None, max_length=2000)
    dietary_restrictions: Optional[str] = Field(default=None, max_length=1000)
    emergency_medical_consent: Optional[bool] = None
    insurance_provider: Optional[str] = Field(default=None, max_length=200)
    insurance_policy_number: Optional[str] = Field(default=None, max_length=100)
    physician_name: Optional[str] = Field(default=None, max_length=200)
    physician_phone: Optional[str] = Field(default=None, max_length=20)


class MedicalInfoResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    blood_type: Optional[str] = None
    allergies: Optional[str] = None
    medications: Optional[str] = None
    medical_conditions: Optional[str] = None
    dietary_restrictions: Optional[str] = None
    emergency_medical_consent: bool
    insurance_provider: Optional[str] = None
    insurance_policy_number: Optional[str] = None
    physician_name: Optional[str] = None
    physician_phone: Optional[str] = None
    updated_at: datetime


# Duplicate Group Schema
class DuplicateGroup(BaseModel):
    group_id: str
    match_score: float
    match_reason: str
    students: List[StudentResponse]


class DuplicateListResponse(BaseModel):
    items: List[DuplicateGroup]
    total: int
    page: int
    page_size: int


# Attendance Schemas
class AttendanceCreate(BaseModel):
    student_id: str
    date: date
    status: Literal["present", "absent", "late", "leave"]
    arrival_time: Optional[str] = None
    departure_time: Optional[str] = None
    notes: Optional[str] = Field(default=None, max_length=500)


class AttendanceCorrection(BaseModel):
    status: Literal["present", "absent", "late", "leave"]
    arrival_time: Optional[str] = None
    departure_time: Optional[str] = None
    notes: Optional[str] = Field(default=None, max_length=500)
    correction_reason: str = Field(max_length=500)


class AttendanceRecordResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    student_name: str
    student_id_number: str
    date: date
    status: Literal["present", "absent", "late", "leave"]
    arrival_time: Optional[str] = None
    departure_time: Optional[str] = None
    notes: Optional[str] = None
    marked_by: str
    marked_by_name: str
    is_corrected: bool
    correction_reason: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class AttendanceListResponse(BaseModel):
    items: List[AttendanceRecordResponse]
    total: int
    page: int
    page_size: int


class AttendanceSummary(BaseModel):
    total_days: int
    present_days: int
    absent_days: int
    late_days: int
    leave_days: int
    attendance_percentage: float


class StudentAttendanceEntry(BaseModel):
    student_id: str
    student_id_number: str
    student_name: str
    attendance_id: Optional[str] = None
    status: Literal["present", "absent", "late", "leave", "unmarked"]
    notes: Optional[str] = None


class ClassAttendanceResponse(BaseModel):
    date: date
    grade_level: str
    section: str
    total_students: int
    present_count: int
    absent_count: int
    late_count: int
    leave_count: int
    unmarked_count: int
    students: List[StudentAttendanceEntry]


class StudentAttendanceHistoryResponse(BaseModel):
    items: List[AttendanceRecordResponse]
    summary: AttendanceSummary
    total: int
    page: int
    page_size: int


class BulkAttendanceRecord(BaseModel):
    student_id: str
    status: Literal["present", "absent", "late", "leave"]
    notes: Optional[str] = Field(default=None, max_length=500)


class BulkAttendanceCreate(BaseModel):
    date: date
    records: List[BulkAttendanceRecord]


class BulkAttendanceResponse(BaseModel):
    success_count: int
    error_count: int
    errors: List[dict]


# Dashboard Schemas
class GradeAttendanceStats(BaseModel):
    grade_name: str
    attendance_rate: float
    student_count: int


class DashboardStats(BaseModel):
    date: date
    total_students: int
    present_count: int
    absent_count: int
    late_count: int
    leave_count: int
    unmarked_count: int
    attendance_rate: float
    chronic_absentee_count: int
    pending_notifications: int
    pending_tasks: int
    attendance_by_grade: List[GradeAttendanceStats]


class TrendDataPoint(BaseModel):
    date: date
    attendance_rate: float
    present_count: int
    absent_count: int


class AttendanceTrendsResponse(BaseModel):
    period: str
    data_points: List[TrendDataPoint]


class ChronicAbsenteeResponse(BaseModel):
    student_id: str
    student_id_number: str
    student_name: str
    grade_name: str
    section_name: str
    absence_percentage: float
    absent_days: int
    total_days: int
    escalation_status: Literal["none", "notified", "escalated"]
    last_notification_date: Optional[date] = None


class ChronicAbsenteeListResponse(BaseModel):
    items: List[ChronicAbsenteeResponse]
    total: int
    page: int
    page_size: int


class DashboardWidgetUpdate(BaseModel):
    widget_type: Literal["attendance_overview", "chronic_absentees", "attendance_trends", "grade_comparison", "recent_activity", "pending_tasks", "quick_actions"]
    position: Optional[int] = Field(default=None, ge=0)
    size: Optional[Literal["small", "medium", "large"]] = None
    is_visible: Optional[bool] = None
    config: Optional[dict[str, Any]] = None


class DashboardWidgetResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    widget_type: Literal["attendance_overview", "chronic_absentees", "attendance_trends", "grade_comparison", "recent_activity", "pending_tasks", "quick_actions"]
    title: str
    position: int
    size: Literal["small", "medium", "large"]
    is_visible: bool
    config: Optional[dict[str, Any]] = None


# Notification Schemas
class NotificationCreate(BaseModel):
    type: Literal["absence", "chronic_absenteeism", "escalation", "report", "system"]
    recipient_id: str
    student_id: Optional[str] = None
    channel: Literal["email", "sms"]
    template_id: str
    custom_message: Optional[str] = Field(default=None, max_length=2000)


class NotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    type: Literal["absence", "chronic_absenteeism", "escalation", "report", "system"]
    recipient_id: str
    recipient_name: str
    recipient_contact: str
    student_id: Optional[str] = None
    student_name: Optional[str] = None
    channel: Literal["email", "sms"]
    status: Literal["pending", "sent", "delivered", "failed"]
    subject: str
    message: str
    sent_at: Optional[datetime] = None
    delivered_at: Optional[datetime] = None
    failure_reason: Optional[str] = None
    retry_count: int
    created_at: datetime


class NotificationListResponse(BaseModel):
    items: List[NotificationResponse]
    total: int
    page: int
    page_size: int


# Notification Template Schemas
class NotificationTemplateCreate(BaseModel):
    name: str = Field(max_length=200)
    type: Literal["absence", "chronic_absenteeism", "escalation", "report"]
    channel: Literal["email", "sms"]
    language: str = Field(max_length=10)
    subject: str = Field(max_length=500)
    body: str = Field(max_length=5000)
    is_default: Optional[bool] = False


class NotificationTemplateUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    subject: Optional[str] = Field(default=None, max_length=500)
    body: Optional[str] = Field(default=None, max_length=5000)
    is_default: Optional[bool] = None


class NotificationTemplateResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    type: Literal["absence", "chronic_absenteeism", "escalation", "report"]
    channel: Literal["email", "sms"]
    language: str
    subject: str
    body: str
    is_default: bool
    variables: List[str]
    created_at: datetime
    updated_at: datetime


# Report Schemas
class ReportParameters(BaseModel):
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    grade_id: Optional[str] = None
    section_id: Optional[str] = None
    include_inactive: Optional[bool] = None


class ReportCreate(BaseModel):
    type: Literal["attendance_daily", "attendance_weekly", "attendance_monthly", "chronic_absenteeism", "student_directory", "emergency_contacts"]
    format: Literal["pdf", "excel", "csv"]
    parameters: ReportParameters


class ReportResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    type: Literal["attendance_daily", "attendance_weekly", "attendance_monthly", "chronic_absenteeism", "student_directory", "emergency_contacts"]
    name: str
    format: Literal["pdf", "excel", "csv"]
    status: Literal["pending", "generating", "completed", "failed"]
    parameters: dict[str, Any]
    file_url: Optional[str] = None
    file_size: Optional[int] = None
    generated_by: str
    generated_by_name: str
    error_message: Optional[str] = None
    created_at: datetime
    completed_at: Optional[datetime] = None


class ReportListResponse(BaseModel):
    items: List[ReportResponse]
    total: int
    page: int
    page_size: int


# Scheduled Report Schemas
class ScheduledReportCreate(BaseModel):
    name: str = Field(max_length=200)
    report_type: Literal["attendance_daily", "attendance_weekly", "attendance_monthly", "chronic_absenteeism"]
    format: Literal["pdf", "excel", "csv"]
    schedule: Literal["daily", "weekly", "monthly"]
    schedule_time: Optional[str] = None
    schedule_day: Optional[int] = Field(default=None, ge=0, le=31)
    parameters: Optional[dict[str, Any]] = None
    recipients: List[str]
    is_active: Optional[bool] = True


class ScheduledReportUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    format: Optional[Literal["pdf", "excel", "csv"]] = None
    schedule: Optional[Literal["daily", "weekly", "monthly"]] = None
    schedule_time: Optional[str] = None
    schedule_day: Optional[int] = Field(default=None, ge=0, le=31)
    parameters: Optional[dict[str, Any]] = None
    recipients: Optional[List[str]] = None
    is_active: Optional[bool] = None


class ScheduledReportResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    report_type: Literal["attendance_daily", "attendance_weekly", "attendance_monthly", "chronic_absenteeism"]
    format: Literal["pdf", "excel", "csv"]
    schedule: Literal["daily", "weekly", "monthly"]
    schedule_time: str
    schedule_day: Optional[int] = None
    parameters: dict[str, Any]
    recipients: List[str]
    is_active: bool
    last_run_at: Optional[datetime] = None
    next_run_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


# Workflow Schemas
class WorkflowAction(BaseModel):
    action_type: Literal["send_notification", "create_task", "escalate", "generate_report"]
    template_id: Optional[str] = None
    recipient_type: Optional[Literal["parent", "teacher", "admin"]] = None
    delay_minutes: Optional[int] = Field(default=0, ge=0)


class WorkflowTriggerConditions(BaseModel):
    event: Optional[str] = None
    threshold: Optional[float] = None
    grade_ids: Optional[List[str]] = None


class WorkflowCreate(BaseModel):
    name: str = Field(max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    type: Literal["absence_notification", "chronic_absenteeism_escalation", "report_generation"]
    trigger_conditions: WorkflowTriggerConditions
    actions: List[WorkflowAction]
    is_active: Optional[bool] = True


class WorkflowUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    trigger_conditions: Optional[dict[str, Any]] = None
    actions: Optional[List[dict[str, Any]]] = None
    is_active: Optional[bool] = None


class WorkflowResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    type: Literal["absence_notification", "chronic_absenteeism_escalation", "report_generation"]
    trigger_conditions: dict[str, Any]
    actions: List[dict[str, Any]]
    is_active: bool
    execution_count: int
    last_executed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class WorkflowToggle(BaseModel):
    is_active: bool


# Task Schemas
class TaskCreate(BaseModel):
    title: str = Field(max_length=300)
    description: Optional[str] = Field(default=None, max_length=2000)
    type: Literal["follow_up", "parent_contact", "counselor_referral", "admin_review", "other"]
    priority: Optional[Literal["low", "medium", "high", "urgent"]] = "medium"
    student_id: Optional[str] = None
    assigned_to: Optional[str] = None
    due_date: Optional[date] = None


class TaskUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=300)
    description: Optional[str] = Field(default=None, max_length=2000)
    priority: Optional[Literal["low", "medium", "high", "urgent"]] = None
    status: Optional[Literal["pending", "in_progress", "completed", "cancelled"]] = None
    assigned_to: Optional[str] = None
    due_date: Optional[date] = None
    resolution_notes: Optional[str] = Field(default=None, max_length=2000)


class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    description: Optional[str] = None
    type: Literal["follow_up", "parent_contact", "counselor_referral", "admin_review", "other"]
    priority: Literal["low", "medium", "high", "urgent"]
    status: Literal["pending", "in_progress", "completed", "cancelled"]
    student_id: Optional[str] = None
    student_name: Optional[str] = None
    assigned_to: Optional[str] = None
    assigned_to_name: Optional[str] = None
    created_by: str
    created_by_name: str
    due_date: Optional[date] = None
    is_overdue: bool
    resolution_notes: Optional[str] = None
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class TaskListResponse(BaseModel):
    items: List[TaskResponse]
    total: int
    page: int
    page_size: int


# Grade Schemas
class GradeCreate(BaseModel):
    name: str = Field(max_length=50)
    description: Optional[str] = Field(default=None, max_length=200)
    display_order: int = Field(ge=0)


class GradeUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=50)
    description: Optional[str] = Field(default=None, max_length=200)
    display_order: Optional[int] = Field(default=None, ge=0)


class GradeResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    display_order: int
    student_count: int
    section_count: int
    created_at: datetime


# Section Schemas
class SectionCreate(BaseModel):
    name: str = Field(max_length=50)
    grade_id: str
    teacher_id: Optional[str] = None
    capacity: Optional[int] = Field(default=None, ge=1)


class SectionUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=50)
    teacher_id: Optional[str] = None
    capacity: Optional[int] = Field(default=None, ge=1)


class SectionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    grade_id: str
    grade_name: str
    teacher_id: Optional[str] = None
    teacher_name: Optional[str] = None
    capacity: Optional[int] = None
    student_count: int
    created_at: datetime


# User Schemas
class UserCreate(BaseModel):
    email: str = Field(max_length=255)
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    role: Literal["admin", "administrator", "office_staff", "teacher", "parent"]
    phone: Optional[str] = Field(default=None, max_length=20)
    is_active: Optional[bool] = True


class UserUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    role: Optional[Literal["admin", "administrator", "office_staff", "teacher", "parent"]] = None
    phone: Optional[str] = Field(default=None, max_length=20)
    is_active: Optional[bool] = None


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    first_name: str
    last_name: str
    full_name: str
    role: Literal["admin", "administrator", "office_staff", "teacher", "parent"]
    phone: Optional[str] = None
    is_active: bool
    last_login_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class UserListResponse(BaseModel):
    items: List[UserResponse]
    total: int
    page: int
    page_size: int


# Audit Log Schemas
class AuditLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    entity_type: str
    entity_id: str
    action: Literal["create", "update", "delete", "view", "export"]
    user_id: str
    user_name: str
    user_role: str
    changes: Optional[dict[str, Any]] = None
    ip_address: str
    user_agent: str
    created_at: datetime


class AuditLogListResponse(BaseModel):
    items: List[AuditLogResponse]
    total: int
    page: int
    page_size: int


# Settings Schemas
class SettingsUpdate(BaseModel):
    school_name: Optional[str] = Field(default=None, max_length=200)
    school_address: Optional[str] = Field(default=None, max_length=500)
    school_phone: Optional[str] = Field(default=None, max_length=20)
    school_email: Optional[str] = None
    timezone: Optional[str] = Field(default=None, max_length=50)
    date_format: Optional[str] = Field(default=None, max_length=20)
    time_format: Optional[str] = Field(default=None, max_length=20)
    academic_year_id: Optional[str] = None
    chronic_absence_threshold: Optional[float] = Field(default=None, ge=1, le=100)
    escalation_threshold: Optional[float] = Field(default=None, ge=1, le=100)
    notification_sla_minutes: Optional[int] = Field(default=None, ge=1)
    session_timeout_minutes: Optional[int] = Field(default=None, ge=5)
    mfa_enabled: Optional[bool] = None
    default_language: Optional[str] = Field(default=None, max_length=10)


class SettingsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    school_name: str
    school_address: Optional[str] = None
    school_phone: Optional[str] = None
    school_email: Optional[str] = None
    timezone: str
    date_format: str
    time_format: str
    academic_year_id: Optional[str] = None
    chronic_absence_threshold: float
    escalation_threshold: float
    notification_sla_minutes: int
    session_timeout_minutes: int
    mfa_enabled: bool
    default_language: str
    supported_languages: List[str]


# Academic Year Schemas
class AcademicYearCreate(BaseModel):
    name: str = Field(max_length=50)
    start_date: date
    end_date: date
    is_current: Optional[bool] = False


class AcademicYearUpdate(BaseModel):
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
    total_school_days: int
    created_at: datetime


# Import/Export Schemas
class ImportError(BaseModel):
    row: int
    message: str


class BulkImportResponse(BaseModel):
    imported_count: int
    skipped_count: int
    error_count: int
    errors: List[ImportError]


# Merge Schema
class MergeDuplicatesRequest(BaseModel):
    primary_student_id: str
    merge_student_ids: List[str] = Field(min_length=1)