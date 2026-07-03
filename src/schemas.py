from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime, date, time

# Error Response Schema
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# Student Schemas
class StudentBase(BaseModel):
    school_id: str
    student_number: str = Field(max_length=20)
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    grade_level: str = Field(max_length=10)
    email: Optional[str] = Field(None, max_length=255)
    phone: Optional[str] = Field(None, max_length=20)
    parent_email: Optional[str] = Field(None, max_length=255)
    parent_phone: Optional[str] = Field(None, max_length=20)
    status: Literal['active', 'inactive'] = 'active'

class StudentCreate(StudentBase):
    pass

class StudentUpdate(BaseModel):
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    grade_level: Optional[str] = Field(None, max_length=10)
    email: Optional[str] = Field(None, max_length=255)
    phone: Optional[str] = Field(None, max_length=20)
    parent_email: Optional[str] = Field(None, max_length=255)
    parent_phone: Optional[str] = Field(None, max_length=20)
    status: Optional[Literal['active', 'inactive']] = None

class StudentResponse(StudentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

# Attendance Record Schemas
class AttendanceRecordBase(BaseModel):
    student_id: str
    date: date
    status: Literal['present', 'absent', 'tardy', 'excused']
    check_in_time: Optional[time] = None
    notes: Optional[str] = Field(None, max_length=500)

class AttendanceRecordCreate(AttendanceRecordBase):
    pass

class AttendanceRecordUpdate(BaseModel):
    status: Optional[Literal['present', 'absent', 'tardy', 'excused']] = None
    check_in_time: Optional[time] = None
    notes: Optional[str] = Field(None, max_length=500)

class AttendanceRecordResponse(AttendanceRecordBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

# Attendance Dispute Schemas
class AttendanceDisputeBase(BaseModel):
    attendance_record_id: str
    student_id: str
    dispute_reason: str = Field(max_length=1000)
    requested_status: Optional[Literal['present', 'absent', 'tardy', 'excused']] = None
    status: Literal['pending', 'approved', 'rejected'] = 'pending'
    resolution_notes: Optional[str] = Field(None, max_length=1000)
    resolved_at: Optional[datetime] = None
    resolved_by: Optional[str] = Field(None, max_length=100)

class AttendanceDisputeCreate(BaseModel):
    attendance_record_id: str
    student_id: str
    dispute_reason: str = Field(max_length=1000)
    requested_status: Optional[Literal['present', 'absent', 'tardy', 'excused']] = None

class AttendanceDisputeUpdate(BaseModel):
    status: Optional[Literal['approved', 'rejected']] = None
    resolution_notes: Optional[str] = Field(None, max_length=1000)
    resolved_by: Optional[str] = Field(None, max_length=100)

class AttendanceDisputeResponse(AttendanceDisputeBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

# Notification Schemas
class NotificationBase(BaseModel):
    student_id: str
    type: Literal['absence_alert', 'tardy_alert', 'attendance_summary']
    channel: Literal['email', 'sms']
    recipient: str = Field(max_length=200)
    subject: Optional[str] = Field(None, max_length=200)
    message: str = Field(max_length=2000)
    status: Literal['pending', 'sent', 'failed', 'delivered'] = 'pending'
    sent_at: Optional[datetime] = None
    delivered_at: Optional[datetime] = None
    error_message: Optional[str] = Field(None, max_length=500)

class NotificationResponse(NotificationBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

# Notification Preferences Schemas
class NotificationPreferencesBase(BaseModel):
    student_id: str
    absence_alerts_enabled: bool = True
    absence_alert_channel: Literal['email', 'sms', 'both'] = 'both'
    tardy_alerts_enabled: bool = True
    tardy_alert_channel: Literal['email', 'sms', 'both'] = 'sms'
    weekly_summary_enabled: bool = True
    weekly_summary_channel: Literal['email', 'sms'] = 'email'

class NotificationPreferencesUpdate(BaseModel):
    absence_alerts_enabled: Optional[bool] = None
    absence_alert_channel: Optional[Literal['email', 'sms', 'both']] = None
    tardy_alerts_enabled: Optional[bool] = None
    tardy_alert_channel: Optional[Literal['email', 'sms', 'both']] = None
    weekly_summary_enabled: Optional[bool] = None
    weekly_summary_channel: Optional[Literal['email', 'sms']] = None

class NotificationPreferencesResponse(NotificationPreferencesBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

# Paginated Response Schemas
class StudentListResponse(BaseModel):
    students: List[StudentResponse]
    total: int
    page: int
    page_size: int

class AttendanceListResponse(BaseModel):
    attendance: List[AttendanceRecordResponse]
    total: int
    page: int
    page_size: int

class AttendanceRecordListResponse(BaseModel):
    records: List[AttendanceRecordResponse]
    total: int
    page: int
    page_size: int

class DisputeListResponse(BaseModel):
    disputes: List[AttendanceDisputeResponse]
    total: int
    page: int
    page_size: int

class NotificationListResponse(BaseModel):
    notifications: List[NotificationResponse]
    total: int
    page: int
    page_size: int