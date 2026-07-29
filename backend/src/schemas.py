"""Pydantic v2 models for Student Attendance Tracker."""

from datetime import date, datetime
from enum import Enum
from typing import Any

from pydantic import BaseModel, EmailStr, Field, field_validator


class AttendanceStatus(str, Enum):
    """Attendance status values."""
    PRESENT = "PRESENT"
    ABSENT = "ABSENT"
    LATE = "LATE"
    UNMARKED = "UNMARKED"


# ============ Student Models ============

class StudentBase(BaseModel):
    """Base student fields."""
    first_name: str = Field(..., min_length=1, max_length=100)
    last_name: str = Field(..., min_length=1, max_length=100)
    email: str | None = Field(None, max_length=255)

    @field_validator("first_name", "last_name", mode="before")
    @classmethod
    def strip_and_validate_name(cls, v: Any) -> str:
        if isinstance(v, str):
            v = v.strip()
            if not v:
                raise ValueError("Name cannot be empty or whitespace only")
        return v

    @field_validator("email", mode="before")
    @classmethod
    def validate_email(cls, v: Any) -> str | None:
        if v is None or v == "":
            return None
        if isinstance(v, str):
            v = v.strip()
            if v and "@" not in v:
                raise ValueError("Please enter a valid email address")
        return v


class StudentCreate(StudentBase):
    """Schema for creating a student."""
    student_id: str = Field(..., min_length=1, max_length=50)

    @field_validator("student_id", mode="before")
    @classmethod
    def validate_student_id(cls, v: Any) -> str:
        if isinstance(v, str):
            v = v.strip()
            if not v:
                raise ValueError("Student ID is required")
            # Allow alphanumeric, hyphens, underscores
            import re
            if not re.match(r"^[a-zA-Z0-9_-]+$", v):
                raise ValueError("Student ID can only contain letters, numbers, hyphens, and underscores")
        return v


class StudentUpdate(BaseModel):
    """Schema for updating a student (student_id is immutable)."""
    first_name: str | None = Field(None, min_length=1, max_length=100)
    last_name: str | None = Field(None, min_length=1, max_length=100)
    email: str | None = Field(None, max_length=255)

    @field_validator("first_name", "last_name", mode="before")
    @classmethod
    def strip_and_validate_name(cls, v: Any) -> str | None:
        if v is None:
            return None
        if isinstance(v, str):
            v = v.strip()
            if not v:
                raise ValueError("Name cannot be empty or whitespace only")
        return v

    @field_validator("email", mode="before")
    @classmethod
    def validate_email(cls, v: Any) -> str | None:
        if v is None or v == "":
            return None
        if isinstance(v, str):
            v = v.strip()
            if v and "@" not in v:
                raise ValueError("Please enter a valid email address")
        return v


class Student(StudentBase):
    """Full student model returned by API."""
    id: str
    student_id: str
    enrollment_date: date
    is_active: bool
    created_at: datetime
    updated_at: datetime


# ============ Attendance Models ============

class AttendanceCreate(BaseModel):
    """Schema for creating/updating attendance."""
    student_id: str  # This is the internal UUID, not the student_id field
    date: date
    status: AttendanceStatus


class AttendanceBulkRecord(BaseModel):
    """Single record in bulk attendance update."""
    student_id: str  # Internal UUID
    status: AttendanceStatus


class AttendanceBulkCreate(BaseModel):
    """Schema for bulk attendance update."""
    date: date
    records: list[AttendanceBulkRecord]


class Attendance(BaseModel):
    """Full attendance model returned by API."""
    id: str
    student_id: str  # Internal UUID
    date: date
    status: AttendanceStatus
    created_at: datetime
    updated_at: datetime


# ============ API Response Models ============

class ErrorDetail(BaseModel):
    """Field-level error detail."""
    field: str
    message: str


class ErrorInfo(BaseModel):
    """Error information."""
    code: str
    message: str
    details: list[ErrorDetail] | None = None


class ApiResponse(BaseModel):
    """Standard API response wrapper."""
    success: bool
    data: Any = None
    error: ErrorInfo | None = None
    timestamp: datetime = Field(default_factory=datetime.utcnow)


class StudentListResponse(BaseModel):
    """Response for student list."""
    success: bool = True
    data: list[Student]
    timestamp: datetime = Field(default_factory=datetime.utcnow)


class StudentResponse(BaseModel):
    """Response for single student."""
    success: bool = True
    data: Student
    timestamp: datetime = Field(default_factory=datetime.utcnow)


class AttendanceListResponse(BaseModel):
    """Response for attendance list."""
    success: bool = True
    data: list[Attendance]
    timestamp: datetime = Field(default_factory=datetime.utcnow)


class AttendanceResponse(BaseModel):
    """Response for single attendance."""
    success: bool = True
    data: Attendance
    timestamp: datetime = Field(default_factory=datetime.utcnow)
