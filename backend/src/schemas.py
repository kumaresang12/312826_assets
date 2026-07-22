"""Pydantic v2 schemas for SRAMS."""
from datetime import date, datetime
from enum import Enum
from typing import Optional

from pydantic import BaseModel, EmailStr


# === Attendance Enums ===
class AttendanceStatus(str, Enum):
    PRESENT = "P"
    ABSENT = "A"
    LATE = "L"
    HALF_DAY = "HD"
    EXCUSED = "E"


# === Leave Enums ===
class LeaveStatus(str, Enum):
    PENDING = "pending"
    APPROVED = "approved"
    REJECTED = "rejected"


class LeaveType(str, Enum):
    SICK = "sick"
    PERSONAL = "personal"
    FAMILY = "family"
    MEDICAL = "medical"
    OTHER = "other"


# === Student Schemas ===
class StudentCreate(BaseModel):
    admission_number: str
    first_name: str
    last_name: str
    email: EmailStr
    phone: Optional[str] = None
    class_id: str
    section_id: str
    guardian_name: str
    guardian_phone: str


class StudentUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    class_id: Optional[str] = None
    section_id: Optional[str] = None
    guardian_name: Optional[str] = None
    guardian_phone: Optional[str] = None


class StudentResponse(BaseModel):
    id: str
    admission_number: str
    first_name: str
    last_name: str
    email: str
    phone: Optional[str]
    class_id: str
    section_id: str
    guardian_name: str
    guardian_phone: str
    created_at: datetime
    updated_at: datetime


# === Teacher Schemas ===
class TeacherCreate(BaseModel):
    employee_id: str
    first_name: str
    last_name: str
    email: EmailStr
    phone: Optional[str] = None
    department: str
    subject_ids: list[str] = []


class TeacherUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    department: Optional[str] = None
    subject_ids: Optional[list[str]] = None


class TeacherResponse(BaseModel):
    id: str
    employee_id: str
    first_name: str
    last_name: str
    email: str
    phone: Optional[str]
    department: str
    subject_ids: list[str]
    created_at: datetime
    updated_at: datetime


# === Class Schemas ===
class ClassCreate(BaseModel):
    name: str
    code: str


class ClassUpdate(BaseModel):
    name: Optional[str] = None
    code: Optional[str] = None


class ClassResponse(BaseModel):
    id: str
    name: str
    code: str
    created_at: datetime
    updated_at: datetime


# === Section Schemas ===
class SectionCreate(BaseModel):
    name: str
    class_id: str


class SectionUpdate(BaseModel):
    name: Optional[str] = None
    class_id: Optional[str] = None


class SectionResponse(BaseModel):
    id: str
    name: str
    class_id: str
    created_at: datetime
    updated_at: datetime


# === Subject Schemas ===
class SubjectCreate(BaseModel):
    name: str
    code: str


class SubjectUpdate(BaseModel):
    name: Optional[str] = None
    code: Optional[str] = None


class SubjectResponse(BaseModel):
    id: str
    name: str
    code: str
    created_at: datetime
    updated_at: datetime


# === Attendance Schemas ===
class AttendanceCreate(BaseModel):
    student_id: str
    subject_id: str
    class_id: str
    section_id: str
    date: date
    status: AttendanceStatus
    remarks: Optional[str] = None
    marked_by: str


class AttendanceBulkCreate(BaseModel):
    records: list[AttendanceCreate]


class AttendanceUpdate(BaseModel):
    status: Optional[AttendanceStatus] = None
    remarks: Optional[str] = None


class AttendanceResponse(BaseModel):
    id: str
    student_id: str
    subject_id: str
    class_id: str
    section_id: str
    date: date
    status: AttendanceStatus
    remarks: Optional[str]
    marked_by: str
    created_at: datetime
    updated_at: datetime


# === Leave Schemas ===
class LeaveCreate(BaseModel):
    student_id: str
    leave_type: LeaveType
    start_date: date
    end_date: date
    reason: str


class LeaveUpdate(BaseModel):
    status: Optional[LeaveStatus] = None
    reviewer_remarks: Optional[str] = None


class LeaveResponse(BaseModel):
    id: str
    student_id: str
    leave_type: LeaveType
    start_date: date
    end_date: date
    reason: str
    status: LeaveStatus
    reviewer_remarks: Optional[str]
    created_at: datetime
    updated_at: datetime


# === Report Schemas ===
class DailyReportResponse(BaseModel):
    date: date
    total_students: int
    present: int
    absent: int
    late: int
    attendance_percentage: float


class SubjectBreakdown(BaseModel):
    subject_id: str
    subject_name: str
    total_days: int
    present: int
    absent: int
    late: int
    attendance_percentage: float


class StudentReportResponse(BaseModel):
    student_id: str
    student_name: str
    total_days: int
    present: int
    absent: int
    late: int
    attendance_percentage: float
    subject_breakdown: list[SubjectBreakdown]


class ClassReportResponse(BaseModel):
    class_id: str
    class_name: str
    total_students: int
    average_attendance_percentage: float
    student_reports: list[StudentReportResponse]
