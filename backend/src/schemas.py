"""Pydantic schemas for Student Attendance Tracking System."""

from datetime import date, datetime, time
from enum import Enum
from typing import Optional, List
from pydantic import BaseModel, EmailStr, Field


# ============ Enums ============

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


# ============ User Schemas ============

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

    class Config:
        from_attributes = True


# ============ Student Schemas ============

class StudentBase(BaseModel):
    student_id: str = Field(..., min_length=1, max_length=50)
    first_name: str = Field(..., min_length=1, max_length=100)
    last_name: str = Field(..., min_length=1, max_length=100)
    email: EmailStr
    grade: Optional[str] = Field(None, max_length=20)
    date_of_birth: Optional[date] = None
    enrollment_date: date
    status: StudentStatus = StudentStatus.ACTIVE


class StudentCreate(StudentBase):
    pass


class StudentUpdate(BaseModel):
    student_id: Optional[str] = Field(None, min_length=1, max_length=50)
    first_name: Optional[str] = Field(None, min_length=1, max_length=100)
    last_name: Optional[str] = Field(None, min_length=1, max_length=100)
    email: Optional[EmailStr] = None
    grade: Optional[str] = Field(None, max_length=20)
    date_of_birth: Optional[date] = None
    enrollment_date: Optional[date] = None
    status: Optional[StudentStatus] = None


class Student(StudentBase):
    id: str
    user_id: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# ============ Class/Course Schemas ============

class ScheduleSession(BaseModel):
    day_of_week: int = Field(..., ge=0, le=6)  # 0=Sunday, 6=Saturday
    start_time: str  # HH:MM format
    end_time: str  # HH:MM format


class ClassSchedule(BaseModel):
    timezone: str = "America/New_York"
    sessions: List[ScheduleSession] = []


class ClassBase(BaseModel):
    class_code: str = Field(..., min_length=1, max_length=50)
    name: str = Field(..., min_length=1, max_length=255)
    subject: Optional[str] = Field(None, max_length=100)
    description: Optional[str] = None
    room: Optional[str] = Field(None, max_length=50)
    schedule: Optional[ClassSchedule] = None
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
    schedule: Optional[ClassSchedule] = None
    teacher_id: Optional[str] = None
    max_students: Optional[int] = Field(None, ge=1)
    is_active: Optional[bool] = None


class ClassInfo(ClassBase):
    id: str
    is_active: bool = True
    created_at: datetime
    updated_at: datetime
    enrolled_count: int = 0

    class Config:
        from_attributes = True


# ============ Class Enrollment Schemas ============

class EnrollmentBase(BaseModel):
    student_id: str
    class_id: str


class EnrollmentCreate(EnrollmentBase):
    pass


class Enrollment(EnrollmentBase):
    id: str
    enrolled_at: datetime
    status: str = "ACTIVE"

    class Config:
        from_attributes = True


# ============ Attendance Schemas ============

class AttendanceRecordInput(BaseModel):
    student_id: str
    status: AttendanceStatus
    arrival_time: Optional[str] = None  # HH:MM:SS format for LATE
    notes: Optional[str] = Field(None, max_length=1000)


class AttendanceBase(BaseModel):
    student_id: str
    class_id: str
    date: date
    status: AttendanceStatus
    arrival_time: Optional[str] = None
    notes: Optional[str] = Field(None, max_length=1000)


class AttendanceCreate(AttendanceBase):
    pass


class AttendanceUpdate(BaseModel):
    status: Optional[AttendanceStatus] = None
    arrival_time: Optional[str] = None
    notes: Optional[str] = Field(None, max_length=1000)


class Attendance(AttendanceBase):
    id: str
    marked_by: str
    marked_at: datetime
    updated_by: Optional[str] = None
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class AttendanceWithStudent(Attendance):
    student_name: str
    student_code: str


class BulkAttendanceRequest(BaseModel):
    class_id: str
    date: date
    records: List[AttendanceRecordInput]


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
    records: List[Attendance]


# ============ Report Schemas ============

class AttendanceSummary(BaseModel):
    total_classes: int
    present: int
    absent: int
    late: int
    excused: int
    attendance_rate: float


class StudentAttendanceReport(BaseModel):
    student: Student
    summary: AttendanceSummary
    records: List[Attendance]


class ClassAttendanceReport(BaseModel):
    class_info: ClassInfo
    date: date
    summary: AttendanceSummary
    records: List[AttendanceWithStudent]


class DailyReport(BaseModel):
    date: date
    total_students: int
    present: int
    absent: int
    late: int
    excused: int
    attendance_rate: float
    classes: List[ClassAttendanceReport]


class DashboardStats(BaseModel):
    total_students: int
    total_classes: int
    today_attendance_rate: float
    students_below_threshold: int
    recent_absences: int
    classes_today: int


# ============ Generic Response Schemas ============

class PaginatedResponse(BaseModel):
    items: List
    total: int
    page: int
    page_size: int
    total_pages: int


class HealthResponse(BaseModel):
    status: str
    version: str
