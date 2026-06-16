from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import Optional, Literal
from datetime import date, datetime


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None


# Student Schemas
class StudentBase(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    email: str = Field(max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    date_of_birth: date
    grade_level: Literal["freshman", "sophomore", "junior", "senior"]
    status: Literal["active", "inactive", "graduated", "suspended"] = "active"
    address: Optional[str] = Field(default=None, max_length=500)
    emergency_contact_name: Optional[str] = Field(default=None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)


class StudentCreate(StudentBase):
    pass


class StudentUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    date_of_birth: Optional[date] = None
    grade_level: Optional[Literal["freshman", "sophomore", "junior", "senior"]] = None
    status: Optional[Literal["active", "inactive", "graduated", "suspended"]] = None
    address: Optional[str] = Field(default=None, max_length=500)
    emergency_contact_name: Optional[str] = Field(default=None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)


class StudentResponse(StudentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_number: str
    enrollment_date: date
    created_at: datetime
    updated_at: datetime


class StudentListResponse(BaseModel):
    items: list[StudentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Course Schemas
class CourseBase(BaseModel):
    course_code: str = Field(max_length=20)
    course_name: str = Field(max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    credits: int = Field(ge=1, le=12)
    semester: Literal["fall", "spring", "summer"]
    academic_year: Optional[str] = Field(default=None, max_length=9)
    instructor_name: str = Field(max_length=200)
    max_capacity: int = Field(default=30, ge=1)
    schedule: Optional[str] = Field(default=None, max_length=200)
    location: Optional[str] = Field(default=None, max_length=100)
    status: Literal["active", "inactive", "completed"] = "active"


class CourseCreate(CourseBase):
    pass


class CourseUpdate(BaseModel):
    course_name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    credits: Optional[int] = Field(default=None, ge=1, le=12)
    semester: Optional[Literal["fall", "spring", "summer"]] = None
    academic_year: Optional[str] = Field(default=None, max_length=9)
    instructor_name: Optional[str] = Field(default=None, max_length=200)
    max_capacity: Optional[int] = Field(default=None, ge=1)
    schedule: Optional[str] = Field(default=None, max_length=200)
    location: Optional[str] = Field(default=None, max_length=100)
    status: Optional[Literal["active", "inactive", "completed"]] = None


class CourseResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    course_code: str
    course_name: str
    description: Optional[str] = None
    credits: int
    semester: Literal["fall", "spring", "summer"]
    academic_year: Optional[str] = None
    instructor_name: str
    max_capacity: int
    enrolled_count: int
    schedule: Optional[str] = None
    location: Optional[str] = None
    status: Literal["active", "inactive", "completed"]
    created_at: datetime
    updated_at: datetime


class CourseListResponse(BaseModel):
    items: list[CourseResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Attendance Schemas
class AttendanceBase(BaseModel):
    student_id: str
    course_id: str
    attendance_date: date
    status: Literal["present", "absent", "late", "excused"]
    check_in_time: Optional[str] = None
    notes: Optional[str] = Field(default=None, max_length=500)


class AttendanceCreate(AttendanceBase):
    pass


class AttendanceUpdate(BaseModel):
    status: Optional[Literal["present", "absent", "late", "excused"]] = None
    check_in_time: Optional[str] = None
    notes: Optional[str] = Field(default=None, max_length=500)


class AttendanceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    student_name: str
    course_id: str
    course_name: str
    attendance_date: date
    status: Literal["present", "absent", "late", "excused"]
    check_in_time: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class AttendanceListResponse(BaseModel):
    items: list[AttendanceResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Enrollment Schemas
class EnrollmentBase(BaseModel):
    student_id: str
    course_id: str
    status: Literal["enrolled", "withdrawn", "completed"] = "enrolled"


class EnrollmentCreate(EnrollmentBase):
    pass


class EnrollmentUpdate(BaseModel):
    status: Optional[Literal["enrolled", "withdrawn", "completed"]] = None


class EnrollmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    student_name: str
    course_id: str
    course_name: str
    status: Literal["enrolled", "withdrawn", "completed"]
    enrollment_date: date
    created_at: datetime
    updated_at: datetime


class EnrollmentListResponse(BaseModel):
    items: list[EnrollmentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class DashboardStats(BaseModel):
    total_students: int
    active_students: int
    total_courses: int
    active_courses: int
    today_attendance_rate: float
    week_attendance_rate: float
    at_risk_student_count: int
    total_enrollments: int


class AtRiskStudent(BaseModel):
    student_id: str
    student_number: str
    student_name: str
    grade_level: Literal["freshman", "sophomore", "junior", "senior"]
    attendance_percentage: float
    absences_count: int


class AtRiskStudentListResponse(BaseModel):
    items: list[AtRiskStudent]
    total: int