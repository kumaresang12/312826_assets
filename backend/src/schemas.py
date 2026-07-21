"""Pydantic schemas for Student Attendance Tracking Application."""

from datetime import date, datetime
from enum import Enum
from typing import Optional
from pydantic import BaseModel, Field


class AttendanceStatus(str, Enum):
    """Attendance status types."""
    PRESENT = "P"
    ABSENT = "A"
    LATE = "L"
    EXCUSED = "E"


# ----- Teacher Schemas -----
class TeacherBase(BaseModel):
    """Base teacher fields."""
    email: str
    first_name: str
    last_name: str
    timezone: str = "UTC"


class TeacherCreate(TeacherBase):
    """Teacher creation schema."""
    password: str


class Teacher(TeacherBase):
    """Teacher response schema."""
    id: str
    created_at: datetime
    updated_at: datetime


class TeacherLogin(BaseModel):
    """Login request schema."""
    email: str
    password: str


class AuthResponse(BaseModel):
    """Authentication response schema."""
    success: bool
    token: str
    teacher: Teacher


# ----- Class Schemas -----
class ClassBase(BaseModel):
    """Base class fields."""
    name: str
    subject: Optional[str] = None
    schedule: Optional[str] = None


class ClassCreate(ClassBase):
    """Class creation schema."""
    pass


class ClassUpdate(BaseModel):
    """Class update schema."""
    name: Optional[str] = None
    subject: Optional[str] = None
    schedule: Optional[str] = None


class ClassResponse(ClassBase):
    """Class response schema."""
    id: str
    teacher_id: str
    is_archived: bool = False
    student_count: int = 0
    created_at: datetime
    updated_at: datetime


class ClassWithStats(ClassResponse):
    """Class response with attendance stats."""
    today_attendance_rate: Optional[float] = None
    today_marked: int = 0
    today_total: int = 0


# ----- Student Schemas -----
class StudentBase(BaseModel):
    """Base student fields."""
    first_name: str
    last_name: str
    student_id: Optional[str] = None


class StudentCreate(StudentBase):
    """Student creation schema."""
    pass


class StudentUpdate(BaseModel):
    """Student update schema."""
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    student_id: Optional[str] = None


class Student(StudentBase):
    """Student response schema."""
    id: str
    class_id: str
    is_active: bool = True
    created_at: datetime
    updated_at: datetime


class StudentWithAttendance(Student):
    """Student with today's attendance status."""
    attendance_status: Optional[AttendanceStatus] = None
    attendance_notes: Optional[str] = None


class StudentAttendanceHistory(Student):
    """Student with attendance statistics."""
    attendance_rate: float = 0.0
    total_days: int = 0
    present_days: int = 0
    absent_days: int = 0
    late_days: int = 0
    excused_days: int = 0


# ----- Attendance Schemas -----
class AttendanceRecordBase(BaseModel):
    """Base attendance record fields."""
    student_id: str
    status: AttendanceStatus
    notes: Optional[str] = Field(None, max_length=200)


class AttendanceMarkRequest(BaseModel):
    """Single attendance mark request."""
    student_id: str
    status: AttendanceStatus
    notes: Optional[str] = Field(None, max_length=200)


class AttendanceBulkRequest(BaseModel):
    """Bulk attendance marking request."""
    date: date
    records: list[AttendanceMarkRequest]


class AttendanceMarkAllRequest(BaseModel):
    """Mark all students with same status."""
    date: date
    status: AttendanceStatus


class AttendanceRecord(BaseModel):
    """Attendance record response."""
    id: str
    student_id: str
    class_id: str
    date: date
    status: AttendanceStatus
    notes: Optional[str] = None
    marked_by: str
    created_at: datetime
    updated_at: datetime


class AttendanceForDate(BaseModel):
    """Attendance data for a specific date."""
    class_id: str
    date: date
    students: list[StudentWithAttendance]
    summary: "AttendanceSummary"


class AttendanceSummary(BaseModel):
    """Summary statistics for attendance."""
    total: int = 0
    present: int = 0
    absent: int = 0
    late: int = 0
    excused: int = 0
    unmarked: int = 0
    attendance_rate: float = 0.0


class StudentAttendanceRecord(BaseModel):
    """Individual attendance record for student history."""
    date: date
    status: AttendanceStatus
    notes: Optional[str] = None


# ----- Report Schemas -----
class DailyTrend(BaseModel):
    """Daily attendance trend data point."""
    date: date
    attendance_rate: float
    present: int
    absent: int
    late: int
    excused: int
    total: int


class TrendReport(BaseModel):
    """Trend report response."""
    class_id: str
    period: str
    trends: list[DailyTrend]
    average_rate: float


class AtRiskStudent(BaseModel):
    """Student below attendance threshold."""
    id: str
    first_name: str
    last_name: str
    student_id: Optional[str]
    attendance_rate: float
    absent_days: int
    total_days: int


class AtRiskReport(BaseModel):
    """At-risk students report."""
    class_id: str
    threshold: float
    students: list[AtRiskStudent]


# ----- CSV Import Schemas -----
class CSVImportResult(BaseModel):
    """CSV import result."""
    success: bool
    imported: int = 0
    errors: list[str] = []
    warnings: list[str] = []


# ----- API Response Wrapper -----
class APIResponse(BaseModel):
    """Standard API response wrapper."""
    success: bool
    data: Optional[dict | list] = None
    error: Optional[dict] = None


# Update forward references
AttendanceForDate.model_rebuild()
