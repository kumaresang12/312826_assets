from pydantic import BaseModel, Field, ConfigDict, field_validator
from typing import Optional, List, Literal, Any
from datetime import datetime, date
from enum import Enum

# ============================================================
# STUDENT SCHEMAS
# ============================================================

class StudentStatus(str, Enum):
    active = "active"
    inactive = "inactive"
    graduated = "graduated"
    withdrawn = "withdrawn"

class StudentBase(BaseModel):
    student_id: str = Field(max_length=20)
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    email: str = Field(max_length=255)
    phone: Optional[str] = Field(None, max_length=20)
    date_of_birth: date
    status: StudentStatus
    program: Optional[str] = Field(None, max_length=100)
    address: Optional[str] = Field(None, max_length=500)
    emergency_contact_name: Optional[str] = Field(None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(None, max_length=20)
    emergency_contact_relationship: Optional[str] = Field(None, max_length=50)

class StudentCreate(StudentBase):
    pass

class StudentUpdate(BaseModel):
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    email: Optional[str] = Field(None, max_length=255)
    phone: Optional[str] = Field(None, max_length=20)
    status: Optional[StudentStatus] = None
    program: Optional[str] = Field(None, max_length=100)
    address: Optional[str] = Field(None, max_length=500)
    emergency_contact_name: Optional[str] = Field(None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(None, max_length=20)
    emergency_contact_relationship: Optional[str] = Field(None, max_length=50)

class StudentResponse(StudentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    attendance_rate: float = 0.0
    created_at: datetime
    updated_at: datetime

# ============================================================
# ATTENDANCE SCHEMAS
# ============================================================

class AttendanceStatus(str, Enum):
    present = "present"
    absent = "absent"
    late = "late"
    excused = "excused"
    sick = "sick"

class AttendanceBase(BaseModel):
    student_id: str
    course_id: str
    date: date
    status: AttendanceStatus
    notes: Optional[str] = Field(None, max_length=1000)

class AttendanceCreate(AttendanceBase):
    pass

class AttendanceUpdate(BaseModel):
    status: AttendanceStatus
    notes: Optional[str] = Field(None, max_length=1000)

class AttendanceResponse(AttendanceBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_name: Optional[str] = None
    course_name: Optional[str] = None
    modified_by: Optional[str] = None
    created_at: datetime
    updated_at: datetime

# ============================================================
# COURSE SCHEMAS
# ============================================================

class CourseBase(BaseModel):
    course_code: str = Field(max_length=20)
    name: str = Field(max_length=200)
    department: str = Field(max_length=100)
    description: Optional[str] = Field(None, max_length=2000)

class CourseCreate(CourseBase):
    pass

class CourseUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=200)
    department: Optional[str] = Field(None, max_length=100)
    description: Optional[str] = Field(None, max_length=2000)

class CourseResponse(CourseBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    enrolled_count: int = 0
    average_attendance: float = 0.0
    created_at: datetime
    updated_at: datetime

# ============================================================
# ANALYTICS SCHEMAS
# ============================================================

class DashboardAlert(BaseModel):
    student_id: str
    student_name: str
    attendance_rate: float
    created_at: datetime

class DashboardMetrics(BaseModel):
    total_students: int
    active_students: int
    overall_attendance_rate: float
    at_risk_count: int
    total_courses: int
    attendance_today: int
    recent_alerts: List[DashboardAlert] = []

class AtRiskStudent(BaseModel):
    id: str
    student_id: str
    first_name: str
    last_name: str
    email: str
    program: Optional[str] = None
    attendance_rate: float
    risk_score: int
    last_attended: Optional[date] = None

# ============================================================
# REPORT SCHEMAS
# ============================================================

class ReportType(str, Enum):
    attendance_summary = "attendance_summary"
    student_roster = "student_roster"
    at_risk_analysis = "at_risk_analysis"
    course_performance = "course_performance"

class ReportFormat(str, Enum):
    csv = "csv"
    xlsx = "xlsx"
    pdf = "pdf"

class ReportStatus(str, Enum):
    pending = "pending"
    processing = "processing"
    completed = "completed"
    failed = "failed"

class ReportRequest(BaseModel):
    report_type: ReportType
    format: ReportFormat
    date_from: Optional[date] = None
    date_to: Optional[date] = None
    student_ids: Optional[List[str]] = None
    course_ids: Optional[List[str]] = None

class ReportResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    report_type: ReportType
    format: ReportFormat
    status: ReportStatus
    file_url: Optional[str] = None
    error_message: Optional[str] = None
    created_at: datetime
    completed_at: Optional[datetime] = None

# ============================================================
# PAGINATION & BULK OPERATION SCHEMAS
# ============================================================

class Pagination(BaseModel):
    page: int
    page_size: int
    total: int
    pages: int

class StudentListResponse(BaseModel):
    items: List[StudentResponse]
    total: int
    page: int
    page_size: int
    pages: int

class AttendanceListResponse(BaseModel):
    items: List[AttendanceResponse]
    total: int
    page: int
    page_size: int
    pages: int

class CourseListResponse(BaseModel):
    items: List[CourseResponse]
    total: int
    page: int
    page_size: int
    pages: int

class AtRiskListResponse(BaseModel):
    items: List[AtRiskStudent]
    total: int
    page: int
    page_size: int
    pages: int

class BulkAttendanceRequest(BaseModel):
    records: List[AttendanceCreate]

class BulkError(BaseModel):
    index: Optional[int] = None
    row: Optional[int] = None
    message: str

class BulkAttendanceResponse(BaseModel):
    created: int
    failed: int
    errors: List[BulkError]

class ImportResponse(BaseModel):
    imported: int
    failed: int
    errors: List[BulkError]

class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None