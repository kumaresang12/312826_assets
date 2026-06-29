from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime, date

# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# Teacher schemas
class TeacherBase(BaseModel):
    username: str = Field(max_length=100)
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    email: str = Field(max_length=255)
    role: Literal['teacher', 'administrator', 'school_administrator', 'office_staff']

class LoginRequest(BaseModel):
    username: str = Field(max_length=100)
    password: str = Field(max_length=255)

class TeacherResponse(TeacherBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

class LoginResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    teacher: TeacherResponse
    token: str

# Dashboard schemas
class AttendanceSummary(BaseModel):
    marked: int = Field(ge=0)
    pending: int = Field(ge=0)

class DashboardResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    classes_today: int = Field(ge=0)
    attendance_summary: AttendanceSummary
    recent_classes: List['ClassResponse']

# Class schemas
class ClassBase(BaseModel):
    name: str = Field(max_length=200)
    grade: str = Field(max_length=10)
    section: str = Field(max_length=10)
    subject: str = Field(max_length=100)

class ClassResponse(ClassBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_count: int = Field(ge=0)
    attendance_marked_today: Optional[bool] = None
    created_at: datetime
    updated_at: datetime

class ClassListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ClassResponse]
    total: int = Field(ge=0)
    page: int = Field(ge=1)
    page_size: int = Field(ge=1)
    has_more: bool

# Student schemas
class StudentBase(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    grade: str = Field(max_length=10)
    section: str = Field(max_length=10)

class StudentCreate(StudentBase):
    student_number: str = Field(max_length=50)
    status: Literal['active', 'inactive', 'on_leave', 'transferred'] = 'active'
    enrollment_date: date

class StudentUpdate(BaseModel):
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    grade: Optional[str] = Field(None, max_length=10)
    section: Optional[str] = Field(None, max_length=10)
    status: Optional[Literal['active', 'inactive', 'on_leave', 'transferred']] = None

class StudentResponse(StudentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_number: str = Field(max_length=50)
    status: Literal['active', 'inactive', 'on_leave', 'transferred']
    enrollment_date: date
    created_at: datetime
    updated_at: datetime

class RosterResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[StudentResponse]
    total: int = Field(ge=0)
    page: int = Field(ge=1)
    page_size: int = Field(ge=1)
    has_more: bool

# Attendance schemas
class AttendanceDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    status: Literal['present', 'absent', 'tardy', 'excused', 'not_marked']
    notes: Optional[str] = Field(None, max_length=500)
    student: Optional[StudentResponse] = None
    created_at: datetime
    updated_at: datetime

class AttendanceRecordBase(BaseModel):
    class_id: str
    date: date

class AttendanceRecordCreate(AttendanceRecordBase):
    pass

class AttendanceRecordResponse(AttendanceRecordBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    submitted: bool
    submitted_at: Optional[datetime] = None
    attendance_details: List[AttendanceDetailResponse]
    created_at: datetime
    updated_at: datetime

class AttendanceRecordListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AttendanceRecordResponse]
    total: int = Field(ge=0)
    page: int = Field(ge=1)
    page_size: int = Field(ge=1)
    has_more: bool

class AttendanceMark(BaseModel):
    student_id: str
    status: Literal['present', 'absent', 'tardy', 'excused', 'not_marked']
    notes: Optional[str] = Field(None, max_length=500)

class AttendanceMarkRequest(BaseModel):
    record_id: str
    attendance_marks: List[AttendanceMark]

class AttendanceMarkResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    record_id: str
    marked_count: int = Field(ge=0)
    total_students: int = Field(ge=0)
    message: Optional[str] = None

class BulkAttendanceRequest(BaseModel):
    record_id: str
    action: Literal['mark_all_present', 'mark_all_absent', 'clear_all', 'undo_last']
    student_ids: Optional[List[str]] = None

class BulkAttendanceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    affected_count: int = Field(ge=0)
    message: str

# Report schemas
class ClassSummary(BaseModel):
    class_id: str
    class_name: str
    submitted: bool

class DailySummaryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    date: date
    total_students: int = Field(ge=0)
    present: int = Field(ge=0)
    absent: int = Field(ge=0)
    tardy: int = Field(ge=0)
    excused: int = Field(ge=0)
    not_marked: int = Field(ge=0)
    classes: Optional[List[ClassSummary]] = None

class AttendanceRecord(BaseModel):
    date: date
    status: Literal['present', 'absent', 'tardy', 'excused', 'not_marked']
    notes: Optional[str] = None

class DateRange(BaseModel):
    from_date: date = Field(alias="from")
    to_date: date = Field(alias="to")

class StudentAttendanceReportResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    student: StudentResponse
    date_range: DateRange
    total_days: int = Field(ge=0)
    present_days: int = Field(ge=0)
    absent_days: int = Field(ge=0)
    tardy_days: int = Field(ge=0)
    excused_days: int = Field(ge=0)
    attendance_rate: float = Field(ge=0, le=100)
    records: List[AttendanceRecord]