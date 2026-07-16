from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime, date

# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# User schemas
class UserBase(BaseModel):
    email: str = Field(..., max_length=255)
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    phone: Optional[str] = Field(None, max_length=20)
    enrollment_id: Optional[str] = Field(None, max_length=50)
    department_id: Optional[str] = None
    role: Literal["admin", "teacher", "student", "department_head"]
    status: Literal["active", "inactive"] = "active"

class CreateUserRequest(UserBase):
    password: str = Field(..., min_length=8, max_length=255)

class UpdateUserRequest(BaseModel):
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    phone: Optional[str] = Field(None, max_length=20)
    enrollment_id: Optional[str] = Field(None, max_length=50)
    department_id: Optional[str] = None
    role: Optional[Literal["admin", "teacher", "student", "department_head"]] = None
    status: Optional[Literal["active", "inactive"]] = None

class UserResponse(UserBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

class UserListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    data: List[UserResponse]
    total: int
    page: int
    page_size: int

# Department schemas
class DepartmentBase(BaseModel):
    name: str = Field(..., max_length=100)
    code: str = Field(..., max_length=10)
    description: Optional[str] = Field(None, max_length=500)

class CreateDepartmentRequest(DepartmentBase):
    pass

class UpdateDepartmentRequest(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    code: Optional[str] = Field(None, max_length=10)
    description: Optional[str] = Field(None, max_length=500)

class DepartmentResponse(DepartmentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

class DepartmentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    data: List[DepartmentResponse]
    total: int
    page: int
    page_size: int

# Class schemas
class ClassBase(BaseModel):
    name: str = Field(..., max_length=100)
    code: str = Field(..., max_length=20)
    teacher_id: str
    capacity: Optional[int] = Field(None, ge=1, le=500)
    location: Optional[str] = Field(None, max_length=100)
    description: Optional[str] = Field(None, max_length=500)

class CreateClassRequest(ClassBase):
    department_id: str

class UpdateClassRequest(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    code: Optional[str] = Field(None, max_length=20)
    teacher_id: Optional[str] = None
    capacity: Optional[int] = Field(None, ge=1, le=500)
    location: Optional[str] = Field(None, max_length=100)
    description: Optional[str] = Field(None, max_length=500)
    status: Optional[Literal["active", "archived"]] = None

class ClassResponse(ClassBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    department_id: str
    status: Literal["active", "archived"]
    created_at: datetime
    updated_at: datetime

class ClassListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    data: List[ClassResponse]
    total: int
    page: int
    page_size: int

# Session schemas
class SessionBase(BaseModel):
    session_date: date
    start_time: str = Field(..., pattern=r"^([01]?[0-9]|2[0-3]):[0-5][0-9]$")
    end_time: str = Field(..., pattern=r"^([01]?[0-9]|2[0-3]):[0-5][0-9]$")
    location: Optional[str] = Field(None, max_length=100)
    latitude: Optional[float] = Field(None, ge=-90, le=90)
    longitude: Optional[float] = Field(None, ge=-180, le=180)
    geo_fence_radius: int = Field(50, ge=10, le=500)

class CreateSessionRequest(SessionBase):
    class_id: str

class UpdateSessionRequest(BaseModel):
    session_date: Optional[date] = None
    start_time: Optional[str] = Field(None, pattern=r"^([01]?[0-9]|2[0-3]):[0-5][0-9]$")
    end_time: Optional[str] = Field(None, pattern=r"^([01]?[0-9]|2[0-3]):[0-5][0-9]$")
    location: Optional[str] = Field(None, max_length=100)
    latitude: Optional[float] = Field(None, ge=-90, le=90)
    longitude: Optional[float] = Field(None, ge=-180, le=180)
    geo_fence_radius: Optional[int] = Field(None, ge=10, le=500)

class SessionResponse(SessionBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    class_id: str
    status: Literal["scheduled", "active", "completed", "cancelled"]
    qr_code_url: Optional[str] = None
    created_at: datetime
    updated_at: datetime

class SessionListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    data: List[SessionResponse]
    total: int
    page: int
    page_size: int

# Attendance schemas
class MarkAttendanceQRRequest(BaseModel):
    qr_code: str
    user_id: str

class MarkAttendanceGPSRequest(BaseModel):
    session_id: str
    user_id: str
    latitude: float
    longitude: float
    accuracy: float = Field(..., ge=0)

class MarkAttendanceManualRequest(BaseModel):
    session_id: str
    user_id: str
    status: Literal["present", "late", "absent", "excused_absent"]
    reason: Optional[str] = Field(None, max_length=500)

class AttendanceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    session_id: str
    user_id: str
    status: Literal["present", "late", "absent", "excused_absent"]
    marked_at: datetime
    method: Literal["qr", "gps", "manual"]
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    accuracy: Optional[float] = None
    reason: Optional[str] = None
    modified_at: Optional[datetime] = None
    modified_by: Optional[str] = None
    created_at: datetime

class AttendanceListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    data: List[AttendanceResponse]
    total: int
    page: int
    page_size: int

# QR Code Response
class QRCodeResponse(BaseModel):
    qr_code: str
    expires_at: datetime

# Report schemas
class AttendanceSummaryData(BaseModel):
    total_sessions: int
    present_count: int
    late_count: int
    absent_count: int
    excused_count: int
    attendance_rate: float = Field(..., ge=0, le=100)

class AttendanceSummaryResponse(BaseModel):
    summary: AttendanceSummaryData

class StudentAttendanceRecord(BaseModel):
    student: UserResponse
    attendance_records: List[AttendanceResponse]

class ClassAttendanceResponse(BaseModel):
    class_info: ClassResponse
    sessions: List[SessionResponse]
    students: List[StudentAttendanceRecord]