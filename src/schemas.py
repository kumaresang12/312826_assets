from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime, date


# Pagination Meta
class PaginationMeta(BaseModel):
    total: int = 0
    page: int = 1
    page_size: int = 20
    total_pages: int = 0


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None


# Student Schemas
class StudentBase(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    email: str = Field(max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    date_of_birth: Optional[date] = None
    gender: Optional[Literal["male", "female", "other", "prefer_not_to_say"]] = None
    address: Optional[str] = Field(default=None, max_length=500)
    city: Optional[str] = Field(default=None, max_length=100)
    state: Optional[str] = Field(default=None, max_length=100)
    postal_code: Optional[str] = Field(default=None, max_length=20)
    country: Optional[str] = Field(default=None, max_length=100)
    emergency_contact_name: Optional[str] = Field(default=None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)
    photo_url: Optional[str] = Field(default=None, max_length=500)
    biometric_id: Optional[str] = Field(default=None, max_length=100)
    status: Literal["active", "inactive", "graduated", "withdrawn", "suspended"] = "active"
    enrollment_date: date
    graduation_date: Optional[date] = None
    batch_id: Optional[str] = None
    program_id: Optional[str] = None
    notes: Optional[str] = None


class StudentCreate(StudentBase):
    pass


class StudentUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    date_of_birth: Optional[date] = None
    gender: Optional[Literal["male", "female", "other", "prefer_not_to_say"]] = None
    address: Optional[str] = Field(default=None, max_length=500)
    city: Optional[str] = Field(default=None, max_length=100)
    state: Optional[str] = Field(default=None, max_length=100)
    postal_code: Optional[str] = Field(default=None, max_length=20)
    country: Optional[str] = Field(default=None, max_length=100)
    emergency_contact_name: Optional[str] = Field(default=None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)
    photo_url: Optional[str] = Field(default=None, max_length=500)
    biometric_id: Optional[str] = Field(default=None, max_length=100)
    status: Optional[Literal["active", "inactive", "graduated", "withdrawn", "suspended"]] = None
    graduation_date: Optional[date] = None
    batch_id: Optional[str] = None
    program_id: Optional[str] = None
    notes: Optional[str] = None


class StudentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    first_name: str
    last_name: str
    email: str
    phone: Optional[str] = None
    date_of_birth: Optional[date] = None
    gender: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    postal_code: Optional[str] = None
    country: Optional[str] = None
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None
    photo_url: Optional[str] = None
    biometric_id: Optional[str] = None
    status: str
    enrollment_date: date
    graduation_date: Optional[date] = None
    batch_id: Optional[str] = None
    program_id: Optional[str] = None
    batch_name: Optional[str] = None
    program_name: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class StudentListResponse(BaseModel):
    data: List[StudentResponse]
    meta: PaginationMeta


# Document Schemas
class DocumentCreate(BaseModel):
    document_type: Literal["id_card", "transcript", "certificate", "photo", "medical", "other"]
    name: str = Field(max_length=255)
    file_url: str = Field(max_length=500)
    file_size: int = Field(ge=0)
    mime_type: str = Field(max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)


class DocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    document_type: str
    name: str
    file_url: str
    file_size: int
    mime_type: str
    description: Optional[str] = None
    uploaded_by: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class DocumentListResponse(BaseModel):
    data: List[DocumentResponse]
    meta: PaginationMeta


# Attendance Summary
class CourseSummary(BaseModel):
    course_id: str
    course_name: str
    total_sessions: int
    present_count: int
    attendance_rate: float


class AttendanceSummary(BaseModel):
    student_id: str
    student_name: str
    total_sessions: int
    present_count: int
    absent_count: int
    late_count: int
    excused_count: int
    attendance_rate: float
    by_course: List[CourseSummary]


# Program Schemas
class ProgramBase(BaseModel):
    code: str = Field(max_length=20)
    name: str = Field(max_length=200)
    description: Optional[str] = None
    department_id: Optional[str] = None
    duration_months: int = Field(ge=1)
    total_credits: Optional[int] = Field(default=None, ge=0)
    status: Literal["active", "inactive", "archived"] = "active"


class ProgramCreate(ProgramBase):
    pass


class ProgramUpdate(BaseModel):
    code: Optional[str] = Field(default=None, max_length=20)
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = None
    department_id: Optional[str] = None
    duration_months: Optional[int] = Field(default=None, ge=1)
    total_credits: Optional[int] = Field(default=None, ge=0)
    status: Optional[Literal["active", "inactive", "archived"]] = None


class ProgramResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    code: str
    name: str
    description: Optional[str] = None
    department_id: Optional[str] = None
    department_name: Optional[str] = None
    duration_months: int
    total_credits: Optional[int] = None
    status: str
    created_at: datetime
    updated_at: datetime


class ProgramListResponse(BaseModel):
    data: List[ProgramResponse]
    meta: PaginationMeta


# Batch Schemas
class BatchBase(BaseModel):
    name: str = Field(max_length=100)
    code: str = Field(max_length=20)
    program_id: str
    start_date: date
    end_date: date
    capacity: int = Field(ge=1)
    status: Literal["upcoming", "active", "completed", "cancelled"] = "upcoming"
    coordinator_id: Optional[str] = None
    notes: Optional[str] = None


class BatchCreate(BatchBase):
    pass


class BatchUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    code: Optional[str] = Field(default=None, max_length=20)
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    capacity: Optional[int] = Field(default=None, ge=1)
    status: Optional[Literal["upcoming", "active", "completed", "cancelled"]] = None
    coordinator_id: Optional[str] = None
    notes: Optional[str] = None


class BatchResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    code: str
    program_id: str
    program_name: Optional[str] = None
    start_date: date
    end_date: date
    capacity: int
    enrolled_count: int = 0
    status: str
    coordinator_id: Optional[str] = None
    coordinator_name: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class BatchListResponse(BaseModel):
    data: List[BatchResponse]
    meta: PaginationMeta


# Course Schemas
class CourseBase(BaseModel):
    code: str = Field(max_length=20)
    name: str = Field(max_length=200)
    description: Optional[str] = None
    program_id: Optional[str] = None
    credits: int = Field(default=0, ge=0)
    hours: int = Field(default=0, ge=0)
    instructor_id: Optional[str] = None
    status: Literal["active", "inactive", "archived"] = "active"


class CourseCreate(CourseBase):
    pass


class CourseUpdate(BaseModel):
    code: Optional[str] = Field(default=None, max_length=20)
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = None
    program_id: Optional[str] = None
    credits: Optional[int] = Field(default=None, ge=0)
    hours: Optional[int] = Field(default=None, ge=0)
    instructor_id: Optional[str] = None
    status: Optional[Literal["active", "inactive", "archived"]] = None


class CourseResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    code: str
    name: str
    description: Optional[str] = None
    program_id: Optional[str] = None
    program_name: Optional[str] = None
    credits: int
    hours: int
    instructor_id: Optional[str] = None
    instructor_name: Optional[str] = None
    status: str
    created_at: datetime
    updated_at: datetime


class CourseListResponse(BaseModel):
    data: List[CourseResponse]
    meta: PaginationMeta


# Instructor Schemas
class InstructorBase(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    email: str = Field(max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    department_id: Optional[str] = None
    specialization: Optional[str] = Field(default=None, max_length=200)
    qualification: Optional[str] = Field(default=None, max_length=200)
    photo_url: Optional[str] = Field(default=None, max_length=500)
    hire_date: Optional[date] = None
    status: Literal["active", "inactive", "on_leave"] = "active"


class InstructorCreate(InstructorBase):
    pass


class InstructorUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    department_id: Optional[str] = None
    specialization: Optional[str] = Field(default=None, max_length=200)
    qualification: Optional[str] = Field(default=None, max_length=200)
    photo_url: Optional[str] = Field(default=None, max_length=500)
    hire_date: Optional[date] = None
    status: Optional[Literal["active", "inactive", "on_leave"]] = None


class InstructorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    employee_id: str
    first_name: str
    last_name: str
    email: str
    phone: Optional[str] = None
    department_id: Optional[str] = None
    department_name: Optional[str] = None
    specialization: Optional[str] = None
    qualification: Optional[str] = None
    photo_url: Optional[str] = None
    hire_date: Optional[date] = None
    status: str
    created_at: datetime
    updated_at: datetime


class InstructorListResponse(BaseModel):
    data: List[InstructorResponse]
    meta: PaginationMeta


# Schedule Schemas
class ScheduleBase(BaseModel):
    course_id: str
    batch_id: str
    instructor_id: str
    room_id: Optional[str] = None
    day_of_week: Literal["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]
    start_time: str
    end_time: str
    effective_from: date
    effective_to: Optional[date] = None
    is_recurring: bool = True


class ScheduleCreate(ScheduleBase):
    pass


class ScheduleUpdate(BaseModel):
    instructor_id: Optional[str] = None
    room_id: Optional[str] = None
    day_of_week: Optional[Literal["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]] = None
    start_time: Optional[str] = None
    end_time: Optional[str] = None
    effective_from: Optional[date] = None
    effective_to: Optional[date] = None
    is_recurring: Optional[bool] = None


class ScheduleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    course_id: str
    course_name: Optional[str] = None
    batch_id: str
    batch_name: Optional[str] = None
    instructor_id: str
    instructor_name: Optional[str] = None
    room_id: Optional[str] = None
    room_name: Optional[str] = None
    day_of_week: str
    start_time: str
    end_time: str
    effective_from: date
    effective_to: Optional[date] = None
    is_recurring: bool
    created_at: datetime
    updated_at: datetime


class ScheduleListResponse(BaseModel):
    data: List[ScheduleResponse]
    meta: PaginationMeta


# Attendance Session Schemas
class AttendanceSessionBase(BaseModel):
    schedule_id: Optional[str] = None
    course_id: str
    batch_id: str
    instructor_id: str
    room_id: Optional[str] = None
    session_date: date
    start_time: Optional[datetime] = None
    notes: Optional[str] = None


class AttendanceSessionCreate(AttendanceSessionBase):
    pass


class AttendanceSessionUpdate(BaseModel):
    instructor_id: Optional[str] = None
    room_id: Optional[str] = None
    session_date: Optional[date] = None
    start_time: Optional[datetime] = None
    end_time: Optional[datetime] = None
    status: Optional[Literal["scheduled", "in_progress", "completed", "cancelled"]] = None
    notes: Optional[str] = None


class AttendanceSessionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    schedule_id: Optional[str] = None
    course_id: str
    course_name: Optional[str] = None
    batch_id: str
    batch_name: Optional[str] = None
    instructor_id: str
    instructor_name: Optional[str] = None
    room_id: Optional[str] = None
    room_name: Optional[str] = None
    session_date: date
    start_time: Optional[datetime] = None
    end_time: Optional[datetime] = None
    status: str
    total_students: int = 0
    present_count: int = 0
    absent_count: int = 0
    late_count: int = 0
    qr_code_token: Optional[str] = None
    qr_code_expires_at: Optional[datetime] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class AttendanceSessionListResponse(BaseModel):
    data: List[AttendanceSessionResponse]
    meta: PaginationMeta


class QRCodeResponse(BaseModel):
    session_id: str
    qr_code_token: str
    qr_code_data: str
    expires_at: datetime


# Attendance Record Schemas
class AttendanceRecordBase(BaseModel):
    session_id: str
    student_id: str
    status: Literal["present", "absent", "late", "excused", "early_leave"]
    check_in_time: Optional[datetime] = None
    check_in_method: Literal["biometric", "qr_code", "manual", "auto"] = "manual"
    remarks: Optional[str] = None


class AttendanceRecordCreate(AttendanceRecordBase):
    pass


class AttendanceRecordUpdate(BaseModel):
    status: Optional[Literal["present", "absent", "late", "excused", "early_leave"]] = None
    check_in_time: Optional[datetime] = None
    check_out_time: Optional[datetime] = None
    remarks: Optional[str] = None


class AttendanceRecordResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    session_id: str
    student_id: str
    student_name: Optional[str] = None
    student_code: Optional[str] = None
    status: str
    check_in_time: Optional[datetime] = None
    check_out_time: Optional[datetime] = None
    check_in_method: str
    location_lat: Optional[float] = None
    location_lng: Optional[float] = None
    device_info: Optional[str] = None
    remarks: Optional[str] = None
    marked_by: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class AttendanceRecordListResponse(BaseModel):
    data: List[AttendanceRecordResponse]
    meta: PaginationMeta


class BulkAttendanceRecordItem(BaseModel):
    student_id: str
    status: Literal["present", "absent", "late", "excused", "early_leave"]
    remarks: Optional[str] = None


class BulkAttendanceRecordCreate(BaseModel):
    session_id: str
    records: List[BulkAttendanceRecordItem]


class BulkAttendanceError(BaseModel):
    student_id: str
    error: str


class BulkAttendanceResult(BaseModel):
    success_count: int
    error_count: int
    records: List[AttendanceRecordResponse]
    errors: List[BulkAttendanceError]


class QRCheckIn(BaseModel):
    qr_token: str = Field(max_length=100)
    student_id: str
    location_lat: Optional[float] = None
    location_lng: Optional[float] = None
    device_info: Optional[str] = Field(default=None, max_length=255)


class BiometricCheckIn(BaseModel):
    biometric_id: str = Field(max_length=100)
    session_id: str
    device_id: Optional[str] = Field(default=None, max_length=100)


# Leave Request Schemas
class LeaveRequestBase(BaseModel):
    student_id: str
    leave_type: Literal["sick", "personal", "family_emergency", "academic", "other"]
    start_date: date
    end_date: date
    reason: str
    supporting_document_url: Optional[str] = Field(default=None, max_length=500)


class LeaveRequestCreate(LeaveRequestBase):
    pass


class LeaveRequestUpdate(BaseModel):
    leave_type: Optional[Literal["sick", "personal", "family_emergency", "academic", "other"]] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    reason: Optional[str] = None
    supporting_document_url: Optional[str] = Field(default=None, max_length=500)


class LeaveApproval(BaseModel):
    comments: Optional[str] = None


class LeaveRejection(BaseModel):
    reason: str


class LeaveRequestResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    request_number: str
    student_id: str
    student_name: Optional[str] = None
    leave_type: str
    start_date: date
    end_date: date
    reason: str
    supporting_document_url: Optional[str] = None
    status: str
    reviewed_by: Optional[str] = None
    reviewer_name: Optional[str] = None
    reviewed_at: Optional[datetime] = None
    review_comments: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class LeaveRequestListResponse(BaseModel):
    data: List[LeaveRequestResponse]
    meta: PaginationMeta


# Department Schemas
class DepartmentBase(BaseModel):
    code: str = Field(max_length=20)
    name: str = Field(max_length=200)
    description: Optional[str] = None
    head_id: Optional[str] = None
    status: Literal["active", "inactive"] = "active"


class DepartmentCreate(DepartmentBase):
    pass


class DepartmentUpdate(BaseModel):
    code: Optional[str] = Field(default=None, max_length=20)
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = None
    head_id: Optional[str] = None
    status: Optional[Literal["active", "inactive"]] = None


class DepartmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    code: str
    name: str
    description: Optional[str] = None
    head_id: Optional[str] = None
    head_name: Optional[str] = None
    status: str
    created_at: datetime
    updated_at: datetime


class DepartmentListResponse(BaseModel):
    data: List[DepartmentResponse]
    meta: PaginationMeta


# Room Schemas
class RoomBase(BaseModel):
    name: str = Field(max_length=100)
    code: str = Field(max_length=20)
    building: str = Field(max_length=100)
    floor: int = 1
    capacity: int = Field(ge=1)
    room_type: Literal["classroom", "lab", "lecture_hall", "seminar_room", "workshop"]
    facilities: Optional[List[str]] = None
    status: Literal["available", "occupied", "maintenance"] = "available"


class RoomCreate(RoomBase):
    pass


class RoomUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    code: Optional[str] = Field(default=None, max_length=20)
    building: Optional[str] = Field(default=None, max_length=100)
    floor: Optional[int] = None
    capacity: Optional[int] = Field(default=None, ge=1)
    room_type: Optional[Literal["classroom", "lab", "lecture_hall", "seminar_room", "workshop"]] = None
    facilities: Optional[List[str]] = None
    status: Optional[Literal["available", "occupied", "maintenance"]] = None


class RoomResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    code: str
    building: str
    floor: int
    capacity: int
    room_type: str
    facilities: List[str] = []
    status: str
    created_at: datetime
    updated_at: datetime


class RoomListResponse(BaseModel):
    data: List[RoomResponse]
    meta: PaginationMeta


# Report Schemas
class ReportBase(BaseModel):
    name: str = Field(max_length=200)
    description: Optional[str] = None
    report_type: Literal["attendance_summary", "student_performance", "course_analytics", "batch_comparison", "instructor_workload", "custom"]
    configuration: dict
    is_scheduled: bool = False
    schedule_cron: Optional[str] = Field(default=None, max_length=50)


class ReportCreate(ReportBase):
    pass


class ReportUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = None
    configuration: Optional[dict] = None
    is_scheduled: Optional[bool] = None
    schedule_cron: Optional[str] = Field(default=None, max_length=50)


class ReportResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    report_type: str
    configuration: dict
    created_by: str
    creator_name: Optional[str] = None
    is_scheduled: bool
    schedule_cron: Optional[str] = None
    last_run_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class ReportListResponse(BaseModel):
    data: List[ReportResponse]
    meta: PaginationMeta


class ReportRunParameters(BaseModel):
    date_from: Optional[date] = None
    date_to: Optional[date] = None
    filters: Optional[dict] = None


class ReportResult(BaseModel):
    report_id: str
    report_name: str
    generated_at: datetime
    parameters: dict
    summary: dict
    data: List[dict]
    charts: List[dict] = []


class ExportResponse(BaseModel):
    download_url: str
    file_name: str
    expires_at: datetime


# Dashboard Schemas
class AttendanceByStatus(BaseModel):
    present: int = 0
    absent: int = 0
    late: int = 0
    excused: int = 0


class DashboardOverview(BaseModel):
    total_students: int = 0
    active_students: int = 0
    total_instructors: int = 0
    active_batches: int = 0
    active_courses: int = 0
    todays_sessions: int = 0
    sessions_in_progress: int = 0
    overall_attendance_rate: float = 0.0
    pending_leave_requests: int = 0
    recent_alerts_count: int = 0
    attendance_by_status: AttendanceByStatus


class TrendDataPoint(BaseModel):
    date: str
    attendance_rate: float
    present_count: int
    absent_count: int
    total_sessions: int


class AttendanceTrends(BaseModel):
    period: str
    data_points: List[TrendDataPoint]


class LiveSession(BaseModel):
    session_id: str
    course_name: str
    batch_name: str
    instructor_name: str
    present_count: int
    total_students: int
    started_at: datetime


class RealTimeStats(BaseModel):
    timestamp: datetime
    active_sessions: int
    students_checked_in_today: int
    current_hour_attendance_rate: float
    live_sessions: List[LiveSession]


# Alert Schemas
class AlertResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    alert_type: str
    severity: str
    title: str
    message: str
    entity_type: Optional[str] = None
    entity_id: Optional[str] = None
    is_acknowledged: bool
    acknowledged_by: Optional[str] = None
    acknowledged_at: Optional[datetime] = None
    created_at: datetime


class AlertListResponse(BaseModel):
    data: List[AlertResponse]
    meta: PaginationMeta


# Notification Schemas
class NotificationBase(BaseModel):
    title: str = Field(max_length=200)
    message: str
    notification_type: Literal["attendance_reminder", "leave_status", "schedule_change", "announcement", "alert"]
    channel: Literal["email", "sms", "push", "in_app"]
    recipient_type: Optional[Literal["student", "instructor", "coordinator", "all"]] = None
    recipient_id: Optional[str] = None


class NotificationCreate(NotificationBase):
    pass


class NotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    message: str
    notification_type: str
    channel: str
    recipient_type: Optional[str] = None
    recipient_id: Optional[str] = None
    recipient_email: Optional[str] = None
    status: str
    sent_at: Optional[datetime] = None
    error_message: Optional[str] = None
    created_at: datetime


class NotificationListResponse(BaseModel):
    data: List[NotificationResponse]
    meta: PaginationMeta


class BulkNotificationCreate(BaseModel):
    title: str = Field(max_length=200)
    message: str
    notification_type: Literal["attendance_reminder", "leave_status", "schedule_change", "announcement", "alert"]
    channel: Literal["email", "sms", "push", "in_app"]
    recipient_type: Literal["student", "instructor", "coordinator"]
    recipient_ids: List[str]
    batch_id: Optional[str] = None


class BulkNotificationResult(BaseModel):
    queued_count: int
    notification_ids: List[str]


# Enrollment Schemas
class EnrollmentBase(BaseModel):
    student_id: str
    batch_id: str
    course_id: Optional[str] = None
    enrollment_date: date
    status: Literal["pending", "active", "completed", "dropped", "transferred"] = "active"
    notes: Optional[str] = None


class EnrollmentCreate(EnrollmentBase):
    pass


class EnrollmentUpdate(BaseModel):
    status: Optional[Literal["pending", "active", "completed", "dropped", "transferred"]] = None
    completion_date: Optional[date] = None
    grade: Optional[str] = Field(default=None, max_length=10)
    notes: Optional[str] = None


class EnrollmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    student_name: Optional[str] = None
    student_code: Optional[str] = None
    batch_id: str
    batch_name: Optional[str] = None
    course_id: Optional[str] = None
    course_name: Optional[str] = None
    enrollment_date: date
    status: str
    completion_date: Optional[date] = None
    grade: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class EnrollmentListResponse(BaseModel):
    data: List[EnrollmentResponse]
    meta: PaginationMeta


class BulkEnrollmentCreate(BaseModel):
    batch_id: str
    student_ids: List[str]
    course_id: Optional[str] = None
    enrollment_date: date


class BulkEnrollmentError(BaseModel):
    student_id: str
    error: str


class BulkEnrollmentResult(BaseModel):
    success_count: int
    error_count: int
    enrollments: List[EnrollmentResponse]
    errors: List[BulkEnrollmentError]


# User Schemas
class UserBase(BaseModel):
    username: str = Field(max_length=50)
    email: str = Field(max_length=255)
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    role: Literal["admin", "director", "coordinator", "instructor", "student"]
    avatar_url: Optional[str] = Field(default=None, max_length=500)
    status: Literal["active", "inactive", "locked"] = "active"


class UserCreate(UserBase):
    password: str = Field(min_length=8, max_length=100)


class UserUpdate(BaseModel):
    email: Optional[str] = Field(default=None, max_length=255)
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    role: Optional[Literal["admin", "director", "coordinator", "instructor", "student"]] = None
    avatar_url: Optional[str] = Field(default=None, max_length=500)
    status: Optional[Literal["active", "inactive", "locked"]] = None


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    username: str
    email: str
    first_name: str
    last_name: str
    role: str
    status: str
    avatar_url: Optional[str] = None
    last_login: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class UserListResponse(BaseModel):
    data: List[UserResponse]
    meta: PaginationMeta


# System Settings Schemas
class SystemSettings(BaseModel):
    institution_name: str = Field(max_length=200)
    institution_logo_url: Optional[str] = Field(default=None, max_length=500)
    timezone: str = Field(max_length=50)
    date_format: str = Field(max_length=20)
    time_format: Literal["12h", "24h"]
    attendance_late_threshold_minutes: int
    qr_code_validity_minutes: int
    low_attendance_alert_threshold: float
    absent_streak_alert_days: int
    email_notifications_enabled: bool
    sms_notifications_enabled: bool
    push_notifications_enabled: bool
    biometric_enabled: bool
    qr_code_enabled: bool
    geolocation_required: bool
    updated_at: datetime


class SystemSettingsUpdate(BaseModel):
    institution_name: Optional[str] = Field(default=None, max_length=200)
    institution_logo_url: Optional[str] = Field(default=None, max_length=500)
    timezone: Optional[str] = Field(default=None, max_length=50)
    date_format: Optional[str] = Field(default=None, max_length=20)
    time_format: Optional[Literal["12h", "24h"]] = None
    attendance_late_threshold_minutes: Optional[int] = None
    qr_code_validity_minutes: Optional[int] = None
    low_attendance_alert_threshold: Optional[float] = None
    absent_streak_alert_days: Optional[int] = None
    email_notifications_enabled: Optional[bool] = None
    sms_notifications_enabled: Optional[bool] = None
    push_notifications_enabled: Optional[bool] = None
    biometric_enabled: Optional[bool] = None
    qr_code_enabled: Optional[bool] = None
    geolocation_required: Optional[bool] = None


# Audit Log Schemas
class AuditLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: Optional[str] = None
    user_name: Optional[str] = None
    action: str
    entity_type: str
    entity_id: Optional[str] = None
    old_values: Optional[dict] = None
    new_values: Optional[dict] = None
    ip_address: Optional[str] = None
    user_agent: Optional[str] = None
    timestamp: datetime


class AuditLogListResponse(BaseModel):
    data: List[AuditLogResponse]
    meta: PaginationMeta