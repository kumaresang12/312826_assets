from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime, date

# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None

# Pagination
class PaginationInfo(BaseModel):
    page: int
    page_size: int
    total_items: int
    total_pages: int

# User schemas
class UserBase(BaseModel):
    email: str = Field(..., max_length=255)
    first_name: str = Field(..., max_length=50)
    last_name: str = Field(..., max_length=50)
    role: Literal["Admin", "Teacher", "Viewer"]

class UserCreate(UserBase):
    password: str = Field(..., min_length=6)
    is_active: bool = True

class UserUpdate(BaseModel):
    email: Optional[str] = Field(None, max_length=255)
    first_name: Optional[str] = Field(None, max_length=50)
    last_name: Optional[str] = Field(None, max_length=50)
    role: Optional[Literal["Admin", "Teacher", "Viewer"]] = None
    is_active: Optional[bool] = None

class UserResponse(UserBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    is_active: bool
    created_at: datetime
    updated_at: datetime

class UserListResponse(BaseModel):
    users: List[UserResponse]
    pagination: PaginationInfo

# Auth schemas
class LoginRequest(BaseModel):
    email: str
    password: str = Field(..., min_length=6)

class AuthResponse(BaseModel):
    user: UserResponse
    token: str

# Class schemas
class ClassBase(BaseModel):
    name: str = Field(..., max_length=100)
    grade: str = Field(..., max_length=20)
    section: str = Field(..., max_length=10)
    teacher_id: str

class ClassCreate(ClassBase):
    pass

class ClassUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    grade: Optional[str] = Field(None, max_length=20)
    section: Optional[str] = Field(None, max_length=10)
    teacher_id: Optional[str] = None

class ClassResponse(ClassBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    teacher_name: Optional[str] = None
    student_count: int = 0
    created_at: datetime
    updated_at: datetime

class ClassListResponse(BaseModel):
    classes: List[ClassResponse]
    pagination: PaginationInfo

# Student schemas
class StudentBase(BaseModel):
    student_id: str = Field(..., max_length=20)
    first_name: str = Field(..., max_length=50)
    last_name: str = Field(..., max_length=50)
    class_id: str
    roll_number: str = Field(..., max_length=20)
    email: Optional[str] = Field(None, max_length=255)
    phone: Optional[str] = Field(None, max_length=20)

class StudentCreate(StudentBase):
    is_active: bool = True

class StudentUpdate(BaseModel):
    first_name: Optional[str] = Field(None, max_length=50)
    last_name: Optional[str] = Field(None, max_length=50)
    class_id: Optional[str] = None
    roll_number: Optional[str] = Field(None, max_length=20)
    email: Optional[str] = Field(None, max_length=255)
    phone: Optional[str] = Field(None, max_length=20)
    is_active: Optional[bool] = None

class StudentResponse(StudentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    class_name: Optional[str] = None
    is_active: bool
    attendance_percentage: Optional[float] = None
    created_at: datetime
    updated_at: datetime

class StudentListResponse(BaseModel):
    students: List[StudentResponse]
    pagination: PaginationInfo

# Attendance schemas
class AttendanceBase(BaseModel):
    student_id: str
    class_id: str
    date: date
    status: Literal["Present", "Absent", "Leave", "Sick Leave", "Half-day"]
    marked_by: str

class AttendanceCreate(AttendanceBase):
    remarks: Optional[str] = Field(None, max_length=500)

class AttendanceUpdate(BaseModel):
    status: Optional[Literal["Present", "Absent", "Leave", "Sick Leave", "Half-day"]] = None
    remarks: Optional[str] = Field(None, max_length=500)

class AttendanceResponse(AttendanceBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_name: Optional[str] = None
    class_name: Optional[str] = None
    remarks: Optional[str] = None
    marked_by_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime

class AttendanceListResponse(BaseModel):
    attendance_records: List[AttendanceResponse]
    pagination: PaginationInfo

# Bulk upload schema
class BulkUploadResponse(BaseModel):
    job_id: str
    status: Literal["processing", "completed", "failed"]
    total_records: int
    valid_records: int
    invalid_records: int
    error_details: Optional[List[dict]] = None

# Dashboard schemas
class DashboardStatsResponse(BaseModel):
    total_students: int
    total_classes: int
    today_attendance_rate: float
    pending_uploads: int
    recent_activity: List[dict]

# Reports schemas
class ClassSummary(BaseModel):
    class_id: str
    class_name: str
    total_students: int
    average_attendance: float

class DateRange(BaseModel):
    start_date: date
    end_date: date

class AttendanceSummaryResponse(BaseModel):
    class_summaries: List[ClassSummary]
    date_range: DateRange
    total_working_days: int