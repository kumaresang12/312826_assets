from datetime import datetime, date
from typing import Optional, List, Any, Literal
from pydantic import BaseModel, Field, ConfigDict, EmailStr


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Student Schemas
class StudentCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    email: EmailStr = Field(..., max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    date_of_birth: date
    address: Optional[str] = Field(default=None, max_length=500)
    program: Optional[str] = Field(default=None, max_length=200)
    status: Optional[Literal["active", "inactive", "graduated", "suspended"]] = "active"
    emergency_contact_name: Optional[str] = Field(default=None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)


class StudentUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    email: Optional[EmailStr] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    date_of_birth: Optional[date] = None
    address: Optional[str] = Field(default=None, max_length=500)
    program: Optional[str] = Field(default=None, max_length=200)
    status: Optional[Literal["active", "inactive", "graduated", "suspended"]] = None
    emergency_contact_name: Optional[str] = Field(default=None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)


class StudentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    first_name: str
    last_name: str
    email: str
    phone: Optional[str] = None
    date_of_birth: date
    address: Optional[str] = None
    program: Optional[str] = None
    status: Literal["active", "inactive", "graduated", "suspended"]
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None
    attendance_percentage: Optional[float] = None
    created_at: datetime
    updated_at: datetime


class StudentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[StudentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Course Schemas
class CourseCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    course_code: str = Field(..., max_length=20)
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    department: str = Field(..., max_length=100)
    instructor_name: Optional[str] = Field(default=None, max_length=200)
    semester: Literal["fall", "spring", "summer"]
    year: int = Field(..., ge=2000, le=2100)
    credits: Optional[int] = Field(default=None, ge=1, le=12)
    max_students: Optional[int] = Field(default=None, ge=1, le=500)
    status: Optional[Literal["active", "inactive", "completed"]] = "active"


class CourseUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    department: Optional[str] = Field(default=None, max_length=100)
    instructor_name: Optional[str] = Field(default=None, max_length=200)
    semester: Optional[Literal["fall", "spring", "summer"]] = None
    year: Optional[int] = Field(default=None, ge=2000, le=2100)
    credits: Optional[int] = Field(default=None, ge=1, le=12)
    max_students: Optional[int] = Field(default=None, ge=1, le=500)
    status: Optional[Literal["active", "inactive", "completed"]] = None


class CourseResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    course_code: str
    name: str
    description: Optional[str] = None
    department: str
    instructor_name: Optional[str] = None
    semester: Literal["fall", "spring", "summer"]
    year: int
    credits: Optional[int] = None
    max_students: Optional[int] = None
    enrolled_count: int = 0
    status: Literal["active", "inactive", "completed"]
    created_at: datetime
    updated_at: datetime


class CourseListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[CourseResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Enrollment Schemas
class EnrollmentCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    student_id: str


class EnrollmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    student_name: Optional[str] = None
    student_number: Optional[str] = None
    course_id: str
    course_code: Optional[str] = None
    course_name: Optional[str] = None
    attendance_percentage: Optional[float] = None
    enrolled_at: datetime


class EnrollmentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[EnrollmentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Attendance Schemas
class AttendanceCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    student_id: str
    course_id: str
    date: date
    status: Literal["present", "absent", "late", "excused", "sick"]
    notes: Optional[str] = Field(default=None, max_length=500)


class AttendanceUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Optional[Literal["present", "absent", "late", "excused", "sick"]] = None
    notes: Optional[str] = Field(default=None, max_length=500)


class AttendanceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    student_name: Optional[str] = None
    student_number: Optional[str] = None
    course_id: str
    course_code: Optional[str] = None
    course_name: Optional[str] = None
    date: date
    status: Literal["present", "absent", "late", "excused", "sick"]
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class AttendanceListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AttendanceResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Bulk Attendance Schemas
class BulkAttendanceRecord(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    student_id: str
    status: Literal["present", "absent", "late", "excused", "sick"]
    notes: Optional[str] = Field(default=None, max_length=500)


class BulkAttendanceRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    course_id: str
    date: date
    records: List[BulkAttendanceRecord]


class BulkAttendanceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    created_count: int
    updated_count: int
    records: List[AttendanceResponse]


# Dashboard Schemas
class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_students: int
    active_students: int
    total_courses: int
    active_courses: int
    overall_attendance_rate: float
    at_risk_student_count: int
    today_attendance_count: int
    today_present_count: int
    today_absent_count: int


class AtRiskStudentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    first_name: str
    last_name: str
    email: str
    program: Optional[str] = None
    attendance_percentage: float
    total_classes: int
    classes_attended: int


class AtRiskStudentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AtRiskStudentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int