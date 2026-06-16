from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime, date


# Enums
EnrollmentStatusType = Literal["Prospective", "Enrolled", "Active", "Inactive", "Graduated", "Transferred"]
GenderType = Literal["Male", "Female", "Other"]
RelationshipType = Literal["Mother", "Father", "Guardian", "Grandparent", "Other"]
AttendanceStatusType = Literal["Present", "Absent", "Late", "Leave"]


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Student Schemas
class StudentBase(BaseModel):
    student_id: str = Field(max_length=20)
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    date_of_birth: date
    gender: GenderType
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    address: Optional[str] = Field(default=None, max_length=500)
    enrollment_status: EnrollmentStatusType
    grade_level: str = Field(max_length=20)
    notes: Optional[str] = None


class StudentCreate(StudentBase):
    pass


class StudentUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    date_of_birth: Optional[date] = None
    gender: Optional[GenderType] = None
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    address: Optional[str] = Field(default=None, max_length=500)
    enrollment_status: Optional[EnrollmentStatusType] = None
    grade_level: Optional[str] = Field(default=None, max_length=20)
    notes: Optional[str] = None


class StudentResponse(StudentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime


class StudentListResponse(BaseModel):
    items: List[StudentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Guardian Schemas
class GuardianBase(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    relationship: RelationshipType
    email: Optional[str] = Field(default=None, max_length=255)
    phone: str = Field(max_length=20)
    is_primary: bool = False
    is_emergency_contact: bool = False


class GuardianCreate(GuardianBase):
    pass


class GuardianUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    relationship: Optional[RelationshipType] = None
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    is_primary: Optional[bool] = None
    is_emergency_contact: Optional[bool] = None


class GuardianResponse(GuardianBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    created_at: datetime
    updated_at: datetime


# Class Schemas
class ClassBase(BaseModel):
    name: str = Field(max_length=100)
    code: str = Field(max_length=20)
    grade_level: str = Field(max_length=20)
    academic_year: str = Field(max_length=20)
    teacher_name: Optional[str] = Field(default=None, max_length=200)
    room: Optional[str] = Field(default=None, max_length=50)
    capacity: int = Field(ge=1)
    is_active: bool = True


class ClassCreate(ClassBase):
    pass


class ClassUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    grade_level: Optional[str] = Field(default=None, max_length=20)
    teacher_name: Optional[str] = Field(default=None, max_length=200)
    room: Optional[str] = Field(default=None, max_length=50)
    capacity: Optional[int] = Field(default=None, ge=1)
    is_active: Optional[bool] = None


class ClassResponse(ClassBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    enrolled_count: int = 0
    created_at: datetime
    updated_at: datetime


class ClassListResponse(BaseModel):
    items: List[ClassResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Enrollment Schemas
class EnrollmentBase(BaseModel):
    student_id: str
    class_id: str
    academic_year: str = Field(max_length=20)
    status: EnrollmentStatusType
    enrolled_date: date
    withdrawn_date: Optional[date] = None
    notes: Optional[str] = None


class EnrollmentCreate(BaseModel):
    student_id: str
    class_id: str
    academic_year: str = Field(max_length=20)
    status: EnrollmentStatusType
    enrolled_date: date
    notes: Optional[str] = None


class EnrollmentUpdate(BaseModel):
    class_id: Optional[str] = None
    status: Optional[EnrollmentStatusType] = None
    withdrawn_date: Optional[date] = None
    notes: Optional[str] = None


class EnrollmentResponse(EnrollmentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime


class EnrollmentWithStudentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    class_id: str
    academic_year: str
    status: EnrollmentStatusType
    enrolled_date: date
    student_name: str
    student_code: str
    grade_level: str


class EnrollmentListResponse(BaseModel):
    items: List[EnrollmentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Attendance Schemas
class AttendanceBase(BaseModel):
    student_id: str
    class_id: str
    date: date
    status: AttendanceStatusType
    notes: Optional[str] = None
    marked_by: Optional[str] = Field(default=None, max_length=100)


class AttendanceCreate(AttendanceBase):
    pass


class AttendanceUpdate(BaseModel):
    status: Optional[AttendanceStatusType] = None
    notes: Optional[str] = None


class AttendanceResponse(AttendanceBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_name: str = ""
    created_at: datetime
    updated_at: datetime


class BulkAttendanceRecord(BaseModel):
    student_id: str
    status: AttendanceStatusType
    notes: Optional[str] = None


class BulkAttendanceCreate(BaseModel):
    class_id: str
    date: date
    marked_by: Optional[str] = Field(default=None, max_length=100)
    records: List[BulkAttendanceRecord]


class BulkAttendanceResponse(BaseModel):
    created_count: int
    records: List[AttendanceResponse]


class AttendanceListResponse(BaseModel):
    items: List[AttendanceResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Attendance Summary
class ClassAttendanceSummary(BaseModel):
    class_id: str
    class_name: str
    present: int
    absent: int
    late: int
    leave: int
    rate: float


class AttendanceSummary(BaseModel):
    total_students: int
    present_count: int
    absent_count: int
    late_count: int
    leave_count: int
    attendance_rate: float
    by_class: List[ClassAttendanceSummary]


# Dashboard Schemas
class StatusCount(BaseModel):
    status: str
    count: int


class DashboardStats(BaseModel):
    total_students: int
    active_students: int
    total_classes: int
    active_classes: int
    today_attendance_rate: float
    students_by_status: List[StatusCount]
    recent_enrollments: int
    chronic_absentees: int


class AbsentStudent(BaseModel):
    student_id: str
    student_name: str
    class_name: str


class TodayAttendance(BaseModel):
    date: date
    total_expected: int
    marked_count: int
    present_count: int
    absent_count: int
    late_count: int
    leave_count: int
    attendance_rate: float
    absent_students: List[AbsentStudent]
    late_students: List[AbsentStudent]


# Report Schemas
class EnrollmentByStatus(BaseModel):
    status: str
    count: int


class EnrollmentByClass(BaseModel):
    class_id: str
    class_name: str
    enrolled: int
    capacity: int
    fill_rate: float


class EnrollmentReport(BaseModel):
    academic_year: Optional[str]
    generated_at: datetime
    total_enrollments: int
    by_status: List[EnrollmentByStatus]
    by_class: List[EnrollmentByClass]


class AttendanceByDay(BaseModel):
    date: date
    present: int
    absent: int
    late: int
    leave: int
    rate: float


class ChronicAbsentee(BaseModel):
    student_id: str
    student_name: str
    absence_count: int
    absence_rate: float


class AttendanceReport(BaseModel):
    date_from: date
    date_to: date
    generated_at: datetime
    total_records: int
    overall_rate: float
    by_day: List[AttendanceByDay]
    chronic_absentees: List[ChronicAbsentee]