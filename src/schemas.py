"""Pydantic schemas for request/response validation."""
from datetime import date, datetime
from typing import Any, List, Literal, Optional
from pydantic import BaseModel, ConfigDict, Field, EmailStr


# ============================================================================
# ERROR SCHEMAS
# ============================================================================
class ErrorResponse(BaseModel):
    """Standard error response."""
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# ============================================================================
# STUDENT SCHEMAS
# ============================================================================
class StudentBase(BaseModel):
    """Shared student fields."""
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    middle_name: Optional[str] = Field(None, max_length=100)
    email: EmailStr = Field(..., max_length=255)
    phone: Optional[str] = Field(None, max_length=20)
    date_of_birth: date
    address: Optional[str] = Field(None, max_length=500)
    city: Optional[str] = Field(None, max_length=100)
    state: Optional[str] = Field(None, max_length=50)
    zip_code: Optional[str] = Field(None, max_length=10)
    program: str = Field(..., max_length=100)
    emergency_contact_name: Optional[str] = Field(None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(None, max_length=20)
    emergency_contact_relationship: Optional[str] = Field(None, max_length=50)
    custom_fields: Optional[dict[str, Any]] = None


class StudentCreate(StudentBase):
    """Student creation request."""
    student_id: Optional[str] = Field(None, max_length=20)
    enrollment_date: date = Field(default_factory=date.today)
    status: Literal["active", "inactive", "graduated", "withdrawn", "suspended"] = "active"


class StudentUpdate(BaseModel):
    """Student update request (all fields optional)."""
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    middle_name: Optional[str] = Field(None, max_length=100)
    email: Optional[EmailStr] = Field(None, max_length=255)
    phone: Optional[str] = Field(None, max_length=20)
    address: Optional[str] = Field(None, max_length=500)
    city: Optional[str] = Field(None, max_length=100)
    state: Optional[str] = Field(None, max_length=50)
    zip_code: Optional[str] = Field(None, max_length=10)
    program: Optional[str] = Field(None, max_length=100)
    status: Optional[Literal["active", "inactive", "graduated", "withdrawn", "suspended"]] = None
    emergency_contact_name: Optional[str] = Field(None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(None, max_length=20)
    emergency_contact_relationship: Optional[str] = Field(None, max_length=50)
    custom_fields: Optional[dict[str, Any]] = None


class StudentResponse(StudentBase):
    """Student response with read-only fields."""
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    student_id: str
    enrollment_date: date
    status: Literal["active", "inactive", "graduated", "withdrawn", "suspended"]
    created_at: datetime
    updated_at: datetime


class StudentListResponse(BaseModel):
    """Paginated student list response."""
    total: int
    page: int
    page_size: int
    items: List[StudentResponse]


# ============================================================================
# CLASS SCHEMAS
# ============================================================================
class ClassBase(BaseModel):
    """Shared class fields."""
    class_name: str = Field(..., max_length=200)
    schedule: Optional[str] = Field(None, max_length=500)
    room: Optional[str] = Field(None, max_length=50)


class ClassCreate(ClassBase):
    """Class creation request."""
    class_code: str = Field(..., max_length=20)
    term: str = Field(..., max_length=50)
    instructor_id: str
    max_capacity: int = Field(..., ge=1)
    start_date: date
    end_date: date


class ClassUpdate(ClassBase):
    """Class update request (all fields optional)."""
    class_name: Optional[str] = Field(None, max_length=200)
    instructor_id: Optional[str] = None
    schedule: Optional[str] = Field(None, max_length=500)
    room: Optional[str] = Field(None, max_length=50)
    max_capacity: Optional[int] = Field(None, ge=1)
    start_date: Optional[date] = None
    end_date: Optional[date] = None


class ClassResponse(ClassBase):
    """Class response with read-only fields."""
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    class_code: str
    term: str
    instructor_id: str
    instructor_name: str
    max_capacity: int
    enrolled_count: int
    start_date: date
    end_date: date
    created_at: datetime
    updated_at: datetime


class ClassListResponse(BaseModel):
    """Paginated class list response."""
    total: int
    page: int
    page_size: int
    items: List[ClassResponse]


# ============================================================================
# ROSTER SCHEMAS
# ============================================================================
class RosterStudentResponse(BaseModel):
    """Student roster entry."""
    student_id: str
    student_name: str
    enrollment_id: str
    enrollment_date: date
    attendance_percentage: float


class ClassRosterResponse(BaseModel):
    """Class roster response."""
    class_id: str
    students: List[RosterStudentResponse]


# ============================================================================
# ENROLLMENT SCHEMAS
# ============================================================================
class EnrollmentCreate(BaseModel):
    """Enrollment creation request."""
    student_id: str
    class_id: str
    enrollment_date: date = Field(default_factory=date.today)


class EnrollmentResponse(BaseModel):
    """Enrollment response."""
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    student_id: str
    class_id: str
    enrollment_date: date
    created_at: datetime


# ============================================================================
# ATTENDANCE SCHEMAS
# ============================================================================
class AttendanceCreate(BaseModel):
    """Attendance record creation."""
    student_id: str
    class_id: str
    date: date
    status: Literal["present", "absent", "late", "excused", "sick"]
    notes: Optional[str] = Field(None, max_length=1000)


class AttendanceUpdate(BaseModel):
    """Attendance record update."""
    status: Optional[Literal["present", "absent", "late", "excused", "sick"]] = None
    notes: Optional[str] = Field(None, max_length=1000)


class AttendanceResponse(BaseModel):
    """Attendance response."""
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    student_id: str
    student_name: str
    class_id: str
    class_name: str
    date: date
    status: Literal["present", "absent", "late", "excused", "sick"]
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    modified_by: Optional[str] = None


class AttendanceListResponse(BaseModel):
    """Paginated attendance list response."""
    total: int
    page: int
    page_size: int
    items: List[AttendanceResponse]


class AttendanceBulkRecord(BaseModel):
    """Single bulk attendance record."""
    student_id: str
    status: Literal["present", "absent", "late", "excused", "sick"]
    notes: Optional[str] = Field(None, max_length=1000)


class AttendanceBulkCreateRequest(BaseModel):
    """Bulk attendance creation request."""
    class_id: str
    date: date
    records: List[AttendanceBulkRecord]


class AttendanceBulkCreateResponse(BaseModel):
    """Bulk attendance creation response."""
    recorded_count: int
    records: List[AttendanceResponse]


# ============================================================================
# ANALYTICS SCHEMAS
# ============================================================================
class AttendanceByStatus(BaseModel):
    """Attendance breakdown by status."""
    present: int = 0
    absent: int = 0
    late: int = 0
    excused: int = 0
    sick: int = 0


class AttendanceTrendPoint(BaseModel):
    """Single point in attendance trend."""
    date: date
    rate: float


class DashboardAnalyticsResponse(BaseModel):
    """Dashboard analytics response."""
    total_students: int
    active_students: int
    total_classes: int
    overall_attendance_rate: float
    at_risk_count: int
    attendance_by_status: AttendanceByStatus
    recent_attendance_trend: List[AttendanceTrendPoint]


class AttendanceSummaryItem(BaseModel):
    """Single attendance summary item."""
    id: str
    name: str
    total_sessions: int
    present_count: int
    absent_count: int
    late_count: int
    excused_count: int
    sick_count: int
    attendance_percentage: float


class AttendanceSummaryResponse(BaseModel):
    """Attendance summary response."""
    summary: List[AttendanceSummaryItem]


class AtRiskClassDetail(BaseModel):
    """At-risk student class detail."""
    class_id: str
    class_name: str
    attendance_percentage: float


class AtRiskStudentItem(BaseModel):
    """At-risk student item."""
    student_id: str
    student_name: str
    program: str
    attendance_percentage: float
    risk_score: float
    classes: List[AtRiskClassDetail]


class AtRiskStudentsResponse(BaseModel):
    """At-risk students response."""
    total: int
    page: int
    page_size: int
    items: List[AtRiskStudentItem]


# ============================================================================
# REPORT SCHEMAS
# ============================================================================
class ReportFilters(BaseModel):
    """Report filter parameters."""
    class_id: Optional[str] = None
    program: Optional[str] = None
    date_from: Optional[date] = None
    date_to: Optional[date] = None


class ReportGenerateRequest(BaseModel):
    """Report generation request."""
    report_type: Literal["student_roster", "attendance_summary", "at_risk_students", "class_performance"]
    format: Literal["csv", "xlsx", "pdf"]
    filters: Optional[ReportFilters] = None


class ReportGenerateResponse(BaseModel):
    """Report generation response."""
    report_id: str
    status: Literal["pending", "processing", "completed", "failed"]
    estimated_completion_time: Optional[datetime] = None


class ReportResponse(BaseModel):
    """Report status response."""
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    report_type: Literal["student_roster", "attendance_summary", "at_risk_students", "class_performance"]
    format: Literal["csv", "xlsx", "pdf"]
    status: Literal["pending", "processing", "completed", "failed"]
    download_url: Optional[str] = None
    file_size: Optional[int] = None
    error_message: Optional[str] = None
    created_at: datetime
    completed_at: Optional[datetime] = None


# ============================================================================
# SYNC SCHEMAS
# ============================================================================
class SyncStudentsRequest(BaseModel):
    """Sync students request."""
    sync_type: Literal["full", "incremental"] = "incremental"
    modified_since: Optional[datetime] = None


class SyncAttendanceRequest(BaseModel):
    """Sync attendance request."""
    date_from: date
    date_to: date
    class_id: Optional[str] = None


class SyncJobResponse(BaseModel):
    """Sync job response."""
    model_config = ConfigDict(from_attributes=True)
    
    job_id: str
    sync_type: Literal["students", "attendance", "classes"]
    direction: Literal["inbound", "outbound"]
    status: Literal["pending", "running", "completed", "failed"]
    total_records: Optional[int] = None
    processed_records: Optional[int] = None
    failed_records: Optional[int] = None
    error_message: Optional[str] = None
    created_at: datetime
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None


# ============================================================================
# ALERT SCHEMAS
# ============================================================================
class AlertResponse(BaseModel):
    """Alert response."""
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    type: Literal["low_attendance", "at_risk", "sync_failure"]
    status: Literal["active", "acknowledged", "resolved"]
    student_id: Optional[str] = None
    student_name: Optional[str] = None
    class_id: Optional[str] = None
    message: str
    details: Optional[dict[str, Any]] = None
    created_at: datetime
    acknowledged_at: Optional[datetime] = None
    acknowledged_by: Optional[str] = None


class AlertListResponse(BaseModel):
    """Paginated alert list response."""
    total: int
    page: int
    page_size: int
    items: List[AlertResponse]


# ============================================================================
# BULK IMPORT SCHEMAS
# ============================================================================
class BulkImportError(BaseModel):
    """Bulk import error detail."""
    row: int
    message: str


class BulkImportResponse(BaseModel):
    """Bulk import response."""
    total_processed: int
    successful: int
    failed: int
    errors: List[BulkImportError] = []