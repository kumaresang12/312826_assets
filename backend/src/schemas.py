"""Pydantic models for Student Attendance Tracking System."""
from datetime import date, datetime
from enum import Enum
from typing import Optional

from pydantic import BaseModel, EmailStr, Field


# ============== Enums ==============

class UserRole(str, Enum):
    ADMIN = "admin"
    TEACHER = "teacher"
    STUDENT = "student"
    PARENT = "parent"


class AttendanceStatus(str, Enum):
    PRESENT = "P"
    ABSENT = "A"
    LATE = "L"
    EXCUSED = "E"


# ============== User Schemas ==============

class UserBase(BaseModel):
    email: str
    name: str
    role: UserRole


class UserCreate(UserBase):
    password: str


class User(UserBase):
    id: str
    is_active: bool = True
    created_at: datetime
    updated_at: datetime


class UserLogin(BaseModel):
    email: str
    password: str


class AuthResponse(BaseModel):
    success: bool
    message: str
    user: Optional[User] = None
    token: Optional[str] = None


# ============== Class Schemas ==============

class ClassBase(BaseModel):
    name: str
    grade: Optional[str] = None
    section: Optional[str] = None
    academic_year: str


class ClassCreate(ClassBase):
    pass


class ClassUpdate(BaseModel):
    name: Optional[str] = None
    grade: Optional[str] = None
    section: Optional[str] = None
    academic_year: Optional[str] = None
    is_active: Optional[bool] = None


class Class(ClassBase):
    id: str
    is_active: bool = True
    created_at: datetime
    updated_at: datetime


class ClassWithStudents(Class):
    students: list["Student"] = []
    teachers: list[User] = []


# ============== Student Schemas ==============

class StudentBase(BaseModel):
    student_id: str
    first_name: str
    last_name: str
    email: Optional[str] = None
    class_id: Optional[str] = None
    parent_phone: Optional[str] = None
    parent_email: Optional[str] = None


class StudentCreate(StudentBase):
    pass


class StudentUpdate(BaseModel):
    student_id: Optional[str] = None
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    email: Optional[str] = None
    class_id: Optional[str] = None
    parent_phone: Optional[str] = None
    parent_email: Optional[str] = None
    is_active: Optional[bool] = None


class Student(StudentBase):
    id: str
    is_active: bool = True
    created_at: datetime
    updated_at: datetime


class StudentWithClass(Student):
    class_info: Optional[Class] = None


# ============== Teacher-Class Assignment ==============

class TeacherClassAssignment(BaseModel):
    id: str
    user_id: str
    class_id: str
    created_at: datetime


class TeacherClassCreate(BaseModel):
    user_id: str
    class_id: str


# ============== Attendance Schemas ==============

class AttendanceRecordInput(BaseModel):
    student_id: str
    status: AttendanceStatus
    notes: Optional[str] = Field(None, max_length=200)


class AttendanceSubmit(BaseModel):
    class_id: str
    date: date
    records: list[AttendanceRecordInput]


class AttendanceRecord(BaseModel):
    id: str
    student_id: str
    class_id: str
    date: date
    status: AttendanceStatus
    notes: Optional[str] = None
    marked_by: str
    created_at: datetime
    updated_at: datetime


class AttendanceRecordWithStudent(AttendanceRecord):
    student: Optional[Student] = None


class AttendanceSubmitResponse(BaseModel):
    success: bool
    message: str
    data: Optional[dict] = None


class DailyAttendance(BaseModel):
    class_id: str
    date: date
    total_students: int
    present: int
    absent: int
    late: int
    excused: int
    records: list[AttendanceRecordWithStudent]


class StudentAttendanceHistory(BaseModel):
    student: Student
    records: list[AttendanceRecord]
    total_days: int
    present_days: int
    absent_days: int
    late_days: int
    excused_days: int
    attendance_percentage: float


class ClassAttendanceReport(BaseModel):
    class_info: Class
    start_date: date
    end_date: date
    total_days: int
    average_attendance_percentage: float
    student_summaries: list[dict]


# ============== Pagination ==============

class PaginatedResponse(BaseModel):
    items: list
    total: int
    page: int
    page_size: int
    total_pages: int


# ============== Generic Response ==============

class MessageResponse(BaseModel):
    success: bool
    message: str


# Update forward references
ClassWithStudents.model_rebuild()
