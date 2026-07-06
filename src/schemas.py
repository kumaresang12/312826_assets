from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime, date

# Error Response Schema
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# Auth Schemas
class LoginRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    student_id: str = Field(..., max_length=20)
    password: str = Field(..., max_length=100)

class LoginResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    token: str
    student: "StudentResponse"

# Student Schemas
class StudentBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    student_id: str = Field(..., max_length=20)
    first_name: str = Field(..., max_length=50)
    last_name: str = Field(..., max_length=50)
    email: str = Field(..., max_length=100)
    phone: Optional[str] = Field(None, max_length=20)
    grade: Optional[str] = Field(None, max_length=10)

class StudentCreateRequest(StudentBase):
    password: str = Field(..., min_length=8, max_length=100)

class StudentUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: Optional[str] = Field(None, max_length=50)
    last_name: Optional[str] = Field(None, max_length=50)
    email: Optional[str] = Field(None, max_length=100)
    phone: Optional[str] = Field(None, max_length=20)
    grade: Optional[str] = Field(None, max_length=10)
    status: Optional[Literal['active', 'inactive']] = None

class StudentResponse(StudentBase):
    id: str
    status: Literal['active', 'inactive']
    created_at: datetime
    updated_at: datetime

# Checkin Schemas
class CheckinCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    student_id: str
    location: Optional[str] = Field(None, max_length=100)

class CheckinResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    student_name: str
    checkin_time: datetime
    checkout_time: Optional[datetime] = None
    location: Optional[str] = None
    status: Literal['checked_in', 'checked_out']
    duration_minutes: Optional[int] = None
    created_at: datetime
    updated_at: datetime

# Paginated Response Schemas
class StudentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    data: List[StudentResponse]
    total: int
    page: int
    page_size: int

class CheckinListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    data: List[CheckinResponse]
    total: int
    page: int
    page_size: int

# Dashboard Schemas
class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    current_checked_in: int = Field(..., ge=0)
    total_today: int = Field(..., ge=0)
    total_students: int = Field(..., ge=0)
    average_session_duration: Optional[int] = Field(None, ge=0)

class CurrentStatusItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    student: StudentResponse
    checkin_time: datetime
    duration_minutes: int = Field(..., ge=0)

class CurrentStatusResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    __root__: List[CurrentStatusItem]