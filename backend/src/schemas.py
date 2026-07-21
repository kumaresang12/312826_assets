"""Pydantic schemas for the Attendance Tracking System."""

from datetime import date, time, datetime
from enum import Enum
from typing import Optional, List
from pydantic import BaseModel, Field, EmailStr


# Enums
class UserRole(str, Enum):
    ADMIN = "ADMIN"
    TEACHER = "TEACHER"
    STUDENT = "STUDENT"
    PARENT = "PARENT"


class StudentStatus(str, Enum):
    ACTIVE = "ACTIVE"
    INACTIVE = "INACTIVE"
    GRADUATED = "GRADUATED"
    TRANSFERRED = "TRANSFERRED"


class AttendanceStatus(str, Enum):
    PRESENT = "PRESENT"
    ABSENT = "ABSENT"
    LATE = "LATE"
    EXCUSED = "EXCUSED"


# User schemas
class UserBase(BaseModel):
    email: str
    first_name: str
    last_name: str
    role: UserRole


class UserCreate(UserBase):
    password: str


class User(UserBase):
    id: str
    is_active: bool = True
    last_login: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class UserResponse(BaseModel):
    id: str
    email: str
    first_name: str
    last_name: str
    role: UserRole
    is_active: bool


# Student schemas
class StudentBase(BaseModel):
    student_id: str
    first_name: str
    last_name: str
    email: Optional[str] = None
    date_of_birth: Optional[date] = None
    grade: Optional[str] = None
    enrollment_date: date
    status: StudentStatus = StudentStatus.ACTIVE


class StudentCreate(BaseModel):
    student_id: str
    first_name: str
    last_name: str
    email: Optional[str] = None
    date_of_birth: Optional[date] = None
    grade: Optional[str] = None
    enrollment_date: Optional[date] = None
    status: StudentStatus = StudentStatus.ACTIVE


class StudentUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    email: Optional[str] = None
    date_of_birth: Optional[date] = None
    grade: Optional[str] = None
    status: Optional[StudentStatus] = None


class Student(StudentBase):
    id: str
    user_id: Optional[str] = None
    created_at: datetime
    updated_at: datetime


# Class/Course schemas
class ClassScheduleSession(BaseModel):
    day_of_week: int = Field(ge=0, le=6)
    start_time: str
    end_time: str


class ClassSchedule(BaseModel):
    timezone: str = "America/New_York"
    sessions: List[ClassScheduleSession] = []


class ClassBase(BaseModel):
    class_code: str
    name: str
    subject: Optional[str] = None
    description: Optional[str] = None
    room: Optional[str] = None
    schedule: Optional[ClassSchedule] = None
    max_students: int = 30
    is_active: bool = True


class ClassCreate(BaseModel):
    class_code: str
    name: str
    subject: Optional[str] = None
    description: Optional[str] = None
    room: Optional[str] = None
    schedule: Optional[ClassSchedule] = None
    max_students: int = 30
    teacher_id: Optional[str] = None


class ClassUpdate(BaseModel):
    name: Optional[str] = None
    subject: Optional[str] = None
    description: Optional[str] = None
    room: Optional[str] = None
    schedule: Optional[ClassSchedule] = None
    max_students: Optional[int] = None
    is_active: Optional[bool] = None
    teacher_id: Optional[str] = None


class ClassInfo(ClassBase):
    id: str
    teacher_id: Optional[str] = None
    teacher_name: Optional[str] = None
    enrolled_count: int = 0
    created_at: datetime
    updated_at: datetime


# Attendance schemas
class AttendanceRecordInput(BaseModel):
    student_id: str
    status: AttendanceStatus
    arrival_time: Optional[str] = None
    notes: Optional[str] = None


class AttendanceBulkCreate(BaseModel):
    class_id: str
    date: date
    records: List[AttendanceRecordInput]


class AttendanceCreate(BaseModel):
    student_id: str
    class_id: str
    date: date
    status: AttendanceStatus
    arrival_time: Optional[str] = None
    notes: Optional[str] = None


class AttendanceUpdate(BaseModel):
    status: Optional[AttendanceStatus] = None
    arrival_time: Optional[str] = None
    notes: Optional[str] = None


class AttendanceRecord(BaseModel):
    id: str
    student_id: str
    student_name: str
    class_id: str
    class_name: str
    date: date
    status: AttendanceStatus
    arrival_time: Optional[str] = None
    notes: Optional[str] = None
    marked_by: str
    marked_by_name: str
    marked_at: datetime
    updated_by: Optional[str] = None
    updated_at: Optional[datetime] = None


class AttendanceBulkResponse(BaseModel):
    success: bool
    class_id: str
    date: date
    total_students: int
    present: int
    absent: int
    late: int
    excused: int
    attendance_rate: float
    records: List[AttendanceRecord]


# Summary and reporting schemas
class AttendanceSummary(BaseModel):
    total_records: int
    present: int
    absent: int
    late: int
    excused: int
    attendance_rate: float


class StudentAttendanceSummary(BaseModel):
    student_id: str
    student_name: str
    total_classes: int
    present: int
    absent: int
    late: int
    excused: int
    attendance_rate: float


class ClassAttendanceSummary(BaseModel):
    class_id: str
    class_name: str
    total_sessions: int
    avg_attendance_rate: float
    total_enrolled: int


class DailyAttendanceReport(BaseModel):
    date: date
    total_classes: int
    total_students: int
    present: int
    absent: int
    late: int
    excused: int
    attendance_rate: float


class InstitutionReport(BaseModel):
    date_range_start: date
    date_range_end: date
    total_students: int
    total_classes: int
    total_attendance_records: int
    overall_attendance_rate: float
    students_below_threshold: int
    classes: List[ClassAttendanceSummary]


# Enrollment schemas
class EnrollmentCreate(BaseModel):
    student_ids: List[str]


class EnrollmentResponse(BaseModel):
    class_id: str
    student_id: str
    enrolled_at: datetime
    status: str = "ACTIVE"


# Dashboard schemas
class DashboardMetrics(BaseModel):
    total_students: int
    total_classes: int
    todays_attendance_rate: float
    students_below_threshold: int
    recent_absences: int
    pending_classes_today: int


class TeacherDashboard(BaseModel):
    teacher_id: str
    teacher_name: str
    todays_classes: List[ClassInfo]
    pending_attendance: List[ClassInfo]
    recent_attendance_rate: float


# List response wrappers
class StudentListResponse(BaseModel):
    items: List[Student]
    total: int
    page: int
    page_size: int


class ClassListResponse(BaseModel):
    items: List[ClassInfo]
    total: int
    page: int
    page_size: int


class AttendanceListResponse(BaseModel):
    items: List[AttendanceRecord]
    total: int
    page: int
    page_size: int


# Health check
class HealthResponse(BaseModel):
    status: str
    timestamp: datetime
