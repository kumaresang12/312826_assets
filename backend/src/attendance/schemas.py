"""Attendance schemas for request/response models."""

from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import date, datetime
from enum import Enum


class AttendanceStatus(str, Enum):
    PRESENT = "present"
    ABSENT = "absent"
    LATE = "late"
    HALF_DAY = "half_day"
    LEAVE = "leave"
    HOLIDAY = "holiday"


class AttendanceMarkRequest(BaseModel):
    student_id: str
    date: date
    status: AttendanceStatus
    subject_id: Optional[str] = None
    arrival_time: Optional[str] = None  # "HH:MM"
    remarks: Optional[str] = None


class AttendanceRecordInput(BaseModel):
    student_id: str
    status: AttendanceStatus
    arrival_time: Optional[str] = None
    remarks: Optional[str] = None


class BulkAttendanceRequest(BaseModel):
    class_id: str
    section_id: str
    date: date
    subject_id: Optional[str] = None
    records: List[AttendanceRecordInput]


class AttendanceDraftRequest(BaseModel):
    class_id: str
    section_id: str
    date: date
    subject_id: Optional[str] = None
    records: List[AttendanceRecordInput]


class AttendanceSubmitRequest(BaseModel):
    class_id: str
    section_id: str
    date: date
    subject_id: Optional[str] = None


class AttendanceEditRequest(BaseModel):
    status: AttendanceStatus
    reason: str = Field(min_length=10)
    arrival_time: Optional[str] = None
    remarks: Optional[str] = None


class AttendanceResponse(BaseModel):
    id: str
    student_id: str
    student_name: str
    roll_number: str
    date: date
    status: AttendanceStatus
    subject_id: Optional[str]
    subject_name: Optional[str]
    arrival_time: Optional[str]
    remarks: Optional[str]
    is_draft: bool
    is_locked: bool
    marked_by: str
    marked_by_name: str
    submitted_at: Optional[datetime]
    created_at: datetime
    updated_at: datetime


class ClassAttendanceResponse(BaseModel):
    class_id: str
    section_id: str
    date: date
    subject_id: Optional[str]
    total_students: int
    present_count: int
    absent_count: int
    late_count: int
    leave_count: int
    is_draft: bool
    is_locked: bool
    records: List[AttendanceResponse]


class StudentAttendanceSummary(BaseModel):
    student_id: str
    student_name: str
    total_days: int
    present_days: int
    absent_days: int
    late_days: int
    leave_days: int
    attendance_percentage: float
    is_below_threshold: bool


class SubjectAttendanceSummary(BaseModel):
    subject_id: str
    subject_name: str
    total_periods: int
    present_count: int
    absent_count: int
    attendance_percentage: float


class AttendanceAuditLogResponse(BaseModel):
    id: str
    attendance_id: str
    changed_by: str
    changed_by_name: str
    previous_status: AttendanceStatus
    new_status: AttendanceStatus
    reason: str
    changed_at: datetime
