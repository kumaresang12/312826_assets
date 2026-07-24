from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime, date

# Auth Schemas
class LoginRequest(BaseModel):
    email: str = Field(..., format="email")
    password: str = Field(..., min_length=6)

class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    name: str
    role: Literal["parent", "teacher", "admin"]

class LoginResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    token: str
    user: UserResponse

# Student Schemas
class StudentCreateRequest(BaseModel):
    first_name: str = Field(..., max_length=50)
    last_name: str = Field(..., max_length=50)
    student_id: str = Field(..., max_length=20)
    class_id: str
    date_of_birth: Optional[date] = None
    parent_email: Optional[str] = Field(None, format="email")
    phone: Optional[str] = Field(None, max_length=15)

class StudentUpdateRequest(BaseModel):
    first_name: Optional[str] = Field(None, max_length=50)
    last_name: Optional[str] = Field(None, max_length=50)
    class_id: Optional[str] = None
    date_of_birth: Optional[date] = None
    parent_email: Optional[str] = Field(None, format="email")
    phone: Optional[str] = Field(None, max_length=15)

class StudentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    first_name: str
    last_name: str
    student_id: str
    class_id: str
    class_name: Optional[str] = None
    date_of_birth: Optional[date] = None
    parent_email: Optional[str] = None
    phone: Optional[str] = None
    attendance_percentage: Optional[float] = None
    created_at: datetime
    updated_at: datetime

# Attendance Schemas
class AttendanceCreateRequest(BaseModel):
    student_id: str
    class_id: str
    date: date
    status: Literal["present", "absent", "late", "excused"]
    notes: Optional[str] = Field(None, max_length=500)

class AttendanceUpdateRequest(BaseModel):
    status: Optional[Literal["present", "absent", "late", "excused"]] = None
    notes: Optional[str] = Field(None, max_length=500)

class AttendanceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    student_name: Optional[str] = None
    class_id: str
    class_name: Optional[str] = None
    date: date
    status: Literal["present", "absent", "late", "excused"]
    notes: Optional[str] = None
    marked_by: Optional[str] = None
    created_at: datetime
    updated_at: datetime

class BulkAttendanceRecord(BaseModel):
    student_id: str
    status: Literal["present", "absent", "late", "excused"]
    notes: Optional[str] = Field(None, max_length=500)

class BulkAttendanceRequest(BaseModel):
    class_id: str
    date: date
    attendance_records: List[BulkAttendanceRecord]

class BulkAttendanceError(BaseModel):
    student_id: str
    error: str

class BulkAttendanceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    success_count: int
    error_count: int
    errors: List[BulkAttendanceError]

# Absence Request Schemas
class AbsenceRequestCreateRequest(BaseModel):
    student_id: str
    date_from: date
    date_to: date
    reason: str = Field(..., max_length=500)
    document_url: Optional[str] = None

class AbsenceRequestUpdateRequest(BaseModel):
    status: Optional[Literal["pending", "approved", "rejected"]] = None
    admin_notes: Optional[str] = Field(None, max_length=500)

class AbsenceRequestResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    student_name: Optional[str] = None
    date_from: date
    date_to: date
    reason: str
    document_url: Optional[str] = None
    status: Literal["pending", "approved", "rejected"]
    admin_notes: Optional[str] = None
    submitted_by: Optional[str] = None
    created_at: datetime
    updated_at: datetime

# Class Schemas
class ClassResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    grade: str
    teacher_id: str
    teacher_name: Optional[str] = None
    student_count: Optional[int] = None
    created_at: datetime

# Report Schemas
class AttendanceSummaryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_days: int
    present_days: int
    absent_days: int
    late_days: int
    excused_days: int
    attendance_percentage: float
    period_from: date
    period_to: date

# List Response Schemas
class PaginationInfo(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    page: int
    page_size: int
    total_items: int
    total_pages: int

class StudentsListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    students: List[StudentResponse]
    pagination: PaginationInfo

class AttendanceListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    attendance: List[AttendanceResponse]
    pagination: PaginationInfo

class AbsenceRequestListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    absence_requests: List[AbsenceRequestResponse]
    pagination: PaginationInfo

class ClassListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    classes: List[ClassResponse]
    pagination: PaginationInfo

# Error Response Schema
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None