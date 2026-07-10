from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime, date

# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# Auth Schemas
class LoginRequest(BaseModel):
    email: str = Field(..., format="email")
    password: str = Field(..., min_length=8)

class AuthResponse(BaseModel):
    access_token: str
    user: "User"

# User Schemas
class UserBase(BaseModel):
    email: str = Field(..., format="email")
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    role: Literal["TEACHER", "ADMIN", "OFFICE_STAFF", "SUBSTITUTE"]
    phone: Optional[str] = Field(None, max_length=20)
    is_active: bool = True

class UserCreate(UserBase):
    password: str = Field(..., min_length=8)

class UserUpdate(BaseModel):
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    phone: Optional[str] = Field(None, max_length=20)
    is_active: Optional[bool] = None

class User(UserBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

# Student Schemas
class StudentBase(BaseModel):
    enrollment_number: str = Field(..., max_length=20)
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    date_of_birth: Optional[date] = None
    grade_level: str = Field(..., max_length=10)
    parent_name: Optional[str] = Field(None, max_length=200)
    parent_phone: Optional[str] = Field(None, max_length=20)
    parent_email: Optional[str] = Field(None, format="email")
    emergency_contact: Optional[str] = Field(None, max_length=200)
    photo_url: Optional[str] = Field(None, format="uri")

class StudentCreate(StudentBase):
    pass

class StudentUpdate(BaseModel):
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    date_of_birth: Optional[date] = None
    grade_level: Optional[str] = Field(None, max_length=10)
    parent_name: Optional[str] = Field(None, max_length=200)
    parent_phone: Optional[str] = Field(None, max_length=20)
    parent_email: Optional[str] = Field(None, format="email")
    emergency_contact: Optional[str] = Field(None, max_length=200)
    photo_url: Optional[str] = Field(None, format="uri")
    status: Optional[Literal["ACTIVE", "INACTIVE"]] = None

class Student(StudentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal["ACTIVE", "INACTIVE"] = "ACTIVE"
    created_at: datetime
    updated_at: datetime

class StudentList(BaseModel):
    items: List[Student]
    total: int = Field(..., ge=0)
    page: int = Field(..., ge=1)
    page_size: int = Field(..., ge=1)

# Class Schemas
class ClassBase(BaseModel):
    name: str = Field(..., max_length=100)
    grade_level: str = Field(..., max_length=10)
    academic_year: str = Field(..., max_length=9)
    room_number: Optional[str] = Field(None, max_length=20)
    teacher_id: Optional[str] = None

class ClassCreate(ClassBase):
    pass

class ClassUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    room_number: Optional[str] = Field(None, max_length=20)
    teacher_id: Optional[str] = None

class Class(ClassBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    teacher_name: Optional[str] = None
    student_count: int = Field(0, ge=0)
    created_at: datetime
    updated_at: datetime

class ClassList(BaseModel):
    items: List[Class]
    total: int = Field(..., ge=0)
    page: int = Field(..., ge=1)
    page_size: int = Field(..., ge=1)

class ClassWithRoster(ClassBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    teacher_name: Optional[str] = None
    students: List[Student]
    created_at: datetime
    updated_at: datetime

class AddStudentRequest(BaseModel):
    student_id: str

class ClassRoster(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    class_id: str
    student_id: str
    enrolled_at: datetime

# Attendance Schemas
class AttendanceBase(BaseModel):
    student_id: str
    class_id: str
    date: date
    status: Literal["PRESENT", "ABSENT", "LATE", "EXCUSED", "SICK"]
    notes: Optional[str] = Field(None, max_length=500)

class AttendanceCreate(AttendanceBase):
    pass

class AttendanceUpdate(BaseModel):
    status: Optional[Literal["PRESENT", "ABSENT", "LATE", "EXCUSED", "SICK"]] = None
    notes: Optional[str] = Field(None, max_length=500)

class Attendance(AttendanceBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_name: Optional[str] = None
    class_name: Optional[str] = None
    marked_by: Optional[str] = None
    marked_by_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime

class AttendanceList(BaseModel):
    items: List[Attendance]
    total: int = Field(..., ge=0)
    page: int = Field(..., ge=1)
    page_size: int = Field(..., ge=1)

class BulkAttendanceRequest(BaseModel):
    records: List[AttendanceCreate]

class BulkAttendanceResponse(BaseModel):
    created: int
    records: List[Attendance]

# Report Schemas
class ClassAttendanceSummary(BaseModel):
    class_id: str
    class_name: str = Field(..., max_length=100)
    total_students: int = Field(..., ge=0)
    present: int = Field(..., ge=0)
    absent: int = Field(..., ge=0)
    late: int = Field(..., ge=0)
    excused: int = Field(..., ge=0)
    sick: int = Field(..., ge=0)
    attendance_rate: float = Field(..., ge=0, le=100)

class DailyReport(BaseModel):
    date: date
    total_students: int = Field(..., ge=0)
    present: int = Field(..., ge=0)
    absent: int = Field(..., ge=0)
    late: int = Field(..., ge=0)
    excused: int = Field(..., ge=0)
    sick: int = Field(..., ge=0)
    attendance_rate: float = Field(..., ge=0, le=100)
    classes: List[ClassAttendanceSummary]

class StudentReportPeriod(BaseModel):
    from_: Optional[date] = Field(None, alias="from")
    to: Optional[date] = None

class StudentReport(BaseModel):
    student: Student
    period: StudentReportPeriod
    total_days: int = Field(..., ge=0)
    present: int = Field(..., ge=0)
    absent: int = Field(..., ge=0)
    late: int = Field(..., ge=0)
    excused: int = Field(..., ge=0)
    sick: int = Field(..., ge=0)
    attendance_rate: float = Field(..., ge=0, le=100)
    recent_records: List[Attendance]