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
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    email: str = Field(max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    date_of_birth: date
    status: Literal["active", "inactive", "graduated", "suspended"]
    program: str = Field(max_length=200)
    enrollment_date: date
    emergency_contact_name: Optional[str] = Field(default=None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)
    address: Optional[str] = Field(default=None, max_length=500)


class StudentCreate(StudentBase):
    pass


class StudentUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    date_of_birth: Optional[date] = None
    status: Optional[Literal["active", "inactive", "graduated", "suspended"]] = None
    program: Optional[str] = Field(default=None, max_length=200)
    emergency_contact_name: Optional[str] = Field(default=None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)
    address: Optional[str] = Field(default=None, max_length=500)


class StudentResponse(StudentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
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
    course_code: str = Field(max_length=20)
    name: str = Field(max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    department: str = Field(max_length=100)
    credits: int = Field(ge=1, le=12)
    semester: Literal["fall", "spring", "summer"]
    year: int = Field(ge=2020, le=2030)
    instructor_name: str = Field(max_length=200)
    max_enrollment: int = Field(ge=1)
    status: Literal["active", "inactive", "completed"]
    schedule: Optional[str] = Field(default=None, max_length=200)
    location: Optional[str] = Field(default=None, max_length=100)


class CourseCreate(CourseBase):
    pass


class CourseUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    department: Optional[str] = Field(default=None, max_length=100)
    credits: Optional[int] = Field(default=None, ge=1, le=12)
    semester: Optional[Literal["fall", "spring", "summer"]] = None
    year: Optional[int] = Field(default=None, ge=2020, le=2030)
    instructor_name: Optional[str] = Field(default=None, max_length=200)
    max_enrollment: Optional[int] = Field(default=None, ge=1)
    status: Optional[Literal["active", "inactive", "completed"]] = None
    schedule: Optional[str] = Field(default=None, max_length=200)
    location: Optional[str] = Field(default=None, max_length=100)


class CourseResponse(CourseBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    current_enrollment: int = 0
    created_at: datetime
    updated_at: datetime


class CourseListResponse(BaseModel):
    items: List[CourseResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Enrollment Schemas
class EnrollmentBase(BaseModel):
    student_id: str
    course_id: str
    status: Literal["enrolled", "dropped", "completed"]
    enrollment_date: date
    grade: Optional[str] = Field(default=None, max_length=5)


class EnrollmentCreate(EnrollmentBase):
    pass


class EnrollmentUpdate(BaseModel):
    status: Optional[Literal["enrolled", "dropped", "completed"]] = None
    grade: Optional[str] = Field(default=None, max_length=5)


class EnrollmentResponse(EnrollmentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_name: Optional[str] = None
    course_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class EnrollmentListResponse(BaseModel):
    items: List[EnrollmentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Attendance Schemas
class AttendanceBase(BaseModel):
    student_id: str
    course_id: str
    date: date
    status: Literal["present", "absent", "late", "excused", "sick"]
    notes: Optional[str] = Field(default=None, max_length=500)
    recorded_by: Optional[str] = Field(default=None, max_length=200)


class AttendanceCreate(AttendanceBase):
    pass


class AttendanceUpdate(BaseModel):
    status: Optional[Literal["present", "absent", "late", "excused", "sick"]] = None
    notes: Optional[str] = Field(default=None, max_length=500)


class AttendanceResponse(AttendanceBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_name: Optional[str] = None
    course_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class AttendanceListResponse(BaseModel):
    items: List[AttendanceResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Bulk Attendance
class BulkAttendanceRecord(BaseModel):
    student_id: str
    status: Literal["present", "absent", "late", "excused", "sick"]
    notes: Optional[str] = Field(default=None, max_length=500)


class BulkAttendanceCreate(BaseModel):
    course_id: str
    date: date
    recorded_by: Optional[str] = Field(default=None, max_length=200)
    records: List[BulkAttendanceRecord]


class BulkAttendanceResponse(BaseModel):
    created_count: int
    records: List[AttendanceResponse]


# Dashboard Schemas
class AttendanceByStatus(BaseModel):
    present: int = 0
    absent: int = 0
    late: int = 0
    excused: int = 0
    sick: int = 0


class DashboardStats(BaseModel):
    total_students: int
    active_students: int
    total_courses: int
    active_courses: int
    overall_attendance_rate: float
    at_risk_student_count: int
    todays_attendance_count: int
    attendance_by_status: AttendanceByStatus


class AtRiskStudent(BaseModel):
    id: str
    student_id: str
    first_name: str
    last_name: str
    email: str
    program: str
    attendance_percentage: float
    total_classes: int
    classes_attended: int
    status: Literal["active", "inactive", "graduated", "suspended"]


class AtRiskStudentListResponse(BaseModel):
    items: List[AtRiskStudent]
    total: int
    page: int
    page_size: int
    total_pages: int