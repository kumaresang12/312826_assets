"""Attendance schemas."""

from pydantic import BaseModel
from enum import Enum
from datetime import date, datetime


class AttendanceStatus(str, Enum):
    """Attendance status options."""

    PRESENT = "present"
    ABSENT = "absent"
    LATE = "late"
    HALF_DAY = "half_day"
    LEAVE = "leave"
    HOLIDAY = "holiday"


class AttendanceEntry(BaseModel):
    """Single student's attendance entry."""

    student_id: str
    status: AttendanceStatus
    remarks: str | None = None


class AttendanceCreate(BaseModel):
    """Schema for creating/submitting attendance."""

    class_id: str
    section: str
    subject_id: str
    date: date
    entries: list[AttendanceEntry]
    is_draft: bool = False


class AttendanceUpdate(BaseModel):
    """Schema for updating attendance."""

    entries: list[AttendanceEntry]


class AttendanceOut(BaseModel):
    """Schema for attendance output."""

    id: str
    class_id: str
    class_name: str
    section: str
    subject_id: str
    subject_name: str
    date: str
    entries: list[AttendanceEntry]
    submitted_by: str
    submitted_by_name: str | None = None
    submitted_at: str
    is_locked: bool
    is_draft: bool = False


class AttendanceAudit(BaseModel):
    """Schema for attendance audit trail."""

    id: str
    attendance_id: str
    student_id: str
    student_name: str | None = None
    old_status: str
    new_status: str
    changed_by: str
    changed_by_name: str | None = None
    changed_at: str


class AttendanceHistoryQuery(BaseModel):
    """Query params for attendance history."""

    class_id: str | None = None
    section: str | None = None
    subject_id: str | None = None
    start_date: date | None = None
    end_date: date | None = None
    student_id: str | None = None
