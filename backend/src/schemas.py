"""Pydantic schemas for the Student Attendance Tracking Application."""

from datetime import date, datetime
from enum import Enum
from typing import Optional

from pydantic import BaseModel, EmailStr, Field


# Enums
class UserRole(str, Enum):
    TEACHER = "teacher"
    ADMIN = "admin"


class AttendanceStatus(str, Enum):
    PRESENT = "present"
    ABSENT = "absent"
    LATE = "late"
    EXCUSED = "excused"


# User schemas
class UserBase(BaseModel):
    username: str = Field(..., min_length=3, max_length=50)
    email: EmailStr
    first_name: str = Field(..., min_length=1, max_length=50)
    last_name: str = Field(..., min_length=1, max_length=50)
    role: UserRole


class UserCreate(UserBase):
    password: str = Field(..., min_length=6)


class User(UserBase):
    id: str
    is_active: bool = True
    created_at: datetime
    updated_at: datetime


class UserLogin(BaseModel):
    username: str
    password: str


class UserResponse(BaseModel):
    id: str
    username: str
    email: str
    first_name: str
    last_name: str
    role: UserRole
    is_active: bool


class LoginResponse(BaseModel):
    success: bool
    data: Optional[UserResponse] = None
    message: str
    token: Optional[str] = None


# Student schemas
class StudentBase(BaseModel):
    student_id: str = Field(..., min_length=1, max_length=20)
    first_name: str = Field(..., min_length=1, max_length=50)
    last_name: str = Field(..., min_length=1, max_length=50)
    email: Optional[EmailStr] = None


class StudentCreate(StudentBase):
    pass


class StudentUpdate(BaseModel):
    student_id: Optional[str] = None
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    email: Optional[EmailStr] = None
    is_active: Optional[bool] = None


class Student(StudentBase):
    id: str
    is_active: bool = True
    created_at: datetime
    updated_at: datetime


# Class schemas
class ClassBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    grade: str = Field(..., min_length=1, max_length=20)
    section: Optional[str] = Field(None, max_length=20)
    academic_year: str = Field(..., min_length=4, max_length=10)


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


# Attendance schemas
class AttendanceRecord(BaseModel):
    student_id: str
    status: AttendanceStatus
    notes: Optional[str] = None


class AttendanceCreate(BaseModel):
    class_id: str
    date: date
    records: list[AttendanceRecord]


class AttendanceUpdate(BaseModel):
    records: list[AttendanceRecord]


class Attendance(BaseModel):
    id: str
    student_id: str
    class_id: str
    date: date
    status: AttendanceStatus
    marked_by: str
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class AttendanceResponse(BaseModel):
    student_id: str
    student_name: str
    student_school_id: str
    status: Optional[AttendanceStatus] = None
    notes: Optional[str] = None


class ClassAttendanceResponse(BaseModel):
    class_id: str
    class_name: str
    date: date
    records: list[AttendanceResponse]
    is_edit_mode: bool = False


# Analytics schemas
class SummaryStats(BaseModel):
    total_students: int
    todays_attendance_pct: float
    weekly_average_pct: float
    monthly_average_pct: float


class TrendDataPoint(BaseModel):
    date: date
    attendance_pct: float
    total_students: int
    present_count: int


class ClassComparisonData(BaseModel):
    class_id: str
    class_name: str
    attendance_pct: float
    total_students: int


class LowAttendanceStudent(BaseModel):
    student_id: str
    student_school_id: str
    student_name: str
    attendance_pct: float
    total_days: int
    present_days: int


class DetailedAttendanceRecord(BaseModel):
    id: str
    student_id: str
    student_name: str
    student_school_id: str
    class_id: str
    class_name: str
    date: date
    status: AttendanceStatus
    marked_by_name: str


class PaginatedRecords(BaseModel):
    records: list[DetailedAttendanceRecord]
    total: int
    page: int
    page_size: int
    total_pages: int


# Assignment schemas
class ClassStudentAssignment(BaseModel):
    student_ids: list[str]


class ClassTeacherAssignment(BaseModel):
    user_id: str


# API Response wrappers
class ApiResponse(BaseModel):
    success: bool
    data: Optional[dict | list] = None
    message: str
    timestamp: datetime = Field(default_factory=datetime.utcnow)


class ErrorDetail(BaseModel):
    code: str
    message: str
    details: list[str] = []


class ErrorResponse(BaseModel):
    success: bool = False
    error: ErrorDetail
    timestamp: datetime = Field(default_factory=datetime.utcnow)


# CSV Import
class BulkImportResult(BaseModel):
    success_count: int
    error_count: int
    errors: list[str]
