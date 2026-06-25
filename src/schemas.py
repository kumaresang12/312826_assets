from datetime import datetime, date
from typing import Optional, List, Any
from pydantic import BaseModel, ConfigDict, Field
from typing import Literal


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
    student_number: str = Field(max_length=50)
    email: Optional[str] = Field(default=None, max_length=255)
    grade_level: Optional[str] = Field(default=None, max_length=20)
    status: Literal["active", "inactive"] = "active"


class StudentCreate(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    student_number: str = Field(max_length=50)
    email: Optional[str] = Field(default=None, max_length=255)
    grade_level: Optional[str] = Field(default=None, max_length=20)
    status: Literal["active", "inactive"] = "active"


class StudentUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    email: Optional[str] = Field(default=None, max_length=255)
    grade_level: Optional[str] = Field(default=None, max_length=20)
    status: Optional[Literal["active", "inactive"]] = None


class StudentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    first_name: str
    last_name: str
    student_number: str
    email: Optional[str] = None
    grade_level: Optional[str] = None
    status: Literal["active", "inactive"]
    created_at: datetime
    updated_at: datetime


# Class Schemas
class ClassBase(BaseModel):
    name: str = Field(max_length=200)
    class_code: str = Field(max_length=50)
    description: Optional[str] = Field(default=None, max_length=500)
    room_number: Optional[str] = Field(default=None, max_length=50)
    schedule: Optional[str] = Field(default=None, max_length=200)
    status: Literal["active", "inactive"] = "active"


class ClassCreate(BaseModel):
    name: str = Field(max_length=200)
    class_code: str = Field(max_length=50)
    description: Optional[str] = Field(default=None, max_length=500)
    room_number: Optional[str] = Field(default=None, max_length=50)
    schedule: Optional[str] = Field(default=None, max_length=200)
    status: Literal["active", "inactive"] = "active"


class ClassUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=500)
    room_number: Optional[str] = Field(default=None, max_length=50)
    schedule: Optional[str] = Field(default=None, max_length=200)
    status: Optional[Literal["active", "inactive"]] = None


class ClassResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    class_code: str
    description: Optional[str] = None
    room_number: Optional[str] = None
    schedule: Optional[str] = None
    status: Literal["active", "inactive"]
    student_count: int = 0
    created_at: datetime
    updated_at: datetime


# Enrollment Schemas
class EnrollmentCreate(BaseModel):
    student_id: str


class EnrollmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    class_id: str
    student_id: str
    enrolled_at: datetime


# Attendance Schemas
class AttendanceSummary(BaseModel):
    total_students: int = 0
    present: int = 0
    absent: int = 0
    late: int = 0
    excused: int = 0
    not_marked: int = 0


class RosterStudentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    student_id: str
    first_name: str
    last_name: str
    student_number: str
    attendance_status: Literal["not_marked", "present", "absent", "late", "excused"]
    check_in_time: Optional[datetime] = None
    check_out_time: Optional[datetime] = None
    attendance_record_id: Optional[str] = None


class ClassRosterResponse(BaseModel):
    class_id: str
    class_name: str
    date: date
    students: List[RosterStudentResponse]
    summary: AttendanceSummary


class CheckInRequest(BaseModel):
    student_id: str
    class_id: str
    notes: Optional[str] = Field(default=None, max_length=500)


class CheckOutRequest(BaseModel):
    student_id: str
    class_id: str
    notes: Optional[str] = Field(default=None, max_length=500)


class MarkAbsentRequest(BaseModel):
    student_id: str
    class_id: str
    date: Optional[date] = None
    status: Literal["absent", "excused"] = "absent"
    reason: Optional[str] = Field(default=None, max_length=500)


class AttendanceRecordUpdate(BaseModel):
    status: Optional[Literal["present", "absent", "late", "excused"]] = None
    check_in_time: Optional[datetime] = None
    check_out_time: Optional[datetime] = None
    notes: Optional[str] = Field(default=None, max_length=500)
    edit_reason: Optional[str] = Field(default=None, max_length=500)


class AttendanceRecordResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    class_id: str
    student_name: str
    class_name: str
    date: date
    status: Literal["present", "absent", "late", "excused"]
    check_in_time: Optional[datetime] = None
    check_out_time: Optional[datetime] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


# Paginated Response Schemas
class PaginatedStudents(BaseModel):
    items: List[StudentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedClasses(BaseModel):
    items: List[ClassResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedAttendanceRecords(BaseModel):
    items: List[AttendanceRecordResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class ClassSummary(BaseModel):
    class_id: str
    class_name: str
    class_code: str
    total_students: int
    present: int
    absent: int
    late: int
    excused: int
    attendance_rate: float


class DashboardSummaryResponse(BaseModel):
    date: date
    total_students: int
    total_present: int
    total_absent: int
    total_late: int
    total_excused: int
    attendance_rate: float
    classes_summary: List[ClassSummary]
    recent_activity: List[AttendanceRecordResponse]