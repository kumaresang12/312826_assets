from datetime import date, datetime
from typing import Optional, List, Literal, Any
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
    program: str = Field(..., max_length=200)
    enrollment_date: Optional[date] = None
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
    program: str
    enrollment_date: Optional[date] = None
    status: Literal["active", "inactive", "graduated", "suspended"]
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None
    attendance_percentage: float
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
    description: Optional[str] = Field(default=None, max_length=1000)
    department: str = Field(..., max_length=100)
    credits: int = Field(default=3, ge=1, le=6)
    semester: Literal["fall", "spring", "summer"]
    year: int = Field(..., ge=2020, le=2030)
    instructor_name: str = Field(..., max_length=200)
    max_students: int = Field(default=50, ge=1, le=500)
    status: Literal["active", "inactive", "completed"] = "active"


class CourseCreate(CourseBase):
    pass


class CourseUpdate(BaseModel):
    course_name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    department: Optional[str] = Field(default=None, max_length=100)
    credits: Optional[int] = Field(default=None, ge=1, le=6)
    semester: Optional[Literal["fall", "spring", "summer"]] = None
    year: Optional[int] = Field(default=None, ge=2020, le=2030)
    instructor_name: Optional[str] = Field(default=None, max_length=200)
    max_students: Optional[int] = Field(default=None, ge=1, le=500)
    status: Optional[Literal["active", "inactive", "completed"]] = None


class CourseResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    course_code: str
    course_name: str
    description: Optional[str] = None
    department: str
    credits: int
    semester: Literal["fall", "spring", "summer"]
    year: int
    instructor_name: str
    max_students: int
    enrolled_count: int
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


class EnrollmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    course_id: str
    student_name: str
    student_code: str
    enrolled_at: datetime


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


class BulkAttendanceRecord(BaseModel):
    student_id: str
    status: Literal["present", "absent", "late", "excused", "sick"]
    notes: Optional[str] = Field(default=None, max_length=500)


class BulkAttendanceCreate(BaseModel):
    course_id: str
    attendance_date: date
    records: List[BulkAttendanceRecord]


class AttendanceUpdate(BaseModel):
    status: Optional[Literal["present", "absent", "late", "excused", "sick"]] = None
    notes: Optional[str] = Field(default=None, max_length=500)


class AttendanceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    course_id: str
    student_name: str
    course_name: str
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
    todays_attendance_recorded: int
    todays_attendance_pending: int


class AtRiskStudentResponse(BaseModel):
    student_id: str
    student_code: str
    student_name: str
    program: str
    attendance_percentage: float
    total_classes: int
    classes_attended: int
    classes_missed: int


class AtRiskStudentListResponse(BaseModel):
    items: List[AtRiskStudentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class CourseAttendanceSummary(BaseModel):
    course_id: str
    course_code: str
    course_name: str
    enrolled_count: int
    average_attendance_rate: float
    total_sessions: int