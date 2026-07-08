from pydantic import BaseModel, Field, ConfigDict, field_validator
from typing import Optional, List, Literal, Any
from datetime import datetime, date
import re

# Health Check
class HealthResponse(BaseModel):
    status: str

# Error Response  
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# Student Schemas
class StudentBase(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    student_id: str = Field(min_length=6, max_length=12)
    email: str = Field(max_length=255)
    grade_level: Optional[str] = Field(default=None, max_length=20)
    status: Literal['active', 'inactive'] = 'active'

    @field_validator('email')
    @classmethod
    def validate_email(cls, v):
        if '@' not in v or '.' not in v:
            raise ValueError('Invalid email format')
        return v

    @field_validator('student_id')
    @classmethod
    def validate_student_id(cls, v):
        if not re.match(r'^[0-9]{6,12}$', v):
            raise ValueError('Student ID must be 6-12 digits')
        return v

class StudentRequest(StudentBase):
    pass

class StudentUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    student_id: Optional[str] = Field(default=None, min_length=6, max_length=12)
    email: Optional[str] = Field(default=None, max_length=255)
    grade_level: Optional[str] = Field(default=None, max_length=20)
    status: Optional[Literal['active', 'inactive']] = None

    @field_validator('email')
    @classmethod
    def validate_email(cls, v):
        if v is not None and ('@' not in v or '.' not in v):
            raise ValueError('Invalid email format')
        return v

    @field_validator('student_id')
    @classmethod
    def validate_student_id(cls, v):
        if v is not None and not re.match(r'^[0-9]{6,12}$', v):
            raise ValueError('Student ID must be 6-12 digits')
        return v

class StudentResponse(StudentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

# Teacher Schema (for relationships)
class TeacherBase(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    email: str = Field(max_length=255)
    employee_id: str = Field(max_length=20)

class TeacherResponse(TeacherBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

# Class Schemas
class ClassSchedule(BaseModel):
    days: List[Literal['monday', 'tuesday', 'wednesday', 'thursday', 'friday']]
    start_time: str = Field(pattern=r'^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$')
    end_time: str = Field(pattern=r'^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$')

class ClassBase(BaseModel):
    name: str = Field(max_length=200)
    description: Optional[str] = Field(default=None, max_length=500)
    teacher_id: str
    schedule: ClassSchedule
    room: Optional[str] = Field(default=None, max_length=50)

class ClassRequest(ClassBase):
    pass

class ClassUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=500)
    teacher_id: Optional[str] = None
    schedule: Optional[ClassSchedule] = None
    room: Optional[str] = Field(default=None, max_length=50)

class ClassResponse(ClassBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    teacher_name: Optional[str] = None
    enrollment_count: int = 0
    created_at: datetime
    updated_at: datetime

# Attendance Schemas
class AttendanceBase(BaseModel):
    student_id: str
    class_id: str
    date: date
    status: Literal['present', 'late', 'absent', 'excused']
    check_in_time: Optional[datetime] = None
    notes: Optional[str] = Field(default=None, max_length=500)

class AttendanceRequest(AttendanceBase):
    pass

class AttendanceUpdate(BaseModel):
    student_id: Optional[str] = None
    class_id: Optional[str] = None
    date: Optional[date] = None
    status: Optional[Literal['present', 'late', 'absent', 'excused']] = None
    check_in_time: Optional[datetime] = None
    notes: Optional[str] = Field(default=None, max_length=500)

class AttendanceResponse(AttendanceBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_name: Optional[str] = None
    class_name: Optional[str] = None
    check_in_method: Optional[Literal['student_id', 'qr_code', 'manual']] = None
    created_at: datetime
    updated_at: datetime

# Check-in Schema
class CheckInRequest(BaseModel):
    method: Literal['student_id', 'qr_code']
    student_id: Optional[str] = Field(default=None, min_length=6, max_length=12)
    qr_code: Optional[str] = None
    class_id: Optional[str] = None

class CheckInResponse(BaseModel):
    success: bool
    student: StudentResponse
    attendance: AttendanceResponse
    message: str

# Roster Schema
class RosterStudentStatus(BaseModel):
    student: StudentResponse
    attendance_status: Literal['present', 'late', 'absent', 'excused']
    check_in_time: Optional[datetime] = None

class ClassRosterResponse(BaseModel):
    class_info: ClassResponse = Field(alias="class")
    students: List[RosterStudentStatus]

    model_config = ConfigDict(populate_by_name=True)

# Report Schemas
class AttendanceReportSummary(BaseModel):
    total_students: int
    total_days: int
    present_count: int
    late_count: int
    absent_count: int
    excused_count: int
    attendance_rate: float

class StudentAttendanceSummary(BaseModel):
    student: StudentResponse
    attendance_percentage: float
    present_days: int
    late_days: int
    absent_days: int
    excused_days: int

class AttendanceReportResponse(BaseModel):
    report_date: datetime
    date_range: dict[str, date]
    summary: AttendanceReportSummary
    students: List[StudentAttendanceSummary]

# List Response Schemas
class StudentListResponse(BaseModel):
    students: List[StudentResponse]
    total: int
    page: int
    page_size: int

class ClassListResponse(BaseModel):
    classes: List[ClassResponse]
    total: int
    page: int
    page_size: int

class AttendanceListResponse(BaseModel):
    attendance: List[AttendanceResponse]
    total: int
    page: int
    page_size: int