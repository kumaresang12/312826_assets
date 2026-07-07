from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal
from datetime import datetime, date

# Error Response Schema
class ErrorResponse(BaseModel):
    status_code: int = Field(example=422)
    error_type: str = Field(example="validation_error")
    message: str = Field(example="Invalid input")
    details: Optional[dict] = None

# Attendance Schemas
class AttendanceCheckinRequest(BaseModel):
    student_id: str = Field(description="UUID format")
    class_id: str = Field(description="UUID format")
    method: Literal["qr_code", "biometric"]
    qr_token: Optional[str] = Field(None, max_length=256)
    biometric_data: Optional[str] = Field(None, max_length=1024)
    location: Optional[str] = Field(None, max_length=100)
    device_info: Optional[str] = Field(None, max_length=500)

class AttendanceRecordRequest(BaseModel):
    status: Literal["present", "absent", "late"]
    notes: Optional[str] = Field(None, max_length=500)

class AttendanceRecordResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    student_id: str
    class_id: str
    status: Literal["present", "absent", "late"]
    method: Literal["qr_code", "biometric", "manual"]
    location: Optional[str] = None
    device_info: Optional[str] = None
    notes: Optional[str] = None
    checked_in_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

# Student Schemas
class StudentRequest(BaseModel):
    first_name: str = Field(max_length=50)
    last_name: str = Field(max_length=50)
    email: str = Field(max_length=100, description="Email format")
    student_number: str = Field(max_length=20)
    phone: Optional[str] = Field(None, max_length=20)
    status: Literal["active", "inactive", "graduated"] = "active"

class StudentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    first_name: str
    last_name: str
    email: str
    student_number: str
    phone: Optional[str] = None
    status: Literal["active", "inactive", "graduated"]
    created_at: datetime
    updated_at: datetime

# Class Schemas
class ClassRequest(BaseModel):
    name: str = Field(max_length=100)
    course_code: str = Field(max_length=20)
    instructor_id: str = Field(description="UUID format")
    start_time: datetime
    end_time: datetime
    location: str = Field(max_length=100)
    max_capacity: Optional[int] = Field(None, ge=1)
    status: Literal["active", "completed", "cancelled"] = "active"

class ClassResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    name: str
    course_code: str
    instructor_id: str
    start_time: datetime
    end_time: datetime
    location: str
    max_capacity: Optional[int] = None
    enrolled_count: int = 0
    status: Literal["active", "completed", "cancelled"]
    created_at: datetime
    updated_at: datetime

# QR Code Response Schema
class QRCodeResponse(BaseModel):
    qr_token: str
    expires_at: datetime
    qr_code_url: str

# Report Schemas
class AttendanceSummary(BaseModel):
    total_sessions: int
    present_count: int
    absent_count: int
    late_count: int
    attendance_rate: float

class DailyBreakdown(BaseModel):
    date: date
    present: int
    absent: int
    late: int

class AttendanceReportResponse(BaseModel):
    summary: AttendanceSummary
    daily_breakdown: List[DailyBreakdown]

# Paginated Response Schemas
class AttendanceRecordsResponse(BaseModel):
    records: List[AttendanceRecordResponse]
    total: int
    page: int
    page_size: int

class StudentsResponse(BaseModel):
    students: List[StudentResponse]
    total: int
    page: int
    page_size: int

class ClassesResponse(BaseModel):
    classes: List[ClassResponse]
    total: int
    page: int
    page_size: int