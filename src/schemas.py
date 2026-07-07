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

# User Schemas
class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    username: str = Field(max_length=50)
    role: Literal['teacher', 'admin']
    created_at: datetime
    updated_at: datetime

class LoginRequest(BaseModel):
    username: str = Field(max_length=50)
    password: str = Field(max_length=100)

class LoginResponse(BaseModel):
    token: str
    user: UserResponse

# Student Schemas
class StudentBase(BaseModel):
    student_id: str = Field(max_length=20)
    name: str = Field(max_length=100)
    class_section: str = Field(max_length=20)
    email: Optional[str] = Field(None, max_length=100)
    phone: Optional[str] = Field(None, max_length=15)
    is_active: bool = True

class StudentRequest(StudentBase):
    pass

class StudentUpdate(BaseModel):
    student_id: Optional[str] = Field(None, max_length=20)
    name: Optional[str] = Field(None, max_length=100)
    class_section: Optional[str] = Field(None, max_length=20)
    email: Optional[str] = Field(None, max_length=100)
    phone: Optional[str] = Field(None, max_length=15)
    is_active: Optional[bool] = None

class StudentResponse(StudentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

class StudentsListResponse(BaseModel):
    data: List[StudentResponse]
    total: int = Field(ge=0)
    page: int = Field(ge=1)
    page_size: int = Field(ge=1)

# Attendance Schemas
class AttendanceRequest(BaseModel):
    student_id: str
    status: Literal['present', 'absent', 'late']
    notes: Optional[str] = Field(None, max_length=500)

class AttendanceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    student_name: str = Field(max_length=100)
    student_class_section: Optional[str] = Field(None, max_length=20)
    attendance_date: date
    status: Literal['present', 'absent', 'late']
    marked_by: str
    marked_at: datetime
    notes: Optional[str] = Field(None, max_length=500)

class AttendanceMarkRequest(BaseModel):
    attendance_date: date
    records: List[AttendanceRequest]

# Attendance Summary Schema
class AttendanceSummaryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    student_id: str
    student_name: str = Field(max_length=100)
    class_section: str = Field(max_length=20)
    total_days: int = Field(ge=0)
    present_days: int = Field(ge=0)
    absent_days: int = Field(ge=0)
    late_days: int = Field(ge=0)
    attendance_rate: float = Field(ge=0, le=100)