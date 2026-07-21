"""Pydantic models for the Student Attendance Tracking System."""

from datetime import date, datetime, time
from enum import Enum
from typing import Optional

from pydantic import BaseModel, EmailStr, Field


# Enums
class UserRole(str, Enum):
    ADMIN = "ADMIN"
    TEACHER = "TEACHER"
    STUDENT = "STUDENT"
    PARENT = "PARENT"


class AttendanceStatus(str, Enum):
    PRESENT = "PRESENT"
    ABSENT = "ABSENT"
    LATE = "LATE"
    EXCUSED = "EXCUSED"


class StudentStatus(str, Enum):
    ACTIVE = "ACTIVE"
    INACTIVE = "INACTIVE"
    GRADUATED = "GRADUATED"
    TRANSFERRED = "TRANSFERRED"


# User models
class UserBase(BaseModel):
    email: EmailStr
    first_name: str
    last_name: str
    role: UserRole


class UserCreate(UserBase):
    password: str


class UserUpdate(BaseModel):
    email: Optional[EmailStr] = None
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    role: Optional[UserRole] = None
    is_active: Optional[bool] = None


class User(UserBase):
    id: str
    is_active: bool = True
    last_login: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


# Student models
class StudentBase(BaseModel):
    student_id: str
    first_name: str
    last_name: str
    email: EmailStr
    grade: Optional[str] = None
    date_of_birth: Optional[date] = None
    enrollment_date: date
    status: StudentStatus = StudentStatus.ACTIVE


class StudentCreate(StudentBase):
    pass


class StudentUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    email: Optional[EmailStr] = None
    grade: Optional[str] = None
    date_of_birth: Optional[date] = None
    status: Optional[StudentStatus] = None


class Student(StudentBase):
    id: str
    user_id: Optional[str] = None
    created_at: datetime
    updated_at: datetime


# Class/Course models
class ScheduleSession(BaseModel):
    day_of_week: int = Field(..., ge=0, le=6)  # 0=Sunday, 6=Saturday
    start_time: str
    end_time: str


class ClassSchedule(BaseModel):
    timezone: str = "America/New_York"
    sessions: list[ScheduleSession] = []


class ClassBase(BaseModel):
    class_code: str
    name: str
    subject: Optional[str] = None
    description: Optional[str] = None
    room: Optional[str] = None
    schedule: Optional[ClassSchedule] = None
    teacher_id: Optional[str] = None
    max_students: int = 30


class ClassCreate(ClassBase):
    pass


class ClassUpdate(BaseModel):
    name: Optional[str] = None
    subject: Optional[str] = None
    description: Optional[str] = None
    room: Optional[str] = None
    schedule: Optional[ClassSchedule] = None
    teacher_id: Optional[str] = None
    max_students: Optional[int] = None
    is_active: Optional[bool] = None


class ClassModel(ClassBase):
    id: str
    is_active: bool = True
    created_at: datetime
    updated_at: datetime


# Class enrollment
class ClassEnrollment(BaseModel):
    id: str
    student_id: str
    class_id: str
    enrolled_at: datetime
    status: str = "ACTIVE"


# Attendance models
class AttendanceRecordInput(BaseModel):
    student_id: str
    status: AttendanceStatus
    arrival_time: Optional[str] = None
    notes: Optional[str] = None


class AttendanceBulkCreate(BaseModel):
    class_id: str
    date: date
    records: list[AttendanceRecordInput]


class AttendanceUpdate(BaseModel):
    status: Optional[AttendanceStatus] = None
    arrival_time: Optional[str] = None
    notes: Optional[str] = None


class AttendanceRecord(BaseModel):
    id: str
    student_id: str
    class_id: str
    date: date
    status: AttendanceStatus
    arrival_time: Optional[str] = None
    notes: Optional[str] = None
    marked_by: str
    marked_at: datetime
    updated_by: Optional[str] = None
    updated_at: Optional[datetime] = None


class AttendanceBulkResponse(BaseModel):
    class_id: str
    date: date
    total_students: int
    present: int
    absent: int
    late: int
    excused: int
    attendance_rate: float
    records: list[AttendanceRecord]


# Attendance summary
class AttendanceSummary(BaseModel):
    total_classes: int
    present: int
    absent: int
    late: int
    excused: int
    attendance_rate: float


class StudentAttendanceSummary(BaseModel):
    student_id: str
    student_name: str
    summary: AttendanceSummary


class ClassAttendanceSummary(BaseModel):
    class_id: str
    class_name: str
    summary: AttendanceSummary


# Report models
class DailyAttendanceReport(BaseModel):
    date: date
    class_id: str
    class_name: str
    total_students: int
    present: int
    absent: int
    late: int
    excused: int
    attendance_rate: float
    records: list[AttendanceRecord]


class StudentAttendanceReport(BaseModel):
    student: Student
    start_date: date
    end_date: date
    summary: AttendanceSummary
    records: list[AttendanceRecord]


class ClassAttendanceReport(BaseModel):
    class_info: ClassModel
    start_date: date
    end_date: date
    summary: AttendanceSummary
    daily_reports: list[DailyAttendanceReport]


# Dashboard models
class DashboardMetrics(BaseModel):
    total_students: int
    total_classes: int
    total_teachers: int
    todays_attendance_rate: float
    weekly_attendance_rate: float
    students_below_threshold: int
    classes_today: int


class TeacherDashboard(BaseModel):
    teacher_id: str
    teacher_name: str
    todays_classes: list[ClassModel]
    pending_attendance: list[ClassModel]
    recent_attendance: list[AttendanceRecord]


# Generic response models
class HealthResponse(BaseModel):
    status: str
    version: str


class MessageResponse(BaseModel):
    message: str


class PaginatedResponse(BaseModel):
    items: list
    total: int
    page: int
    page_size: int
    total_pages: int
