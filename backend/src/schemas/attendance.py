from pydantic import BaseModel
from typing import Literal
from datetime import date, datetime
from enum import Enum


class AttendanceStatus(str, Enum):
    PRESENT = "present"
    ABSENT = "absent"
    LATE = "late"
    HALF_DAY = "half_day"
    LEAVE = "leave"
    HOLIDAY = "holiday"


class AttendanceEntry(BaseModel):
    student_id: str
    status: AttendanceStatus
    remarks: str | None = None


class AttendanceCreate(BaseModel):
    class_id: str
    section: str
    subject_id: str
    date: date
    entries: list[AttendanceEntry]
    is_draft: bool = False


class AttendanceOut(BaseModel):
    id: str
    class_id: str
    class_name: str
    section: str
    subject_id: str
    subject_name: str
    date: date
    entries: list[AttendanceEntry]
    submitted_by: str
    submitted_by_name: str
    submitted_at: datetime
    is_locked: bool


class AttendanceAudit(BaseModel):
    id: str
    attendance_id: str
    student_id: str
    old_status: str
    new_status: str
    changed_by: str
    changed_at: datetime


class AttendanceHistoryItem(BaseModel):
    date: date
    status: AttendanceStatus
    subject_name: str
    remarks: str | None = None
