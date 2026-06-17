from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, ConfigDict, Field, EmailStr


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# User Schemas
class UserCreateRequest(BaseModel):
    email: EmailStr = Field(max_length=255)
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    role: Literal["teacher", "administrator", "principal"]
    phone: Optional[str] = Field(default=None, max_length=20)


class UserUpdateRequest(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    role: Optional[Literal["teacher", "administrator", "principal"]] = None
    phone: Optional[str] = Field(default=None, max_length=20)
    status: Optional[Literal["active", "inactive"]] = None


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    first_name: str
    last_name: str
    role: Literal["teacher", "administrator", "principal"]
    phone: Optional[str] = None
    status: Literal["active", "inactive"]
    created_at: datetime
    updated_at: datetime


class UserListResponse(BaseModel):
    items: List[UserResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Student Schemas
class StudentCreateRequest(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    date_of_birth: date
    grade_level: str = Field(max_length=20)
    emergency_contact_name: Optional[str] = Field(default=None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)
    medical_notes: Optional[str] = Field(default=None, max_length=1000)
    allergies: Optional[str] = Field(default=None, max_length=500)


class StudentUpdateRequest(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    date_of_birth: Optional[date] = None
    grade_level: Optional[str] = Field(default=None, max_length=20)
    emergency_contact_name: Optional[str] = Field(default=None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)
    medical_notes: Optional[str] = Field(default=None, max_length=1000)
    allergies: Optional[str] = Field(default=None, max_length=500)
    status: Optional[Literal["active", "inactive", "transferred", "graduated"]] = None


class StudentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_number: str
    first_name: str
    last_name: str
    date_of_birth: date
    grade_level: str
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None
    medical_notes: Optional[str] = None
    allergies: Optional[str] = None
    status: Literal["active", "inactive", "transferred", "graduated"]
    created_at: datetime
    updated_at: datetime


class StudentListResponse(BaseModel):
    items: List[StudentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Class Schemas
class ClassCreateRequest(BaseModel):
    name: str = Field(max_length=100)
    grade_level: str = Field(max_length=20)
    teacher_id: str
    period: Optional[int] = Field(default=None, ge=1, le=10)
    room_number: Optional[str] = Field(default=None, max_length=20)
    student_ids: Optional[List[str]] = None


class ClassUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    grade_level: Optional[str] = Field(default=None, max_length=20)
    teacher_id: Optional[str] = None
    period: Optional[int] = Field(default=None, ge=1, le=10)
    room_number: Optional[str] = Field(default=None, max_length=20)
    student_ids: Optional[List[str]] = None


class ClassResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    grade_level: str
    teacher_id: str
    teacher_name: str
    period: Optional[int] = None
    room_number: Optional[str] = None
    student_count: int
    created_at: datetime
    updated_at: datetime


class ClassListResponse(BaseModel):
    items: List[ClassResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Attendance Schemas
class AttendanceCreateRequest(BaseModel):
    student_id: str
    class_id: str
    date: date
    status: Literal["present", "absent", "late", "excused"]
    reason_code: Optional[Literal["illness", "family_emergency", "appointment", "transportation", "other"]] = None
    notes: Optional[str] = Field(default=None, max_length=500)


class BulkAttendanceRecord(BaseModel):
    student_id: str
    status: Literal["present", "absent", "late", "excused"]
    reason_code: Optional[Literal["illness", "family_emergency", "appointment", "transportation", "other"]] = None
    notes: Optional[str] = Field(default=None, max_length=500)


class BulkAttendanceCreateRequest(BaseModel):
    class_id: str
    date: date
    records: List[BulkAttendanceRecord]


class AttendanceUpdateRequest(BaseModel):
    status: Optional[Literal["present", "absent", "late", "excused"]] = None
    reason_code: Optional[Literal["illness", "family_emergency", "appointment", "transportation", "other"]] = None
    notes: Optional[str] = Field(default=None, max_length=500)


class AttendanceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    student_name: str
    student_number: str
    class_id: str
    class_name: str
    date: date
    status: Literal["present", "absent", "late", "excused"]
    reason_code: Optional[Literal["illness", "family_emergency", "appointment", "transportation", "other"]] = None
    notes: Optional[str] = None
    marked_by_id: str
    marked_by_name: str
    created_at: datetime
    updated_at: datetime


class AttendanceListResponse(BaseModel):
    items: List[AttendanceResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class BulkAttendanceResponse(BaseModel):
    created_count: int
    records: List[AttendanceResponse]


# Dashboard Schemas
class DashboardSummaryResponse(BaseModel):
    date: date
    total_students: int
    total_classes: int
    attendance_rate: float
    present_count: int
    absent_count: int
    late_count: int
    excused_count: int
    unmarked_classes: int
    classes_marked_today: int


class DailyRate(BaseModel):
    date: date
    attendance_rate: float
    total_students: int
    present: int
    absent: int
    late: int
    excused: int


class AttendanceTrendsResponse(BaseModel):
    date_from: date
    date_to: date
    daily_rates: List[DailyRate]
    average_rate: float