from datetime import datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict, EmailStr


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Login Schemas
class LoginRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: EmailStr = Field(..., max_length=255)
    password: str = Field(..., min_length=8, max_length=128)


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    first_name: str
    last_name: str
    role: Literal["student", "teacher", "administrator"]
    status: Literal["active", "inactive"]
    student_id: Optional[str] = None
    department: Optional[str] = None
    has_face_registered: bool
    created_at: datetime
    updated_at: datetime


class LoginResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


# User Schemas
class UserCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: EmailStr = Field(..., max_length=255)
    password: str = Field(..., min_length=8, max_length=128)
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    role: Literal["student", "teacher", "administrator"]
    student_id: Optional[str] = Field(default=None, max_length=50)
    department: Optional[str] = Field(default=None, max_length=100)


class UserUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    status: Optional[Literal["active", "inactive"]] = None
    department: Optional[str] = Field(default=None, max_length=100)


class UserListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[UserResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Session Schemas
class SessionCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=500)
    teacher_id: str
    geofence_id: str
    scheduled_start: datetime
    scheduled_end: datetime
    late_threshold_minutes: int = Field(default=15, ge=1, le=60)


class SessionUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=500)
    status: Optional[Literal["scheduled", "active", "completed", "cancelled"]] = None
    scheduled_start: Optional[datetime] = None
    scheduled_end: Optional[datetime] = None
    late_threshold_minutes: Optional[int] = Field(default=None, ge=1, le=60)


class SessionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    teacher_id: str
    teacher_name: str
    geofence_id: str
    geofence_name: str
    status: Literal["scheduled", "active", "completed", "cancelled"]
    scheduled_start: datetime
    scheduled_end: datetime
    late_threshold_minutes: int
    attendance_count: int
    created_at: datetime
    updated_at: datetime


class SessionListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[SessionResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Attendance Schemas
class AttendanceCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    session_id: str
    user_id: str
    status: Literal["present", "absent", "late", "excused"]
    verification_method: Literal["facial", "manual", "geofence"]
    face_confidence_score: Optional[float] = Field(default=None, ge=0, le=1)
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    notes: Optional[str] = Field(default=None, max_length=500)


class AttendanceUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Optional[Literal["present", "absent", "late", "excused"]] = None
    notes: Optional[str] = Field(default=None, max_length=500)


class AttendanceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    session_id: str
    session_name: str
    user_id: str
    user_name: str
    status: Literal["present", "absent", "late", "excused"]
    verification_method: Literal["facial", "manual", "geofence"]
    face_confidence_score: Optional[float] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    is_within_geofence: Optional[bool] = None
    notes: Optional[str] = None
    marked_at: datetime
    created_at: datetime
    updated_at: datetime


class AttendanceListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AttendanceResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Geofence Schemas
class GeofenceCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=500)
    latitude: float
    longitude: float
    radius_meters: int = Field(default=75, ge=10, le=1000)
    is_active: bool = True


class GeofenceUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=500)
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    radius_meters: Optional[int] = Field(default=None, ge=10, le=1000)
    is_active: Optional[bool] = None


class GeofenceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    latitude: float
    longitude: float
    radius_meters: int
    is_active: bool
    session_count: int
    created_at: datetime
    updated_at: datetime


class GeofenceListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[GeofenceResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Stats Schema
class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_sessions: int
    total_attendance_records: int
    attendance_rate: float
    present_count: int
    absent_count: int
    late_count: int
    excused_count: int
    facial_verifications: int
    manual_verifications: int
    geofence_verifications: int
    active_users: int
    active_geofences: int