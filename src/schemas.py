from datetime import date, datetime
from typing import Optional, List, Any, Literal
from pydantic import BaseModel, ConfigDict, Field, EmailStr


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Student Schemas
class StudentBase(BaseModel):
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    email: EmailStr = Field(..., max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    date_of_birth: date
    address: Optional[str] = Field(default=None, max_length=500)
    program: Optional[str] = Field(default=None, max_length=200)
    status: Literal["active", "inactive", "graduated", "suspended"] = "active"
    emergency_contact_name: Optional[str] = Field(default=None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)


class StudentCreate(StudentBase):
    pass


class StudentUpdate(BaseModel):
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
    items: List[StudentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Course Schemas
class CourseBase(BaseModel):
    course_code: str = Field(..., max_length=20)
    course_name: str = Field(..., max_length=200)
    department: str = Field(..., max_length=100)
    semester: Literal["fall", "spring", "summer"]
    year: int = Field(..., ge=2020, le=2100)
    instructor_name: str = Field(..., max_length=200)
    schedule: Optional[str] = Field(default=None, max_length=200)
    room: Optional[str] = Field(default=None, max_length=50)
    max_capacity: int = Field(default=30, ge=1)
    status: Literal["active", "inactive", "completed"] = "active"


class CourseCreate(CourseBase):
    pass


class CourseUpdate(BaseModel):
    course_name: Optional[str] = Field(default=None, max_length=200)
    department: Optional[str] = Field(default=None, max_length=100)
    semester: Optional[Literal["fall", "spring", "summer"]] = None
    year: Optional[int] = Field(default=None, ge=2020, le=2100)
    instructor_name: Optional[str] = Field(default=None, max_length=200)
    schedule: Optional[str] = Field(default=None, max_length=200)
    room: Optional[str] = Field(default=None, max_length=50)
    max_capacity: Optional[int] = Field(default=None, ge=1)
    status: Optional[Literal["active", "inactive", "completed"]] = None


class CourseResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    course_code: str
    course_name: str
    department: str
    semester: Literal["fall", "spring", "summer"]
    year: int
    instructor_name: str
    schedule: Optional[str] = None
    room: Optional[str] = None
    max_capacity: int
    enrolled_count: int = 0
    status: Literal["active", "inactive", "completed"]
    created_at: datetime
    updated_at: datetime


class CourseListResponse(BaseModel):
    items: List[CourseResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Enrollment Schemas
class EnrollmentCreate(BaseModel):
    student_id: str
    course_id: str


class EnrollmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    student_name: str
    student_number: str
    course_id: str
    course_name: str
    course_code: str
    status: Literal["enrolled", "dropped", "completed"]
    enrollment_date: date
    created_at: datetime
    updated_at: datetime


class EnrollmentListResponse(BaseModel):
    items: List[EnrollmentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Attendance Schemas
class AttendanceCreate(BaseModel):
    student_id: str
    course_id: str
    attendance_date: date
    status: Literal["present", "absent", "late", "excused", "sick"]
    notes: Optional[str] = Field(default=None, max_length=500)


class AttendanceUpdate(BaseModel):
    status: Optional[Literal["present", "absent", "late", "excused", "sick"]] = None
    notes: Optional[str] = Field(default=None, max_length=500)


class AttendanceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    student_name: str
    student_number: str
    course_id: str
    course_name: str
    course_code: str
    attendance_date: date
    status: Literal["present", "absent", "late", "excused", "sick"]
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class AttendanceListResponse(BaseModel):
    items: List[AttendanceResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class BulkAttendanceRecord(BaseModel):
    student_id: str
    status: Literal["present", "absent", "late", "excused", "sick"]
    notes: Optional[str] = Field(default=None, max_length=500)


class BulkAttendanceCreate(BaseModel):
    course_id: str
    attendance_date: date
    records: List[BulkAttendanceRecord]


class BulkAttendanceResponse(BaseModel):
    created_count: int
    records: List[AttendanceResponse]


# Dashboard Schemas
class DashboardStats(BaseModel):
    total_students: int
    active_students: int
    total_courses: int
    active_courses: int
    overall_attendance_rate: float
    at_risk_student_count: int
    todays_attendance_count: int
    todays_absent_count: int


class AtRiskStudent(BaseModel):
    student_id: str
    student_number: str
    student_name: str
    email: str
    program: Optional[str] = None
    attendance_percentage: float
    total_classes: int
    classes_attended: int
    classes_missed: int


class AtRiskStudentListResponse(BaseModel):
    items: List[AtRiskStudent]
    total: int
    page: int
    page_size: int
    total_pages: int


# Report Schemas
class AttendanceSummary(BaseModel):
    course_id: str
    course_code: str
    course_name: str
    total_sessions: int
    average_attendance_rate: float
    present_count: int
    absent_count: int
    late_count: int
    excused_count: int
    sick_count: int