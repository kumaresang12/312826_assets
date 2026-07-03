from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal
from datetime import datetime, date

# Error Response Schema
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None

# Student Schemas
class StudentBase(BaseModel):
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    student_number: str = Field(..., max_length=20)
    grade: str = Field(..., max_length=10)
    school_id: str
    email: Optional[str] = Field(None, max_length=255)
    phone: Optional[str] = Field(None, max_length=20)
    emergency_contact_name: Optional[str] = Field(None, max_length=100)
    emergency_contact_phone: Optional[str] = Field(None, max_length=20)
    emergency_contact_email: Optional[str] = Field(None, max_length=255)
    status: Literal["active", "inactive"] = "active"

class StudentRequest(StudentBase):
    pass

class StudentUpdate(BaseModel):
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    student_number: Optional[str] = Field(None, max_length=20)
    grade: Optional[str] = Field(None, max_length=10)
    school_id: Optional[str] = None
    email: Optional[str] = Field(None, max_length=255)
    phone: Optional[str] = Field(None, max_length=20)
    emergency_contact_name: Optional[str] = Field(None, max_length=100)
    emergency_contact_phone: Optional[str] = Field(None, max_length=20)
    emergency_contact_email: Optional[str] = Field(None, max_length=255)
    status: Optional[Literal["active", "inactive"]] = None

class StudentResponse(StudentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

# Attendance Schemas
class AttendanceBase(BaseModel):
    student_id: str
    date: date
    status: Literal["present", "absent", "tardy", "excused"]
    period: Optional[str] = Field(None, max_length=20)
    notes: Optional[str] = Field(None, max_length=500)
    recorded_by: Optional[str] = Field(None, max_length=100)

class AttendanceRequest(AttendanceBase):
    pass

class AttendanceUpdate(BaseModel):
    student_id: Optional[str] = None
    date: Optional[date] = None
    status: Optional[Literal["present", "absent", "tardy", "excused"]] = None
    period: Optional[str] = Field(None, max_length=20)
    notes: Optional[str] = Field(None, max_length=500)
    recorded_by: Optional[str] = Field(None, max_length=100)

class AttendanceResponse(AttendanceBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

# Dispute Schemas
class DisputeBase(BaseModel):
    attendance_id: str
    student_id: str
    reason: str = Field(..., max_length=1000)
    evidence_description: Optional[str] = Field(None, max_length=1000)

class DisputeRequest(DisputeBase):
    pass

class DisputeResponse(DisputeBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal["pending", "approved", "rejected", "closed"]
    resolution_notes: Optional[str] = Field(None, max_length=500)
    resolved_by: Optional[str] = Field(None, max_length=100)
    resolved_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

class DisputeStatusUpdate(BaseModel):
    status: Literal["pending", "approved", "rejected", "closed"]
    resolution_notes: str = Field(..., max_length=500)

# Notification Preference Schemas
class NotificationPreferenceBase(BaseModel):
    student_id: str
    notification_type: Literal["absence_alert", "tardy_alert", "attendance_confirmation", "weekly_summary"]
    channel: Literal["sms", "email", "both"]
    enabled: bool
    quiet_hours_start: Optional[str] = Field(None, pattern=r"^([01]?[0-9]|2[0-3]):[0-5][0-9]$")
    quiet_hours_end: Optional[str] = Field(None, pattern=r"^([01]?[0-9]|2[0-3]):[0-5][0-9]$")
    delay_minutes: Optional[int] = Field(None, ge=0, le=60)

class NotificationPreferenceRequest(NotificationPreferenceBase):
    pass

class NotificationPreferenceUpdate(BaseModel):
    student_id: Optional[str] = None
    notification_type: Optional[Literal["absence_alert", "tardy_alert", "attendance_confirmation", "weekly_summary"]] = None
    channel: Optional[Literal["sms", "email", "both"]] = None
    enabled: Optional[bool] = None
    quiet_hours_start: Optional[str] = Field(None, pattern=r"^([01]?[0-9]|2[0-3]):[0-5][0-9]$")
    quiet_hours_end: Optional[str] = Field(None, pattern=r"^([01]?[0-9]|2[0-3]):[0-5][0-9]$")
    delay_minutes: Optional[int] = Field(None, ge=0, le=60)

class NotificationPreferenceResponse(NotificationPreferenceBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

# Paginated Response Schemas
class StudentsListResponse(BaseModel):
    students: List[StudentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int

class AttendanceListResponse(BaseModel):
    attendance: List[AttendanceResponse]
    total: int
    page: int
    page_size: int
    total_pages: int

class DisputesListResponse(BaseModel):
    disputes: List[DisputeResponse]
    total: int
    page: int
    page_size: int
    total_pages: int

class NotificationPreferencesListResponse(BaseModel):
    preferences: List[NotificationPreferenceResponse]
    total: int
    page: int
    page_size: int
    total_pages: int