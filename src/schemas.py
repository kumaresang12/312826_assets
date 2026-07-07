from pydantic import BaseModel, Field, ConfigDict, field_validator
from typing import Optional, List, Literal, Any
from datetime import datetime, date, time

# Auth schemas
class LoginRequest(BaseModel):
    access_code: str = Field(min_length=6, max_length=8)

class LoginResponse(BaseModel):
    token: str
    student_id: str
    expires_at: datetime

# Student schemas
class StudentBase(BaseModel):
    student_number: str = Field(max_length=20)
    first_name: str = Field(max_length=50)
    last_name: str = Field(max_length=50)
    access_code: str = Field(max_length=8)
    grade_level: Optional[str] = Field(default=None, max_length=10)

class StudentCreate(StudentBase):
    pass

class StudentUpdate(BaseModel):
    student_number: Optional[str] = Field(default=None, max_length=20)
    first_name: Optional[str] = Field(default=None, max_length=50)
    last_name: Optional[str] = Field(default=None, max_length=50)
    access_code: Optional[str] = Field(default=None, max_length=8)
    grade_level: Optional[str] = Field(default=None, max_length=10)

class StudentResponse(StudentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

# AttendanceRecord schemas
class AttendanceRecordBase(BaseModel):
    student_id: str
    date: date
    status: Literal['present', 'absent', 'late', 'excused', 'early_departure']
    arrival_time: Optional[time] = None
    departure_time: Optional[time] = None
    notes: Optional[str] = Field(default=None, max_length=500)
    minutes_late: Optional[int] = Field(default=None, ge=0)

class AttendanceRecordCreate(AttendanceRecordBase):
    pass

class AttendanceRecordUpdate(BaseModel):
    student_id: Optional[str] = None
    date: Optional[date] = None
    status: Optional[Literal['present', 'absent', 'late', 'excused', 'early_departure']] = None
    arrival_time: Optional[time] = None
    departure_time: Optional[time] = None
    notes: Optional[str] = Field(default=None, max_length=500)
    minutes_late: Optional[int] = Field(default=None, ge=0)

class AttendanceRecordResponse(AttendanceRecordBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

# AttendanceSummary schema
class AttendanceSummary(BaseModel):
    total_days: int = Field(ge=0)
    present_days: int = Field(ge=0)
    absent_days: int = Field(ge=0)
    late_days: int = Field(ge=0)
    excused_days: int = Field(ge=0)
    early_departure_days: int = Field(ge=0)
    attendance_rate: float = Field(ge=0, le=100)
    punctuality_rate: float = Field(ge=0, le=100)
    avg_minutes_late: Optional[float] = Field(default=None, ge=0)

# Attendance list response
class AttendanceListResponse(BaseModel):
    data: List[AttendanceRecordResponse]
    total: int
    page: int
    page_size: int

# Trends schemas
class WeeklyData(BaseModel):
    week_start: date
    attendance_rate: float = Field(ge=0, le=100)
    late_count: int = Field(ge=0)

class TrendsComparison(BaseModel):
    current_week_vs_previous: float
    current_month_vs_previous: float

class AttendanceTrends(BaseModel):
    weekly_data: List[WeeklyData]
    punctuality_index: float = Field(ge=0, le=100)
    comparison: TrendsComparison

# Report schemas
class ReportRequest(BaseModel):
    report_type: Literal['monthly_summary', 'detailed_attendance', 'punctuality', 'absence']
    format: Literal['pdf', 'csv']
    start_date: Optional[date] = None
    end_date: Optional[date] = None

class ReportResponse(BaseModel):
    id: str
    download_url: str
    expires_at: datetime

# Notification preferences schemas
class NotificationPreferencesBase(BaseModel):
    email: str = Field(regex=r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$')
    phone: Optional[str] = Field(default=None, max_length=20)
    absence_alerts: bool
    late_alerts: bool
    trend_warnings: bool
    email_enabled: bool
    sms_enabled: bool

class NotificationPreferencesRequest(NotificationPreferencesBase):
    pass

class NotificationPreferences(NotificationPreferencesBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

# Import schemas
class ImportRequest(BaseModel):
    import_strategy: Literal['replace', 'append']

class ImportResponse(BaseModel):
    job_id: str
    status: Literal['queued', 'processing']

class ImportJob(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    filename: Optional[str] = Field(default=None, max_length=255)
    status: Literal['queued', 'processing', 'completed', 'failed']
    import_strategy: Literal['replace', 'append']
    total_records: int = Field(ge=0)
    processed_records: int = Field(ge=0)
    error_count: int = Field(ge=0)
    error_details: Optional[List[str]] = None
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

# Error response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# Health check
class HealthResponse(BaseModel):
    status: str