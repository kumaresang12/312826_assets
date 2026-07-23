from pydantic import BaseModel
from typing import Literal, Optional
from datetime import date as date_type, datetime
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
    remarks: Optional[str] = None


class AttendanceCreate(BaseModel):
    class_id: str
    section: str
    subject_id: str
    date: date_type
    entries: list[AttendanceEntry]
    is_draft: bool = False


class AttendanceUpdate(BaseModel):
    entries: Optional[list[AttendanceEntry]] = None
    is_draft: Optional[bool] = None


class AttendanceOut(BaseModel):
    id: str
    class_id: str
    class_name: str
    section: str
    subject_id: str
    subject_name: str
    date: date_type
    entries: list[AttendanceEntry]
    submitted_by: str
    submitted_by_name: str
    submitted_at: datetime
    is_locked: bool
    is_draft: bool


class AttendanceAudit(BaseModel):
    id: str
    attendance_id: str
    student_id: str
    student_name: str
    old_status: str
    new_status: str
    changed_by: str
    changed_by_name: str
    changed_at: datetime


class AttendanceQuery(BaseModel):
    class_id: Optional[str] = None
    section: Optional[str] = None
    subject_id: Optional[str] = None
    date: Optional[date_type] = None
    start_date: Optional[date_type] = None
    end_date: Optional[date_type] = None
    student_id: Optional[str] = None
