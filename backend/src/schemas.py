"""Pydantic models for the Attendance Tracking System."""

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


class EnrollmentStatus(str, Enum):
    ACTIVE = "ACTIVE"
    DROPPED = "DROPPED"
    COMPLETED = "COMPLETED"


# User schemas
class UserBase(BaseModel):
    email: EmailStr
    first_name: str = Field(..., min_length=1, max_length=100)
    last_name: str = Field(..., min_length=1, max_length=100)
    role: UserRole


class UserCreate(UserBase):
    password: str = Field(..., min_length=8)


class UserUpdate(BaseModel):
    email: Optional[EmailStr] = None
    first_name: Optional[str] = Field(None, min_length=1, max_length=100)
    last_name: Optional[str] = Field(None, min_length=1, max_length=100)
    role: Optional[UserRole] = None
    is_active: Optional[bool] = None


class User(UserBase):
    id: str
    is_active: bool = True
    last_login: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


# Student schemas
class StudentBase(BaseModel):
    student_id: str = Field(..., min_length=1, max_length=50)
    first_name: str = Field(..., min_length=1, max_length=100)
    last_name: str = Field(..., min_length=1, max_length=100)
    email: EmailStr
    phone: Optional[str] = Field(None, max_length=20)
    date_of_birth: Optional[date] = None
    grade: Optional[str] = Field(None, max_length=20)
    status: StudentStatus = StudentStatus.ACTIVE


class StudentCreate(StudentBase):
    enrollment_date: Optional[date] = None


class StudentUpdate(BaseModel):
    student_id: Optional[str] = Field(None, min_length=1, max_length=50)
    first_name: Optional[str] = Field(None, min_length=1, max_length=100)
    last_name: Optional[str] = Field(None, min_length=1, max_length=100)
    email: Optional[EmailStr] = None
    phone: Optional[str] = Field(None, max_length=20)
    date_of_birth: Optional[date] = None
    grade: Optional[str] = Field(None, max_length=20)
    status: Optional[StudentStatus] = None


class Student(StudentBase):
    id: str
    user_id: Optional[str] = None
    enrollment_date: date
    created_at: datetime
    updated_at: datetime


class StudentWithClasses(Student):
    classes: list["ClassSummary"] = []
    attendance_rate: Optional[float] = None


# Class/Course schemas
class ScheduleSession(BaseModel):
    day_of_week: int = Field(..., ge=0, le=6)  # 0=Sunday, 6=Saturday
    start_time: str  # HH:MM format
    end_time: str  # HH:MM format


class Schedule(BaseModel):
    timezone: str = "America/New_York"
    sessions: list[ScheduleSession] = []


class ClassBase(BaseModel):
    class_code: str = Field(..., min_length=1, max_length=50)
    name: str = Field(..., min_length=1, max_length=255)
    subject: Optional[str] = Field(None, max_length=100)
    description: Optional[str] = None
    room: Optional[str] = Field(None, max_length=50)
    schedule: Optional[Schedule] = None
    teacher_id: Optional[str] = None
    max_students: int = Field(default=30, ge=1)


class ClassCreate(ClassBase):
    pass


class ClassUpdate(BaseModel):
    class_code: Optional[str] = Field(None, min_length=1, max_length=50)
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    subject: Optional[str] = Field(None, max_length=100)
    description: Optional[str] = None
    room: Optional[str] = Field(None, max_length=50)
    schedule: Optional[Schedule] = None
    teacher_id: Optional[str] = None
    max_students: Optional[int] = Field(None, ge=1)
    is_active: Optional[bool] = None


class Class(ClassBase):
    id: str
    is_active: bool = True
    created_at: datetime
    updated_at: datetime


class ClassSummary(BaseModel):
    id: str
    class_code: str
    name: str
    subject: Optional[str] = None


class ClassWithStudents(Class):
    students: list["StudentSummary"] = []
    attendance_rate: Optional[float] = None


class StudentSummary(BaseModel):
    id: str
    student_id: str
    first_name: str
    last_name: str
    email: EmailStr


# Class Enrollment schemas
class EnrollmentBase(BaseModel):
    student_id: str
    class_id: str


class EnrollmentCreate(EnrollmentBase):
    pass


class Enrollment(EnrollmentBase):
    id: str
    enrolled_at: datetime
    status: EnrollmentStatus = EnrollmentStatus.ACTIVE


# Attendance schemas
class AttendanceRecordInput(BaseModel):
    student_id: str
    status: AttendanceStatus
    arrival_time: Optional[str] = None  # HH:MM format for LATE status
    notes: Optional[str] = None


class AttendanceBase(BaseModel):
    student_id: str
    class_id: str
    date: date
    status: AttendanceStatus
    arrival_time: Optional[str] = None
    notes: Optional[str] = None


class AttendanceCreate(AttendanceBase):
    pass


class AttendanceUpdate(BaseModel):
    status: Optional[AttendanceStatus] = None
    arrival_time: Optional[str] = None
    notes: Optional[str] = None


class Attendance(AttendanceBase):
    id: str
    marked_by: str
    marked_at: datetime
    updated_by: Optional[str] = None
    updated_at: Optional[datetime] = None


class AttendanceWithDetails(Attendance):
    student_name: str
    class_name: str


# Bulk attendance schemas
class BulkAttendanceRequest(BaseModel):
    class_id: str
    date: date
    records: list[AttendanceRecordInput]


class BulkAttendanceResponse(BaseModel):
    success: bool
    class_id: str
    date: date
    total_students: int
    present: int
    absent: int
    late: int
    excused: int
    attendance_rate: float
    records: list[Attendance]


# Report schemas
class AttendanceSummary(BaseModel):
    total_classes: int
    present: int
    absent: int
    late: int
    excused: int
    attendance_rate: float


class StudentAttendanceReport(BaseModel):
    student: Student
    start_date: date
    end_date: date
    summary: AttendanceSummary
    records: list[AttendanceWithDetails]


class ClassAttendanceReport(BaseModel):
    class_info: Class
    start_date: date
    end_date: date
    summary: AttendanceSummary
    student_summaries: list[dict]


class DailyReport(BaseModel):
    date: date
    total_students: int
    present: int
    absent: int
    late: int
    excused: int
    attendance_rate: float
    classes: list[dict]


# Dashboard schemas
class DashboardMetrics(BaseModel):
    total_students: int
    total_classes: int
    today_attendance_rate: float
    weekly_attendance_rate: float
    students_below_threshold: int
    pending_attendance_classes: int


class TeacherDashboard(BaseModel):
    teacher_name: str
    todays_classes: list[ClassSummary]
    pending_attendance: list[ClassSummary]
    recent_attendance: list[AttendanceWithDetails]


# Pagination
class PaginatedResponse(BaseModel):
    items: list
    total: int
    page: int
    page_size: int
    total_pages: int


# Needed for forward references
ClassSummary.model_rebuild()
StudentSummary.model_rebuild()
StudentWithClasses.model_rebuild()
ClassWithStudents.model_rebuild()
