"""Pydantic models for the Daily Attendance System."""
from datetime import date, datetime
from enum import Enum
from typing import Optional

from pydantic import BaseModel, Field


# Enums
class UserRole(str, Enum):
    ADMIN = "admin"
    FACULTY = "faculty"
    DEPT_HEAD = "dept_head"


class AttendanceStatus(str, Enum):
    PRESENT = "present"
    ABSENT = "absent"


class EnrollmentStatus(str, Enum):
    ACTIVE = "active"
    DROPPED = "dropped"
    COMPLETED = "completed"


# Department Models
class DepartmentBase(BaseModel):
    code: str
    name: str


class Department(DepartmentBase):
    department_id: str
    created_at: datetime
    updated_at: datetime


class DepartmentCreate(DepartmentBase):
    pass


# Course Models
class CourseBase(BaseModel):
    code: str
    name: str
    credits: int
    department_id: str


class Course(CourseBase):
    course_id: str
    is_active: bool = True
    created_at: datetime
    updated_at: datetime


class CourseCreate(CourseBase):
    pass


class CourseWithDepartment(Course):
    department_name: str
    department_code: str


# Section Models
class SectionBase(BaseModel):
    course_id: str
    name: str
    academic_year: str
    semester: str
    capacity: int


class Section(SectionBase):
    section_id: str
    created_at: datetime
    updated_at: datetime


class SectionCreate(SectionBase):
    pass


class SectionWithCourse(Section):
    course_code: str
    course_name: str
    department_id: str
    department_name: str


# Student Models
class StudentBase(BaseModel):
    roll_number: str
    first_name: str
    last_name: str
    email: str
    department_id: str
    enrollment_year: int
    photo_url: Optional[str] = None


class Student(StudentBase):
    student_id: str
    is_active: bool = True
    created_at: datetime
    updated_at: datetime


class StudentCreate(StudentBase):
    pass


class StudentWithDepartment(Student):
    department_name: str
    department_code: str


# User Models
class UserBase(BaseModel):
    email: str
    role: UserRole
    department_id: Optional[str] = None
    first_name: str
    last_name: str


class User(UserBase):
    user_id: str
    is_active: bool = True
    last_login: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class UserCreate(UserBase):
    pass


# Faculty Section Assignment
class FacultySectionBase(BaseModel):
    user_id: str
    section_id: str
    academic_year: str
    is_primary: bool = False


class FacultySection(FacultySectionBase):
    id: str
    created_at: datetime


class FacultySectionCreate(FacultySectionBase):
    pass


# Enrollment Models
class EnrollmentBase(BaseModel):
    student_id: str
    section_id: str
    enrollment_date: date
    status: EnrollmentStatus = EnrollmentStatus.ACTIVE


class Enrollment(EnrollmentBase):
    enrollment_id: str
    created_at: datetime
    updated_at: datetime


class EnrollmentCreate(EnrollmentBase):
    pass


# Attendance Models
class AttendanceRecordBase(BaseModel):
    section_id: str
    student_id: str
    date: date
    status: AttendanceStatus
    marked_by: str


class AttendanceRecord(AttendanceRecordBase):
    attendance_id: str
    marked_at: datetime
    created_at: datetime
    updated_at: datetime


class AttendanceRecordCreate(AttendanceRecordBase):
    pass


class AttendanceRecordInput(BaseModel):
    student_id: str
    status: AttendanceStatus


class AttendanceSummary(BaseModel):
    total: int
    present: int
    absent: int
    percentage: float


class AttendanceSubmission(BaseModel):
    course_id: str
    section_id: str
    date: date
    records: list[AttendanceRecordInput]


class AttendanceSubmissionResponse(BaseModel):
    success: bool
    attendance_id: str
    summary: AttendanceSummary
    timestamp: datetime


# Audit Log
class AuditAction(str, Enum):
    CREATE = "create"
    UPDATE = "update"
    DELETE = "delete"


class AttendanceAuditLog(BaseModel):
    log_id: str
    attendance_id: str
    action: AuditAction
    old_status: Optional[AttendanceStatus] = None
    new_status: Optional[AttendanceStatus] = None
    changed_by: str
    changed_at: datetime
    ip_address: Optional[str] = None
    user_agent: Optional[str] = None


# Report Models
class DailyAttendanceReport(BaseModel):
    date: date
    section_id: str
    section_name: str
    course_code: str
    course_name: str
    total_students: int
    present_count: int
    absent_count: int
    attendance_percentage: float


class StudentAttendanceReport(BaseModel):
    student_id: str
    roll_number: str
    student_name: str
    total_classes: int
    present_count: int
    absent_count: int
    attendance_percentage: float
    is_below_threshold: bool


class CourseAttendanceReport(BaseModel):
    course_id: str
    course_code: str
    course_name: str
    section_id: str
    section_name: str
    total_classes: int
    average_attendance: float
    students_below_threshold: int


class DepartmentSummaryReport(BaseModel):
    department_id: str
    department_code: str
    department_name: str
    total_courses: int
    total_students: int
    average_attendance: float
    students_below_threshold: int


class LowAttendanceStudent(BaseModel):
    student_id: str
    roll_number: str
    student_name: str
    department_name: str
    course_code: str
    section_name: str
    attendance_percentage: float
    total_classes: int
    present_count: int


# Analytics Models
class AttendanceTrendPoint(BaseModel):
    date: date
    attendance_percentage: float
    total_students: int
    present_count: int


class DepartmentComparison(BaseModel):
    department_id: str
    department_code: str
    department_name: str
    attendance_percentage: float


class AnalyticsSummary(BaseModel):
    total_classes: int
    average_attendance_percentage: float
    total_students: int
    students_below_threshold: int
    present_distribution: float
    absent_distribution: float


# Response wrappers for list endpoints
class StudentListResponse(BaseModel):
    students: list[StudentWithDepartment]
    total: int


class CourseListResponse(BaseModel):
    courses: list[CourseWithDepartment]


class SectionListResponse(BaseModel):
    sections: list[SectionWithCourse]


class DepartmentListResponse(BaseModel):
    departments: list[Department]


# Request models for filters
class ReportFilters(BaseModel):
    from_date: Optional[date] = None
    to_date: Optional[date] = None
    academic_year: Optional[str] = None
    department_id: Optional[str] = None
    course_id: Optional[str] = None
    section_id: Optional[str] = None
    student_search: Optional[str] = None
    threshold: float = 75.0


# Current user info
class CurrentUser(BaseModel):
    user_id: str
    email: str
    role: UserRole
    first_name: str
    last_name: str
    department_id: Optional[str] = None
    department_name: Optional[str] = None


# Health check
class HealthResponse(BaseModel):
    status: str
    timestamp: datetime
