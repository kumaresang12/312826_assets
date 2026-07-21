from datetime import date, time, datetime
from enum import Enum
from typing import Optional, List
from pydantic import BaseModel, Field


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


# Student schemas
class StudentBase(BaseModel):
    student_id: str
    first_name: str
    last_name: str
    email: str
    phone: Optional[str] = None
    grade: Optional[str] = None
    date_of_birth: Optional[date] = None


class StudentCreate(StudentBase):
    enrollment_date: Optional[date] = None


class StudentUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    grade: Optional[str] = None
    status: Optional[StudentStatus] = None


class Student(StudentBase):
    id: str
    user_id: Optional[str] = None
    enrollment_date: date
    status: StudentStatus = StudentStatus.ACTIVE
    created_at: datetime
    updated_at: datetime


class StudentWithAttendance(Student):
    attendance_rate: float = 0.0
    total_classes: int = 0
    present_count: int = 0
    absent_count: int = 0
    late_count: int = 0
    excused_count: int = 0


# Class/Session schemas
class ScheduleSession(BaseModel):
    day_of_week: int = Field(ge=0, le=6)
    start_time: str
    end_time: str


class ClassSchedule(BaseModel):
    timezone: str = "America/New_York"
    sessions: List[ScheduleSession] = []


class ClassBase(BaseModel):
    class_code: str
    name: str
    subject: Optional[str] = None
    description: Optional[str] = None
    room: Optional[str] = None
    max_students: int = 30


class ClassCreate(ClassBase):
    teacher_id: Optional[str] = None
    schedule: Optional[ClassSchedule] = None


class ClassUpdate(BaseModel):
    name: Optional[str] = None
    subject: Optional[str] = None
    description: Optional[str] = None
    room: Optional[str] = None
    teacher_id: Optional[str] = None
    schedule: Optional[ClassSchedule] = None
    max_students: Optional[int] = None
    is_active: Optional[bool] = None


class Class(ClassBase):
    id: str
    teacher_id: Optional[str] = None
    teacher_name: Optional[str] = None
    schedule: Optional[ClassSchedule] = None
    is_active: bool = True
    enrolled_count: int = 0
    created_at: datetime
    updated_at: datetime


# Enrollment schemas
class EnrollmentCreate(BaseModel):
    student_id: str
    class_id: str


class Enrollment(BaseModel):
    id: str
    student_id: str
    class_id: str
    enrolled_at: datetime
    status: EnrollmentStatus = EnrollmentStatus.ACTIVE


class EnrolledStudent(BaseModel):
    enrollment_id: str
    student_id: str
    student_code: str
    first_name: str
    last_name: str
    email: str
    grade: Optional[str] = None
    enrolled_at: datetime


# Attendance schemas
class AttendanceRecordInput(BaseModel):
    student_id: str
    status: AttendanceStatus
    arrival_time: Optional[str] = None
    notes: Optional[str] = None


class AttendanceCreate(BaseModel):
    class_id: str
    date: date
    records: List[AttendanceRecordInput]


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
    marked_at: datetime
    updated_by: Optional[str] = None
    updated_at: Optional[datetime] = None


class BulkAttendanceResponse(BaseModel):
    class_id: str
    date: date
    total_students: int
    present: int
    absent: int
    late: int
    excused: int
    attendance_rate: float
    records: List[AttendanceRecord]


# Report schemas
class AttendanceSummary(BaseModel):
    total_records: int
    present_count: int
    absent_count: int
    late_count: int
    excused_count: int
    attendance_rate: float


class StudentAttendanceReport(BaseModel):
    student: Student
    summary: AttendanceSummary
    records: List[AttendanceRecord]


class ClassAttendanceReport(BaseModel):
    class_info: Class
    summary: AttendanceSummary
    daily_breakdown: List[dict]
    student_breakdown: List[dict]


class DailyReport(BaseModel):
    date: date
    total_classes: int
    total_students: int
    present: int
    absent: int
    late: int
    excused: int
    attendance_rate: float
    class_breakdown: List[dict]


# Dashboard schemas
class DashboardStats(BaseModel):
    total_students: int
    total_classes: int
    total_teachers: int
    today_attendance_rate: float
    week_attendance_rate: float
    month_attendance_rate: float
    classes_with_attendance_today: int
    total_classes_today: int
    students_below_threshold: int
    threshold_percentage: float = 85.0


class TeacherDashboard(BaseModel):
    teacher_id: str
    teacher_name: str
    today_classes: List[dict]
    pending_attendance: List[dict]
    recent_attendance: List[dict]


class StudentDashboard(BaseModel):
    student_id: str
    student_name: str
    attendance_summary: AttendanceSummary
    recent_records: List[AttendanceRecord]
    classes: List[dict]


# Audit schemas
class AttendanceAudit(BaseModel):
    id: str
    attendance_id: str
    previous_status: Optional[AttendanceStatus] = None
    new_status: AttendanceStatus
    previous_notes: Optional[str] = None
    new_notes: Optional[str] = None
    changed_by: str
    changed_at: datetime
    change_reason: Optional[str] = None


# Pagination
class PaginatedResponse(BaseModel):
    items: List
    total: int
    page: int
    page_size: int
    total_pages: int
