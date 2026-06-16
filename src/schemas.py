from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict, EmailStr


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Student Schemas
class StudentBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    student_id_number: str = Field(max_length=20)
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    email: str = Field(max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    date_of_birth: date
    status: Literal["active", "inactive", "graduated", "withdrawn"] = "active"
    program: Optional[str] = Field(default=None, max_length=200)
    major: Optional[str] = Field(default=None, max_length=200)
    emergency_contact_name: Optional[str] = Field(default=None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)


class StudentCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    student_id_number: str = Field(max_length=20)
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    email: str = Field(max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    date_of_birth: date
    status: Literal["active", "inactive", "graduated", "withdrawn"] = "active"
    program: Optional[str] = Field(default=None, max_length=200)
    major: Optional[str] = Field(default=None, max_length=200)
    emergency_contact_name: Optional[str] = Field(default=None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)


class StudentUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    date_of_birth: Optional[date] = None
    status: Optional[Literal["active", "inactive", "graduated", "withdrawn"]] = None
    program: Optional[str] = Field(default=None, max_length=200)
    major: Optional[str] = Field(default=None, max_length=200)
    emergency_contact_name: Optional[str] = Field(default=None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)


class StudentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id_number: str
    first_name: str
    last_name: str
    email: str
    phone: Optional[str] = None
    date_of_birth: date
    status: Literal["active", "inactive", "graduated", "withdrawn"]
    program: Optional[str] = None
    major: Optional[str] = None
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
    course_code: str = Field(max_length=20)
    name: str = Field(max_length=255)
    description: Optional[str] = None
    department: str = Field(max_length=100)
    semester: Literal["fall", "spring", "summer"]
    year: int = Field(ge=2020, le=2100)
    instructor_name: Optional[str] = Field(default=None, max_length=200)
    max_capacity: int = Field(default=30, ge=1)
    status: Literal["active", "inactive", "completed"] = "active"


class CourseUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=255)
    description: Optional[str] = None
    department: Optional[str] = Field(default=None, max_length=100)
    semester: Optional[Literal["fall", "spring", "summer"]] = None
    year: Optional[int] = Field(default=None, ge=2020, le=2100)
    instructor_name: Optional[str] = Field(default=None, max_length=200)
    max_capacity: Optional[int] = Field(default=None, ge=1)
    status: Optional[Literal["active", "inactive", "completed"]] = None


class CourseResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    course_code: str
    name: str
    description: Optional[str] = None
    department: str
    semester: Literal["fall", "spring", "summer"]
    year: int
    instructor_name: Optional[str] = None
    max_capacity: int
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
    course_id: str
    student_name: str
    student_id_number: str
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
    attendance_date: date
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
    course_id: str
    student_name: str
    student_id_number: str
    course_name: str
    course_code: str
    attendance_date: date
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


class BulkAttendanceCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    course_id: str
    attendance_date: date
    records: List[BulkAttendanceRecord]


class BulkAttendanceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    created_count: int
    records: List[AttendanceResponse]


# Dashboard Schemas
class DashboardSummaryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_students: int
    active_students: int
    total_courses: int
    active_courses: int
    overall_attendance_rate: float
    at_risk_student_count: int
    todays_attendance_count: int
    recent_attendance_records: List[AttendanceResponse]


class AtRiskStudentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id_number: str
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