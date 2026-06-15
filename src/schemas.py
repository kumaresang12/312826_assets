from datetime import datetime, date
from typing import Optional, List, Any, Literal
from pydantic import BaseModel, ConfigDict, Field, EmailStr


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Student Schemas
class StudentCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    student_id_number: Optional[str] = Field(default=None, max_length=50)
    first_name: str = Field(max_length=100)
    middle_name: Optional[str] = Field(default=None, max_length=100)
    last_name: str = Field(max_length=100)
    date_of_birth: date
    gender: Literal["male", "female", "other"]
    grade_level: str = Field(max_length=20)
    section: str = Field(max_length=50)
    class_id: Optional[str] = None
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    address_line1: Optional[str] = Field(default=None, max_length=255)
    address_line2: Optional[str] = Field(default=None, max_length=255)
    city: Optional[str] = Field(default=None, max_length=100)
    state: Optional[str] = Field(default=None, max_length=100)
    postal_code: Optional[str] = Field(default=None, max_length=20)
    country: Optional[str] = Field(default=None, max_length=100)
    medical_conditions: Optional[str] = Field(default=None, max_length=2000)
    allergies: Optional[str] = Field(default=None, max_length=1000)
    medications: Optional[str] = Field(default=None, max_length=1000)
    blood_type: Optional[Literal["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-", "unknown"]] = None
    notes: Optional[str] = Field(default=None, max_length=2000)
    status: Literal["active", "inactive", "transferred", "graduated"] = "active"


class StudentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: Optional[str] = Field(default=None, max_length=100)
    middle_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    date_of_birth: Optional[date] = None
    gender: Optional[Literal["male", "female", "other"]] = None
    grade_level: Optional[str] = Field(default=None, max_length=20)
    section: Optional[str] = Field(default=None, max_length=50)
    class_id: Optional[str] = None
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    address_line1: Optional[str] = Field(default=None, max_length=255)
    address_line2: Optional[str] = Field(default=None, max_length=255)
    city: Optional[str] = Field(default=None, max_length=100)
    state: Optional[str] = Field(default=None, max_length=100)
    postal_code: Optional[str] = Field(default=None, max_length=20)
    country: Optional[str] = Field(default=None, max_length=100)
    medical_conditions: Optional[str] = Field(default=None, max_length=2000)
    allergies: Optional[str] = Field(default=None, max_length=1000)
    medications: Optional[str] = Field(default=None, max_length=1000)
    blood_type: Optional[Literal["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-", "unknown"]] = None
    notes: Optional[str] = Field(default=None, max_length=2000)
    status: Optional[Literal["active", "inactive", "transferred", "graduated"]] = None


class StudentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id_number: Optional[str] = None
    first_name: str
    middle_name: Optional[str] = None
    last_name: str
    full_name: Optional[str] = None
    date_of_birth: date
    age: Optional[int] = None
    gender: Literal["male", "female", "other"]
    grade_level: str
    section: str
    class_id: Optional[str] = None
    class_name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    address_line1: Optional[str] = None
    address_line2: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    postal_code: Optional[str] = None
    country: Optional[str] = None
    medical_conditions: Optional[str] = None
    allergies: Optional[str] = None
    medications: Optional[str] = None
    blood_type: Optional[str] = None
    notes: Optional[str] = None
    status: Literal["active", "inactive", "transferred", "graduated"]
    attendance_percentage: Optional[float] = None
    is_chronic_absentee: Optional[bool] = None
    emergency_contacts_count: Optional[int] = None
    created_at: datetime
    updated_at: datetime


class StudentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[StudentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class DuplicateGroup(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    match_score: float
    match_reason: str
    students: List[StudentResponse]


class DuplicateListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[DuplicateGroup]
    total: int
    page: int
    page_size: int


class MergeStudentsRequest(BaseModel):
    primary_student_id: str
    merge_student_ids: List[str]


class BulkImportResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    imported_count: int
    skipped_count: int
    error_count: int
    errors: List[dict[str, Any]]


# Emergency Contact Schemas
class EmergencyContactCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    student_id: str
    name: str = Field(max_length=200)
    relationship: Literal["parent", "guardian", "grandparent", "sibling", "aunt_uncle", "other"]
    phone_primary: str = Field(max_length=20)
    phone_secondary: Optional[str] = Field(default=None, max_length=20)
    email: Optional[str] = Field(default=None, max_length=255)
    address: Optional[str] = Field(default=None, max_length=500)
    is_primary: bool = False
    can_pickup: bool = True
    priority_order: Optional[int] = Field(default=None, ge=1, le=5)


class EmergencyContactUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=200)
    relationship: Optional[Literal["parent", "guardian", "grandparent", "sibling", "aunt_uncle", "other"]] = None
    phone_primary: Optional[str] = Field(default=None, max_length=20)
    phone_secondary: Optional[str] = Field(default=None, max_length=20)
    email: Optional[str] = Field(default=None, max_length=255)
    address: Optional[str] = Field(default=None, max_length=500)
    is_primary: Optional[bool] = None
    can_pickup: Optional[bool] = None
    priority_order: Optional[int] = Field(default=None, ge=1, le=5)


class EmergencyContactResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    student_name: Optional[str] = None
    name: str
    relationship: Literal["parent", "guardian", "grandparent", "sibling", "aunt_uncle", "other"]
    phone_primary: str
    phone_secondary: Optional[str] = None
    email: Optional[str] = None
    address: Optional[str] = None
    is_primary: bool
    can_pickup: bool
    priority_order: int
    created_at: datetime
    updated_at: datetime


class EmergencyContactListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[EmergencyContactResponse]
    total: int
    page: int
    page_size: int


# Class Schemas
class ClassCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=100)
    grade_level: str = Field(max_length=20)
    section: Optional[str] = Field(default=None, max_length=50)
    academic_year: str = Field(max_length=20)
    teacher_id: Optional[str] = None
    room_number: Optional[str] = Field(default=None, max_length=50)
    capacity: Optional[int] = Field(default=None, ge=1, le=100)
    description: Optional[str] = Field(default=None, max_length=500)


class ClassUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    grade_level: Optional[str] = Field(default=None, max_length=20)
    section: Optional[str] = Field(default=None, max_length=50)
    academic_year: Optional[str] = Field(default=None, max_length=20)
    teacher_id: Optional[str] = None
    room_number: Optional[str] = Field(default=None, max_length=50)
    capacity: Optional[int] = Field(default=None, ge=1, le=100)
    description: Optional[str] = Field(default=None, max_length=500)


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
    description: Optional[str] = None
    attendance_rate_today: Optional[float] = None
    created_at: datetime
    updated_at: datetime


class ClassListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ClassResponse]
    total: int
    page: int
    page_size: int


# Attendance Schemas
class AttendanceRecordCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    student_id: str
    class_id: str
    date: date
    status: Literal["present", "absent", "late", "excused"]
    check_in_time: Optional[str] = None
    check_out_time: Optional[str] = None
    notes: Optional[str] = Field(default=None, max_length=500)


class AttendanceRecordUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Optional[Literal["present", "absent", "late", "excused"]] = None
    check_in_time: Optional[str] = None
    check_out_time: Optional[str] = None
    notes: Optional[str] = Field(default=None, max_length=500)
    correction_reason: str = Field(max_length=500)


class AttendanceRecordResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    student_name: Optional[str] = None
    student_id_number: Optional[str] = None
    class_id: str
    class_name: Optional[str] = None
    date: date
    status: Literal["present", "absent", "late", "excused"]
    check_in_time: Optional[str] = None
    check_out_time: Optional[str] = None
    notes: Optional[str] = None
    marked_by_user_id: Optional[str] = None
    marked_by_user_name: Optional[str] = None
    correction_count: Optional[int] = None
    last_correction_reason: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class AttendanceListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AttendanceRecordResponse]
    total: int
    page: int
    page_size: int


class BulkAttendanceRecord(BaseModel):
    student_id: str
    status: Literal["present", "absent", "late", "excused"]
    notes: Optional[str] = Field(default=None, max_length=500)


class BulkAttendanceRequest(BaseModel):
    class_id: str
    date: date
    records: List[BulkAttendanceRecord]


class BulkAttendanceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    created_count: int
    updated_count: int
    records: List[AttendanceRecordResponse]


class AttendanceSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    student_id: str
    student_name: str
    period_start: date
    period_end: date
    total_days: int
    present_days: int
    absent_days: int
    late_days: int
    excused_days: int
    attendance_percentage: float
    is_chronic_absentee: bool


# Dashboard Schemas
class ClassAttendance(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    class_id: str
    class_name: str
    attendance_rate: float
    present_count: int
    absent_count: int


class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    date: date
    total_students: int
    total_classes: int
    present_today: int
    absent_today: int
    late_today: int
    excused_today: int
    attendance_rate_today: float
    attendance_rate_week: float
    attendance_rate_month: float
    chronic_absentees_count: int
    pending_notifications: int
    classes_attendance: List[ClassAttendance]


class AttendanceTrendDataPoint(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    date: date
    attendance_rate: float
    present_count: int
    absent_count: int
    late_count: int


class AttendanceTrendsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    period: str
    data_points: List[AttendanceTrendDataPoint]


class ChronicAbsenteeismAlert(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    student_id: str
    student_name: str
    student_id_number: str
    grade_level: str
    class_name: Optional[str] = None
    absence_rate: float
    absent_days: int
    total_days: int
    last_absence_date: Optional[date] = None
    primary_contact_name: Optional[str] = None
    primary_contact_phone: Optional[str] = None


class ChronicAbsenteeismListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ChronicAbsenteeismAlert]
    total: int
    page: int
    page_size: int


# User Schemas
class UserCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: str = Field(max_length=255)
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    role: Literal["admin", "administrator", "office_staff", "teacher", "parent"]
    phone: Optional[str] = Field(default=None, max_length=20)
    status: Literal["active", "inactive", "suspended"] = "active"


class UserUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    role: Optional[Literal["admin", "administrator", "office_staff", "teacher", "parent"]] = None
    phone: Optional[str] = Field(default=None, max_length=20)
    status: Optional[Literal["active", "inactive", "suspended"]] = None


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    first_name: str
    last_name: str
    full_name: Optional[str] = None
    role: Literal["admin", "administrator", "office_staff", "teacher", "parent"]
    phone: Optional[str] = None
    status: Literal["active", "inactive", "suspended"]
    last_login_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class UserListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[UserResponse]
    total: int
    page: int
    page_size: int


# Notification Schemas
class NotificationCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    type: Literal["absence", "chronic_absenteeism", "system", "report"]
    student_id: Optional[str] = None
    recipient_type: Literal["email", "sms", "both"]
    recipient_email: Optional[str] = Field(default=None, max_length=255)
    recipient_phone: Optional[str] = Field(default=None, max_length=20)
    subject: str = Field(max_length=200)
    message: str = Field(max_length=2000)


class NotificationUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Optional[Literal["pending", "sent", "failed", "read"]] = None


class NotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    type: Literal["absence", "chronic_absenteeism", "system", "report"]
    student_id: Optional[str] = None
    student_name: Optional[str] = None
    recipient_type: Literal["email", "sms", "both"]
    recipient_email: Optional[str] = None
    recipient_phone: Optional[str] = None
    subject: str
    message: str
    status: Literal["pending", "sent", "failed", "read"]
    sent_at: Optional[datetime] = None
    error_message: Optional[str] = None
    retry_count: Optional[int] = None
    created_at: datetime
    updated_at: datetime


class NotificationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[NotificationResponse]
    total: int
    page: int
    page_size: int


# Report Schemas
class ReportCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    type: Literal["daily_attendance", "weekly_attendance", "monthly_attendance", "student_directory", "emergency_contacts", "chronic_absenteeism"]
    format: Literal["pdf", "excel", "csv"]
    class_id: Optional[str] = None
    grade_level: Optional[str] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    include_inactive: bool = False


class ReportResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    type: Literal["daily_attendance", "weekly_attendance", "monthly_attendance", "student_directory", "emergency_contacts", "chronic_absenteeism"]
    format: Literal["pdf", "excel", "csv"]
    status: Literal["pending", "generating", "completed", "failed"]
    file_name: Optional[str] = None
    file_size: Optional[int] = None
    parameters: Optional[dict[str, Any]] = None
    generated_by_user_id: Optional[str] = None
    generated_by_user_name: Optional[str] = None
    error_message: Optional[str] = None
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class ReportListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ReportResponse]
    total: int
    page: int
    page_size: int


# Scheduled Report Schemas
class ScheduledReportCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=200)
    type: Literal["daily_attendance", "weekly_attendance", "monthly_attendance", "student_directory", "emergency_contacts", "chronic_absenteeism"]
    format: Literal["pdf", "excel", "csv"]
    schedule_cron: str = Field(max_length=100)
    recipients: List[str]
    class_id: Optional[str] = None
    grade_level: Optional[str] = None
    is_active: bool = True


class ScheduledReportUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=200)
    type: Optional[Literal["daily_attendance", "weekly_attendance", "monthly_attendance", "student_directory", "emergency_contacts", "chronic_absenteeism"]] = None
    format: Optional[Literal["pdf", "excel", "csv"]] = None
    schedule_cron: Optional[str] = Field(default=None, max_length=100)
    recipients: Optional[List[str]] = None
    class_id: Optional[str] = None
    grade_level: Optional[str] = None
    is_active: Optional[bool] = None


class ScheduledReportResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    type: Literal["daily_attendance", "weekly_attendance", "monthly_attendance", "student_directory", "emergency_contacts", "chronic_absenteeism"]
    format: Literal["pdf", "excel", "csv"]
    schedule_cron: str
    schedule_description: Optional[str] = None
    recipients: List[str]
    class_id: Optional[str] = None
    grade_level: Optional[str] = None
    is_active: bool
    last_run_at: Optional[datetime] = None
    next_run_at: Optional[datetime] = None
    run_count: Optional[int] = None
    created_at: datetime
    updated_at: datetime


class ScheduledReportListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ScheduledReportResponse]
    total: int
    page: int
    page_size: int


# Audit Log Schemas
class AuditLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    entity_type: Literal["student", "attendance", "class", "user", "notification", "report"]
    entity_id: str
    action: Literal["create", "update", "delete", "merge", "export"]
    user_id: str
    user_name: Optional[str] = None
    changes: Optional[dict[str, Any]] = None
    ip_address: Optional[str] = None
    user_agent: Optional[str] = None
    created_at: datetime


class AuditLogListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AuditLogResponse]
    total: int
    page: int
    page_size: int


# Settings Schemas
class SettingsUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    school_name: Optional[str] = Field(default=None, max_length=255)
    school_address: Optional[str] = Field(default=None, max_length=500)
    school_phone: Optional[str] = Field(default=None, max_length=20)
    school_email: Optional[str] = Field(default=None, max_length=255)
    timezone: Optional[str] = Field(default=None, max_length=50)
    academic_year: Optional[str] = Field(default=None, max_length=20)
    attendance_cutoff_time: Optional[str] = None
    late_threshold_minutes: Optional[int] = Field(default=None, ge=1, le=60)
    chronic_absenteeism_threshold: Optional[float] = Field(default=None, ge=0, le=100)
    auto_notification_enabled: Optional[bool] = None
    notification_delay_minutes: Optional[int] = Field(default=None, ge=0, le=120)
    sms_enabled: Optional[bool] = None
    email_enabled: Optional[bool] = None


class SettingsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    school_name: str
    school_address: Optional[str] = None
    school_phone: Optional[str] = None
    school_email: Optional[str] = None
    timezone: str
    academic_year: Optional[str] = None
    attendance_cutoff_time: str
    late_threshold_minutes: int
    chronic_absenteeism_threshold: float
    auto_notification_enabled: bool
    notification_delay_minutes: int
    sms_enabled: bool
    email_enabled: bool
    updated_at: datetime


# Academic Year Schemas
class AcademicYearCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=50)
    start_date: date
    end_date: date
    is_current: bool = False


class AcademicYearUpdate(BaseModel):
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
    total: int
    page: int
    page_size: int