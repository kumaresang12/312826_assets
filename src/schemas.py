from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime, date

# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# Auth Schemas
class LoginRequest(BaseModel):
    email: str = Field(..., format="email")
    password: str

class AuthUser(BaseModel):
    id: str
    email: str = Field(..., format="email")
    role: Literal["teacher", "admin"]

class AuthResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    user: AuthUser
    role: Literal["teacher", "admin"]
    token: str

# Student Schemas
class StudentBase(BaseModel):
    student_id: str = Field(..., max_length=20)
    first_name: str = Field(..., max_length=50)
    last_name: str = Field(..., max_length=50)
    date_of_birth: date
    grade_level: str = Field(..., max_length=10)
    enrollment_status: Literal["active", "inactive"] = "active"

class StudentRequest(StudentBase):
    pass

class StudentResponse(StudentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

# Class Schemas
class ClassBase(BaseModel):
    class_code: str = Field(..., max_length=20)
    name: str = Field(..., max_length=100)
    grade_level: str = Field(..., max_length=10)
    teacher_id: str
    capacity: int = Field(30, ge=1, le=50)
    schedule: Optional[str] = Field(None, max_length=500)

class ClassRequest(ClassBase):
    pass

class ClassResponse(ClassBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    teacher_name: Optional[str] = None
    enrollment_count: int = 0
    created_at: datetime
    updated_at: datetime

# Teacher Schemas
class TeacherBase(BaseModel):
    email: str = Field(..., format="email")
    first_name: str = Field(..., max_length=50)
    last_name: str = Field(..., max_length=50)
    department: str = Field(..., max_length=100)
    qualification: Optional[str] = Field(None, max_length=200)

class TeacherRequest(TeacherBase):
    password: str = Field(..., min_length=12)

class TeacherResponse(TeacherBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    class_count: int = 0
    created_at: datetime
    updated_at: datetime

# Attendance Schemas
class AttendanceRecord(BaseModel):
    student_id: str
    status: Literal["present", "absent", "late", "excused"]
    notes: Optional[str] = Field(None, max_length=500)

class BulkAttendanceRequest(BaseModel):
    class_id: str
    attendance_date: date
    records: List[AttendanceRecord]

class AttendanceUpdateRequest(BaseModel):
    status: Literal["present", "absent", "late", "excused"]
    notes: Optional[str] = Field(None, max_length=500)

class AttendanceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    student_name: Optional[str] = None
    class_id: str
    class_name: Optional[str] = None
    attendance_date: date
    status: Literal["present", "absent", "late", "excused"]
    marked_by_name: Optional[str] = None
    marked_at: datetime
    edited_at: Optional[datetime] = None
    notes: Optional[str] = None
    can_edit: bool = False

# Export Schemas
class ExportRequest(BaseModel):
    class_id: Optional[str] = None
    student_id: Optional[str] = None
    date_from: date
    date_to: date
    status: Optional[Literal["present", "absent", "late", "excused"]] = None

# Dashboard Schemas
class TeacherClassSummary(BaseModel):
    class_id: str
    class_name: str
    student_count: int
    attendance_marked_today: bool
    last_attendance_date: Optional[date] = None

class TeacherDashboard(BaseModel):
    assigned_classes: List[TeacherClassSummary]
    recent_attendance: List[AttendanceResponse]

class AdminStats(BaseModel):
    total_students: int
    total_teachers: int
    total_classes: int
    attendance_rate_today: float

class ClassAttendanceSummary(BaseModel):
    class_id: str
    class_name: str
    present_count: int
    absent_count: int
    late_count: int
    excused_count: int

class AdminDashboard(BaseModel):
    stats: AdminStats
    attendance_summary: List[ClassAttendanceSummary]

# Pagination Response
class PaginatedStudentResponse(BaseModel):
    items: List[StudentResponse]
    total: int
    page: int
    page_size: int

class PaginatedClassResponse(BaseModel):
    items: List[ClassResponse]
    total: int
    page: int
    page_size: int

class PaginatedTeacherResponse(BaseModel):
    items: List[TeacherResponse]
    total: int
    page: int
    page_size: int

class PaginatedAttendanceResponse(BaseModel):
    items: List[AttendanceResponse]
    total: int
    page: int
    page_size: int