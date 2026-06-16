from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime, date


class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Department Schemas
class DepartmentBase(BaseModel):
    name: str = Field(..., max_length=200)
    code: str = Field(..., max_length=10)
    head_name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)


class DepartmentCreate(DepartmentBase):
    pass


class DepartmentUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    code: Optional[str] = Field(default=None, max_length=10)
    head_name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)


class DepartmentResponse(DepartmentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_count: Optional[int] = 0
    course_count: Optional[int] = 0
    created_at: datetime
    updated_at: datetime


# Student Schemas
class StudentBase(BaseModel):
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    email: str = Field(..., max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    date_of_birth: date
    address: Optional[str] = Field(default=None, max_length=500)
    department_id: str


class StudentCreate(StudentBase):
    status: Optional[Literal["active", "inactive", "graduated", "suspended"]] = "active"
    academic_standing: Optional[Literal["good", "probation", "warning", "dismissed"]] = "good"


class StudentUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    date_of_birth: Optional[date] = None
    address: Optional[str] = Field(default=None, max_length=500)
    department_id: Optional[str] = None
    status: Optional[Literal["active", "inactive", "graduated", "suspended"]] = None
    academic_standing: Optional[Literal["good", "probation", "warning", "dismissed"]] = None
    gpa: Optional[float] = Field(default=None, ge=0, le=4)


class StudentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_number: str
    first_name: str
    last_name: str
    full_name: str
    email: str
    phone: Optional[str] = None
    date_of_birth: date
    address: Optional[str] = None
    department_id: str
    department_name: Optional[str] = None
    status: Literal["active", "inactive", "graduated", "suspended"]
    academic_standing: Literal["good", "probation", "warning", "dismissed"]
    gpa: Optional[float] = None
    enrollment_date: date
    attendance_rate: Optional[float] = None
    created_at: datetime
    updated_at: datetime


# Course Schemas
class CourseBase(BaseModel):
    name: str = Field(..., max_length=200)
    course_code: str = Field(..., max_length=20)
    description: Optional[str] = Field(default=None, max_length=2000)
    department_id: str
    instructor_name: Optional[str] = Field(default=None, max_length=200)
    credits: int = Field(..., ge=1, le=6)
    semester: Literal["fall", "spring", "summer"]
    year: int = Field(..., ge=2000, le=2100)


class CourseCreate(CourseBase):
    max_students: Optional[int] = Field(default=50, ge=1, le=500)
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    schedule: Optional[str] = Field(default=None, max_length=200)
    room: Optional[str] = Field(default=None, max_length=50)


class CourseUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    instructor_name: Optional[str] = Field(default=None, max_length=200)
    credits: Optional[int] = Field(default=None, ge=1, le=6)
    max_students: Optional[int] = Field(default=None, ge=1, le=500)
    status: Optional[Literal["active", "completed", "cancelled"]] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    schedule: Optional[str] = Field(default=None, max_length=200)
    room: Optional[str] = Field(default=None, max_length=50)


class CourseResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    course_code: str
    description: Optional[str] = None
    department_id: str
    department_name: Optional[str] = None
    instructor_name: Optional[str] = None
    credits: int
    max_students: int
    enrolled_count: Optional[int] = 0
    semester: Literal["fall", "spring", "summer"]
    year: int
    status: Literal["active", "completed", "cancelled"]
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    schedule: Optional[str] = None
    room: Optional[str] = None
    average_attendance_rate: Optional[float] = None
    created_at: datetime
    updated_at: datetime


# Enrollment Schemas
class EnrollmentCreate(BaseModel):
    student_id: str


class EnrollmentUpdate(BaseModel):
    grade: Optional[Literal["A", "A-", "B+", "B", "B-", "C+", "C", "C-", "D+", "D", "F", "W", "I"]] = None
    status: Optional[Literal["enrolled", "completed", "dropped", "withdrawn"]] = None


class EnrollmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    student_number: Optional[str] = None
    student_name: Optional[str] = None
    course_id: str
    course_code: Optional[str] = None
    course_name: Optional[str] = None
    enrollment_date: date
    grade: Optional[Literal["A", "A-", "B+", "B", "B-", "C+", "C", "C-", "D+", "D", "F", "W", "I"]] = None
    status: Literal["enrolled", "completed", "dropped", "withdrawn"]
    attendance_rate: Optional[float] = None
    created_at: datetime
    updated_at: datetime


# Attendance Schemas
class AttendanceCreate(BaseModel):
    student_id: str
    course_id: str
    date: date
    status: Literal["present", "absent", "late", "excused"]
    check_in_time: Optional[str] = None
    notes: Optional[str] = Field(default=None, max_length=500)


class AttendanceUpdate(BaseModel):
    status: Optional[Literal["present", "absent", "late", "excused"]] = None
    check_in_time: Optional[str] = None
    notes: Optional[str] = Field(default=None, max_length=500)


class AttendanceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    student_number: Optional[str] = None
    student_name: Optional[str] = None
    course_id: str
    course_code: Optional[str] = None
    course_name: Optional[str] = None
    date: date
    status: Literal["present", "absent", "late", "excused"]
    check_in_time: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class BulkAttendanceRecord(BaseModel):
    student_id: str
    status: Literal["present", "absent", "late", "excused"]
    notes: Optional[str] = Field(default=None, max_length=500)


class BulkAttendanceCreate(BaseModel):
    course_id: str
    date: date
    records: List[BulkAttendanceRecord]


class BulkAttendanceResponse(BaseModel):
    created_count: int
    records: List[AttendanceResponse]


# Dashboard Schemas
class TodaysAttendance(BaseModel):
    present: int = 0
    absent: int = 0
    late: int = 0
    excused: int = 0


class DashboardStats(BaseModel):
    total_students: int
    active_students: int
    total_courses: int
    active_courses: int
    total_departments: int
    overall_attendance_rate: float
    at_risk_students_count: int
    todays_attendance: TodaysAttendance


class AttendanceDataPoint(BaseModel):
    date: date
    present_rate: float
    absent_rate: float
    late_rate: float
    excused_rate: float


class AttendanceTrendsResponse(BaseModel):
    period: str
    data_points: List[AttendanceDataPoint]


class AtRiskStudent(BaseModel):
    student_id: str
    student_number: str
    full_name: str
    attendance_rate: float
    absences_count: int
    course_name: Optional[str] = None


class AtRiskStudentsResponse(BaseModel):
    items: List[AtRiskStudent]
    total: int


# Pagination Schemas
class PaginatedStudents(BaseModel):
    items: List[StudentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedDepartments(BaseModel):
    items: List[DepartmentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedCourses(BaseModel):
    items: List[CourseResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedEnrollments(BaseModel):
    items: List[EnrollmentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedAttendance(BaseModel):
    items: List[AttendanceResponse]
    total: int
    page: int
    page_size: int
    total_pages: int