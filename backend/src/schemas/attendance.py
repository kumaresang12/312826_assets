from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
from enum import Enum


class AttendanceStatus(str, Enum):
    PRESENT = "PRESENT"
    ABSENT = "ABSENT"
    LATE = "LATE"
    HALF_DAY = "HALF_DAY"
    LEAVE = "LEAVE"
    HOLIDAY = "HOLIDAY"


class AttendanceRecordCreate(BaseModel):
    student_id: str
    status: AttendanceStatus
    remarks: Optional[str] = None


class AttendanceSubmit(BaseModel):
    class_id: str
    section_id: str
    subject_id: Optional[str] = None
    date: str
    records: List[AttendanceRecordCreate]
    is_draft: bool = False


class AttendanceUpdate(BaseModel):
    status: Optional[AttendanceStatus] = None
    remarks: Optional[str] = None


class AttendanceResponse(BaseModel):
    id: str
    student_id: str
    student_name: str
    class_id: str
    section_id: str
    subject_id: Optional[str] = None
    date: str
    status: AttendanceStatus
    marked_by: str
    marked_at: datetime
    remarks: Optional[str] = None
    is_locked: bool = False
    is_draft: bool = False
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class AttendanceAuditResponse(BaseModel):
    id: str
    attendance_id: str
    previous_status: Optional[AttendanceStatus] = None
    new_status: AttendanceStatus
    changed_by: str
    changed_at: datetime
    reason: Optional[str] = None

    class Config:
        from_attributes = True


class AttendanceDraft(BaseModel):
    class_id: str
    section_id: str
    subject_id: Optional[str] = None
    date: str
    records: List[AttendanceRecordCreate]
    created_at: datetime
    updated_at: datetime
