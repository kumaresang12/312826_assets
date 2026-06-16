from datetime import date, datetime
from typing import Optional, List, Any, Literal
from pydantic import BaseModel, ConfigDict, Field, EmailStr


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Student Schemas
class StudentBase(BaseModel):
    student_id_number: Optional[str] = Field(default=None, max_length=50)
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    date_of_birth: date
    gender: Literal["Male", "Female", "Other"]
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    address: Optional[str] = Field(default=None, max_length=500)
    enrollment_status: Literal["Prospective", "Enrolled", "Active", "Inactive", "Graduated", "Transferred"]
    grade_level: str = Field(max_length=20)
    notes: Optional[str] = None


class StudentCreate(BaseModel):
    student_id_number: Optional[str] = Field(default=None, max_length=50)
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    date_of_birth: date
    gender: Literal["Male", "Female", "Other"]
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    address: Optional[str] = Field(default=None, max_length=500)
    enrollment_status: Literal["Prospective", "Enrolled", "Active", "Inactive", "Graduated", "Transferred"]
    grade_level: str = Field(max_length=20)
    notes: Optional[str] = None


class StudentUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    date_of_birth: Optional[date] = None
    gender: Optional[Literal["Male", "Female", "Other"]] = None
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    address: Optional[str] = Field(default=None, max_length=500)
    enrollment_status: Optional[Literal["Prospective", "Enrolled", "Active", "Inactive", "Graduated", "Transferred"]] = None
    grade_level: Optional[str] = Field(default=None, max_length=20)
    notes: Optional[str] = None


class StudentResponse(StudentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime


class StudentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[StudentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Guardian Schemas
class GuardianBase(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    relationship: Literal["Mother", "Father", "Guardian", "Grandparent", "Other"]
    email: Optional[str] = Field(default=None, max_length=255)
    phone: str = Field(max_length=20)
    is_primary: bool = False
    is_emergency_contact: bool = False


class GuardianCreate(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    relationship: Literal["Mother", "Father", "Guardian", "Grandparent", "Other"]
    email: Optional[str] = Field(default=None, max_length=255)
    phone: str = Field(max_length=20)
    is_primary: bool = False
    is_emergency_contact: bool = False


class GuardianUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    relationship: Optional[Literal["Mother", "Father", "Guardian", "Grandparent", "Other"]] = None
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
    grade_level: str = Field(max_length=20)
    academic_year: str = Field(max_length=20)
    teacher_name: Optional[str] = Field(default=None, max_length=200)
    room_number: Optional[str] = Field(default=None, max_length=50)
    capacity: int = Field(ge=1)
    is_active: bool = True


class ClassCreate(BaseModel):
    name: str = Field(max_length=100)
    grade_level: str = Field(max_length=20)
    academic_year: str = Field(max_length=20)
    teacher_name: Optional[str] = Field(default=None, max_length=200)
    room_number: Optional[str] = Field(default=None, max_length=50)
    capacity: int = Field(ge=1)
    is_active: bool = True


class ClassUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    grade_level: Optional[str] = Field(default=None, max_length=20)
    academic_year: Optional[str] = Field(default=None, max_length=20)
    teacher_name: Optional[str] = Field(default=None, max_length=200)
    room_number: Optional[str] = Field(default=None, max_length=50)
    capacity: Optional[int] = Field(default=None, ge=1)
    is_active: Optional[bool] = None


class ClassResponse(ClassBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    enrolled_count: int = 0
    created_at: datetime
    updated_at: datetime


class ClassListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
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
    status: Literal["Prospective", "Enrolled", "Active", "Inactive", "Graduated", "Transferred"]
    enrollment_date: date
    withdrawal_date: Optional[date] = None
    notes: Optional[str] = None


class EnrollmentCreate(BaseModel):
    student_id: str
    class_id: str
    academic_year: str = Field(max_length=20)
    status: Literal["Prospective", "Enrolled", "Active", "Inactive", "Graduated", "Transferred"]
    enrollment_date: date
    notes: Optional[str] = None


class EnrollmentUpdate(BaseModel):
    class_id: Optional[str] = None
    status: Optional[Literal["Prospective", "Enrolled", "Active", "Inactive", "Graduated", "Transferred"]] = None
    withdrawal_date: Optional[date] = None
    notes: Optional[str] = None


class EnrollmentResponse(EnrollmentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime


class EnrollmentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[EnrollmentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class EnrollmentWithStudentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    student_name: str
    student_id_number: str
    class_id: str
    status: Literal["Prospective", "Enrolled", "Active", "Inactive", "Graduated", "Transferred"]
    enrollment_date: date


# Attendance Schemas
class AttendanceBase(BaseModel):
    student_id: str
    class_id: str
    date: date
    status: Literal["Present", "Absent", "Late", "Leave"]
    notes: Optional[str] = None
    recorded_by: Optional[str] = Field(default=None, max_length=100)


class AttendanceCreate(BaseModel):
    student_id: str
    class_id: str
    date: date
    status: Literal["Present", "Absent", "Late", "Leave"]
    notes: Optional[str] = None
    recorded_by: Optional[str] = Field(default=None, max_length=100)


class AttendanceUpdate(BaseModel):
    status: Optional[Literal["Present", "Absent", "Late", "Leave"]] = None
    notes: Optional[str] = None


class AttendanceResponse(AttendanceBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime


class AttendanceListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AttendanceResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class BulkAttendanceRecordCreate(BaseModel):
    student_id: str
    status: Literal["Present", "Absent", "Late", "Leave"]
    notes: Optional[str] = None


class BulkAttendanceCreate(BaseModel):
    class_id: str
    date: date
    recorded_by: Optional[str] = Field(default=None, max_length=100)
    records: List[BulkAttendanceRecordCreate]


class BulkAttendanceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    created_count: int
    records: List[AttendanceResponse]


# Dashboard Schemas
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_students: int
    active_students: int
    total_classes: int
    todays_attendance_rate: float
    absent_today: int
    late_today: int
    pending_enrollments: int


class ClassAttendanceSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    class_id: str
    class_name: str
    total_students: int
    present_count: int
    absent_count: int
    late_count: int
    leave_count: int
    attendance_rate: float


class ActivityLog(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    action: Literal["created", "updated", "deleted"]
    entity_type: str
    entity_id: str
    description: str
    performed_by: Optional[str] = None
    created_at: datetime