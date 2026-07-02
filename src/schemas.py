from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime, date, time

# Error Response Schema
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# User Schemas
class UserBase(BaseModel):
    username: str
    email: str
    first_name: str
    last_name: str
    role: Literal['instructor', 'coordinator', 'admin', 'management', 'compliance']
    is_active: Optional[bool] = True

class UserCreate(UserBase):
    pass

class UserUpdate(BaseModel):
    username: Optional[str] = None
    email: Optional[str] = None
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    role: Optional[Literal['instructor', 'coordinator', 'admin', 'management', 'compliance']] = None
    is_active: Optional[bool] = None

class UserResponse(UserBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

# Student Schemas
class StudentBase(BaseModel):
    first_name: str
    last_name: str
    email: str
    phone: Optional[str] = None
    program: str
    status: Optional[Literal['active', 'inactive', 'graduated', 'dropped']] = 'active'
    enrollment_date: date
    graduation_date: Optional[date] = None

class StudentRequest(StudentBase):
    pass

class StudentUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    program: Optional[str] = None
    status: Optional[Literal['active', 'inactive', 'graduated', 'dropped']] = None
    enrollment_date: Optional[date] = None
    graduation_date: Optional[date] = None

class Student(StudentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_number: str
    attendance_rate: Optional[float] = None
    created_at: datetime
    updated_at: datetime

# Class Schemas
class ClassBase(BaseModel):
    name: str
    instructor_id: str
    program: str
    date: date
    start_time: time
    end_time: time
    location: str
    description: Optional[str] = None
    max_students: Optional[int] = None

class ClassRequest(ClassBase):
    pass

class ClassUpdate(BaseModel):
    name: Optional[str] = None
    instructor_id: Optional[str] = None
    program: Optional[str] = None
    date: Optional[date] = None
    start_time: Optional[time] = None
    end_time: Optional[time] = None
    location: Optional[str] = None
    description: Optional[str] = None
    max_students: Optional[int] = None

class Class(ClassBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    class_number: str
    instructor_name: Optional[str] = None
    enrolled_count: Optional[int] = 0
    attendance_taken: Optional[bool] = False
    created_at: datetime
    updated_at: datetime

# Attendance Record Schemas
class AttendanceRecordBase(BaseModel):
    student_id: str
    class_id: str
    status: Literal['present', 'absent', 'late', 'excused']
    notes: Optional[str] = None
    recorded_by: Optional[str] = None
    method: Optional[Literal['manual', 'qr_code', 'biometric']] = 'manual'

class AttendanceRecordRequest(AttendanceRecordBase):
    pass

class AttendanceRecordUpdate(BaseModel):
    status: Optional[Literal['present', 'absent', 'late', 'excused']] = None
    notes: Optional[str] = None
    recorded_by: Optional[str] = None
    method: Optional[Literal['manual', 'qr_code', 'biometric']] = None

class AttendanceRecord(AttendanceRecordBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_name: Optional[str] = None
    class_name: Optional[str] = None
    recorded_at: datetime
    created_at: datetime
    updated_at: datetime

# Alert Schemas
class AlertBase(BaseModel):
    title: str
    description: Optional[str] = None
    rule_type: Literal['chronic_absenteeism', 'certification_risk', 'module_completion_risk', 'safety_module_absence', 'cohort_threshold', 'trainer_performance', 'regulatory_threshold']
    priority: Literal['low', 'medium', 'high', 'critical']
    status: Optional[Literal['active', 'resolved', 'dismissed']] = 'active'
    student_id: str
    assigned_to: Optional[str] = None
    resolution_notes: Optional[str] = None
    metadata: Optional[dict[str, Any]] = None

class AlertRequest(AlertBase):
    pass

class AlertUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    rule_type: Optional[Literal['chronic_absenteeism', 'certification_risk', 'module_completion_risk', 'safety_module_absence', 'cohort_threshold', 'trainer_performance', 'regulatory_threshold']] = None
    priority: Optional[Literal['low', 'medium', 'high', 'critical']] = None
    status: Optional[Literal['active', 'resolved', 'dismissed']] = None
    student_id: Optional[str] = None
    assigned_to: Optional[str] = None
    resolution_notes: Optional[str] = None
    metadata: Optional[dict[str, Any]] = None

class Alert(AlertBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    alert_number: str
    student_name: Optional[str] = None
    assigned_to_name: Optional[str] = None
    triggered_at: datetime
    resolved_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

# Leave Request Schemas
class LeaveRequestBase(BaseModel):
    student_id: str
    start_date: date
    end_date: date
    reason: str

class LeaveRequestRequest(LeaveRequestBase):
    pass

class LeaveRequestUpdate(BaseModel):
    status: Literal['pending', 'approved', 'denied']
    reviewer_notes: Optional[str] = None

class LeaveRequest(LeaveRequestBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    request_number: str
    student_name: Optional[str] = None
    status: Literal['pending', 'approved', 'denied']
    reviewed_by: Optional[str] = None
    reviewed_by_name: Optional[str] = None
    reviewed_at: Optional[datetime] = None
    reviewer_notes: Optional[str] = None
    days_requested: int
    created_at: datetime
    updated_at: datetime

# Bulk Attendance Schema
class BulkAttendanceRecord(BaseModel):
    student_id: str
    status: Literal['present', 'absent', 'late', 'excused']
    notes: Optional[str] = None

class BulkAttendanceRequest(BaseModel):
    class_id: str
    records: List[BulkAttendanceRecord]

class BulkAttendanceResponse(BaseModel):
    created_count: int
    records: List[AttendanceRecord]

# Dashboard Stats Schema
class DashboardStats(BaseModel):
    total_students: int
    active_students: int
    attendance_rate: float
    active_alerts: int
    classes_today: int
    chronic_absenteeism_count: int
    certification_risk_count: int
    compliance_rate: float
    average_daily_attendance: float

# Attendance Report Schema
class AttendanceReportResponse(BaseModel):
    report_id: str
    download_url: str
    expires_at: datetime

# Paginated Response Schemas
class PaginatedStudents(BaseModel):
    results: List[Student]
    count: int
    next: Optional[str] = None
    previous: Optional[str] = None

class PaginatedClasses(BaseModel):
    results: List[Class]
    count: int
    next: Optional[str] = None
    previous: Optional[str] = None

class PaginatedAttendanceRecords(BaseModel):
    results: List[AttendanceRecord]
    count: int
    next: Optional[str] = None
    previous: Optional[str] = None

class PaginatedAlerts(BaseModel):
    results: List[Alert]
    count: int
    next: Optional[str] = None
    previous: Optional[str] = None

class PaginatedLeaveRequests(BaseModel):
    results: List[LeaveRequest]
    count: int
    next: Optional[str] = None
    previous: Optional[str] = None