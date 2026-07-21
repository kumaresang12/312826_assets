from datetime import date, datetime, time
from enum import Enum
from typing import Optional

from pydantic import BaseModel, EmailStr, Field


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


# ============ Student Schemas ============

class StudentBase(BaseModel):
    student_id: str = Field(..., min_length=1, max_length=50)
    first_name: str = Field(..., min_length=1, max_length=100)
    last_name: str = Field(..., min_length=1, max_length=100)
    email: EmailStr
    phone: Optional[str] = None
    grade: Optional[str] = Field(None, max_length=20)
    date_of_birth: Optional[date] = None


class StudentCreate(StudentBase):
    enrollment_date: Optional[date] = None
    status: Optional[StudentStatus] = StudentStatus.ACTIVE


class StudentUpdate(BaseModel):
    student_id: Optional[str] = Field(None, min_length=1, max_length=50)
    first_name: Optional[str] = Field(None, min_length=1, max_length=100)
    last_name: Optional[str] = Field(None, min_length=1, max_length=100)
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    grade: Optional[str] = Field(None, max_length=20)
    date_of_birth: Optional[date] = None
    status: Optional[StudentStatus] = None


class Student(StudentBase):
    id: str
    user_id: Optional[str] = None
    enrollment_date: date
    status: StudentStatus
    created_at: datetime
    updated_at: datetime


# ============ Teacher Schemas ============

class TeacherBase(BaseModel):
    employee_id: str = Field(..., min_length=1, max_length=50)
    first_name: str = Field(..., min_length=1, max_length=100)
    last_name: str = Field(..., min_length=1, max_length=100)
    email: EmailStr
    department: Optional[str] = None


class TeacherCreate(TeacherBase):
    pass


class TeacherUpdate(BaseModel):
    employee_id: Optional[str] = Field(None, min_length=1, max_length=50)
    first_name: Optional[str] = Field(None, min_length=1, max_length=100)
    last_name: Optional[str] = Field(None, min_length=1, max_length=100)
    email: Optional[EmailStr] = None
    department: Optional[str] = None


class Teacher(TeacherBase):
    id: str
    user_id: Optional[str] = None
    created_at: datetime
    updated_at: datetime


# ============ Schedule Schema ============

class ScheduleSession(BaseModel):
    day_of_week: int = Field(..., ge=0, le=6)  # 0=Sunday, 6=Saturday
    start_time: str  # HH:MM format
    end_time: str  # HH:MM format


class Schedule(BaseModel):
    timezone: str = "America/New_York"
    sessions: list[ScheduleSession] = []


# ============ Class Schemas ============

class ClassBase(BaseModel):
    class_code: str = Field(..., min_length=1, max_length=50)
    name: str = Field(..., min_length=1, max_length=255)
    subject: Optional[str] = Field(None, max_length=100)
    description: Optional[str] = None
    room: Optional[str] = Field(None, max_length=50)
    max_students: int = Field(default=30, ge=1)


class ClassCreate(ClassBase):
    teacher_id: Optional[str] = None
    schedule: Optional[Schedule] = None


class ClassUpdate(BaseModel):
    class_code: Optional[str] = Field(None, min_length=1, max_length=50)
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    subject: Optional[str] = Field(None, max_length=100)
    description: Optional[str] = None
    room: Optional[str] = Field(None, max_length=50)
    max_students: Optional[int] = Field(None, ge=1)
    teacher_id: Optional[str] = None
    schedule: Optional[Schedule] = None
    is_active: Optional[bool] = None


class ClassOut(ClassBase):
    id: str
    teacher_id: Optional[str] = None
    schedule: Optional[Schedule] = None
    is_active: bool = True
    created_at: datetime
    updated_at: datetime


class ClassWithTeacher(ClassOut):
    teacher: Optional[Teacher] = None


# ============ Enrollment Schemas ============

class EnrollmentCreate(BaseModel):
    student_id: str
    class_id: str


class Enrollment(BaseModel):
    id: str
    student_id: str
    class_id: str
    enrolled_at: datetime
    status: str = "ACTIVE"


# ============ Attendance Schemas ============

class AttendanceRecordInput(BaseModel):
    student_id: str
    status: AttendanceStatus
    arrival_time: Optional[str] = None  # HH:MM format for LATE
    notes: Optional[str] = None


class AttendanceCreate(BaseModel):
    student_id: str
    class_id: str
    date: date
    status: AttendanceStatus
    arrival_time: Optional[str] = None
    notes: Optional[str] = None


class BulkAttendanceCreate(BaseModel):
    class_id: str
    date: date
    records: list[AttendanceRecordInput]


class AttendanceUpdate(BaseModel):
    status: Optional[AttendanceStatus] = None
    arrival_time: Optional[str] = None
    notes: Optional[str] = None


class Attendance(BaseModel):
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


class AttendanceWithStudent(Attendance):
    student: Optional[Student] = None


# ============ Audit Schemas ============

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
    records: list[Attendance]


class ClassAttendanceReport(BaseModel):
    class_info: ClassOut
    date: date
    total_students: int
    present: int
    absent: int
    late: int
    excused: int
    attendance_rate: float
    records: list[AttendanceWithStudent]


class DailyReport(BaseModel):
    date: date
    total_students: int
    present: int
    absent: int
    late: int
    excused: int
    attendance_rate: float
    by_class: list[ClassAttendanceReport]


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


# ============ Parent Schemas ============

class ParentBase(BaseModel):
    first_name: str = Field(..., min_length=1, max_length=100)
    last_name: str = Field(..., min_length=1, max_length=100)
    email: EmailStr
    phone: Optional[str] = None
    address: Optional[str] = None


class ParentCreate(ParentBase):
    pass


class Parent(ParentBase):
    id: str
    user_id: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ParentStudentLink(BaseModel):
    id: str
    parent_id: str
    student_id: str
    relationship: str  # e.g., "Mother", "Father", "Guardian"
