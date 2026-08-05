"""Pydantic models for the Student Attendance API."""

from __future__ import annotations

from datetime import date, datetime
from enum import Enum
from typing import Any, Generic, TypeVar

from pydantic import BaseModel, Field


# Enums
class UserRole(str, Enum):
    TEACHER = "teacher"
    ADMIN = "admin"
    BOTH = "both"


class AttendanceStatus(str, Enum):
    PRESENT = "present"
    ABSENT = "absent"
    LATE = "late"
    EXCUSED = "excused"


class Gender(str, Enum):
    MALE = "male"
    FEMALE = "female"
    OTHER = "other"


# User models
class UserBase(BaseModel):
    email: str
    name: str
    role: UserRole
    avatar_url: str | None = None


class User(UserBase):
    id: str
    is_active: bool = True
    created_at: datetime
    updated_at: datetime


class UserCreate(BaseModel):
    email: str
    name: str
    password: str
    role: UserRole
    avatar_url: str | None = None


class UserUpdate(BaseModel):
    email: str | None = None
    name: str | None = None
    password: str | None = None
    role: UserRole | None = None
    avatar_url: str | None = None
    is_active: bool | None = None


class UserLogin(BaseModel):
    email: str
    password: str


class LoginResponse(BaseModel):
    success: bool
    token: str
    user: User
    message: str | None = None


class AuthUser(BaseModel):
    """User response without sensitive data."""
    id: str
    email: str
    name: str
    role: UserRole
    avatar_url: str | None = None
    current_role: str = "teacher"  # For role switching


# Class models
class ClassBase(BaseModel):
    name: str
    grade: str
    section: str | None = None
    academic_year: str


class ClassModel(ClassBase):
    id: str
    is_active: bool = True
    created_at: datetime
    updated_at: datetime


class ClassCreate(ClassBase):
    pass


class ClassUpdate(BaseModel):
    name: str | None = None
    grade: str | None = None
    section: str | None = None
    academic_year: str | None = None
    is_active: bool | None = None


# Student models
class StudentBase(BaseModel):
    student_id: str
    first_name: str
    last_name: str
    email: str | None = None
    phone: str | None = None
    class_id: str
    date_of_birth: date | None = None
    gender: Gender | None = None
    address: str | None = None
    guardian_name: str | None = None
    guardian_phone: str | None = None
    photo_url: str | None = None


class Student(StudentBase):
    id: str
    is_active: bool = True
    created_at: datetime
    updated_at: datetime


class StudentCreate(StudentBase):
    pass


class StudentUpdate(BaseModel):
    student_id: str | None = None
    first_name: str | None = None
    last_name: str | None = None
    email: str | None = None
    phone: str | None = None
    class_id: str | None = None
    date_of_birth: date | None = None
    gender: Gender | None = None
    address: str | None = None
    guardian_name: str | None = None
    guardian_phone: str | None = None
    photo_url: str | None = None
    is_active: bool | None = None


class StudentWithClass(Student):
    class_name: str | None = None


# Teacher-Class assignment
class TeacherClass(BaseModel):
    id: str
    teacher_id: str
    class_id: str
    is_primary: bool = False
    created_at: datetime


class TeacherClassCreate(BaseModel):
    teacher_id: str
    class_id: str
    is_primary: bool = False


# Attendance models
class AttendanceBase(BaseModel):
    student_id: str
    class_id: str
    date: date
    status: AttendanceStatus
    notes: str | None = None


class Attendance(AttendanceBase):
    id: str
    marked_by: str
    created_at: datetime
    updated_at: datetime


class AttendanceCreate(BaseModel):
    student_id: str
    class_id: str
    date: date
    status: AttendanceStatus
    notes: str | None = None


class AttendanceRecord(BaseModel):
    student_id: str
    status: AttendanceStatus
    notes: str | None = None


class AttendanceBulkCreate(BaseModel):
    class_id: str
    date: date
    records: list[AttendanceRecord]


class AttendanceUpdate(BaseModel):
    status: AttendanceStatus | None = None
    notes: str | None = None


class AttendanceWithStudent(Attendance):
    student_name: str
    student_photo: str | None = None


# Settings models
class Setting(BaseModel):
    id: str
    key: str
    value: str
    description: str | None = None
    updated_by: str | None = None
    updated_at: datetime


class SettingUpdate(BaseModel):
    value: str
    description: str | None = None


# Dashboard models
class DashboardMetric(BaseModel):
    label: str
    value: int | float | str
    change: float | None = None
    change_label: str | None = None


class TeacherDashboard(BaseModel):
    total_students: int
    classes_count: int
    today_present: int
    today_absent: int
    today_late: int
    today_excused: int
    attendance_rate: float
    recent_activity: list[dict[str, Any]]


class AdminDashboard(BaseModel):
    total_students: int
    total_teachers: int
    total_classes: int
    today_present: int
    today_absent: int
    today_late: int
    today_excused: int
    attendance_rate: float
    class_attendance: list[dict[str, Any]]


class TrendData(BaseModel):
    date: str
    present: int
    absent: int
    late: int
    excused: int
    rate: float


# Report models
class AttendanceReportFilter(BaseModel):
    start_date: date | None = None
    end_date: date | None = None
    class_ids: list[str] | None = None
    student_id: str | None = None
    status: AttendanceStatus | None = None


class ReportSummary(BaseModel):
    total_records: int
    present_count: int
    absent_count: int
    late_count: int
    excused_count: int
    attendance_rate: float
    by_class: list[dict[str, Any]]
    by_date: list[dict[str, Any]]


# Generic API response models
T = TypeVar("T")


class Pagination(BaseModel):
    page: int
    page_size: int
    total: int
    total_pages: int


class ApiResponse(BaseModel, Generic[T]):
    success: bool
    data: T | None = None
    message: str | None = None
    pagination: Pagination | None = None


class ApiError(BaseModel):
    code: str
    message: str
    details: dict[str, Any] | None = None


class ErrorResponse(BaseModel):
    success: bool = False
    error: ApiError
