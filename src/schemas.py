from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, ConfigDict, Field, EmailStr


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Class Schemas
class ClassCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    grade_level: str = Field(..., min_length=1, max_length=20)
    academic_year: str = Field(..., min_length=1, max_length=20)


class ClassUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    grade_level: Optional[str] = Field(default=None, min_length=1, max_length=20)
    academic_year: Optional[str] = Field(default=None, min_length=1, max_length=20)
    status: Optional[Literal["active", "inactive"]] = None


class ClassResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    grade_level: str
    academic_year: str
    status: Literal["active", "inactive"]
    student_count: int = 0
    teacher_count: int = 0
    created_at: datetime
    updated_at: datetime


class ClassListResponse(BaseModel):
    items: List[ClassResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Student Schemas
class StudentCreate(BaseModel):
    first_name: str = Field(..., min_length=1, max_length=50)
    last_name: str = Field(..., min_length=1, max_length=50)
    grade_level: str = Field(..., min_length=1, max_length=20)
    enrollment_date: Optional[date] = None


class StudentUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, min_length=1, max_length=50)
    last_name: Optional[str] = Field(default=None, min_length=1, max_length=50)
    grade_level: Optional[str] = Field(default=None, min_length=1, max_length=20)
    enrollment_status: Optional[Literal["enrolled", "withdrawn", "graduated"]] = None


class StudentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    first_name: str
    last_name: str
    grade_level: str
    enrollment_status: Literal["enrolled", "withdrawn", "graduated"]
    enrollment_date: Optional[date] = None
    created_at: datetime
    updated_at: datetime


class StudentListResponse(BaseModel):
    items: List[StudentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class StudentClassEnrollmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    class_id: str
    enrolled_at: datetime


# Teacher Schemas
class TeacherCreate(BaseModel):
    first_name: str = Field(..., min_length=1, max_length=50)
    last_name: str = Field(..., min_length=1, max_length=50)
    email: EmailStr = Field(..., max_length=100)


class TeacherUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, min_length=1, max_length=50)
    last_name: Optional[str] = Field(default=None, min_length=1, max_length=50)
    email: Optional[EmailStr] = Field(default=None, max_length=100)
    status: Optional[Literal["active", "inactive"]] = None


class TeacherResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    first_name: str
    last_name: str
    email: str
    status: Literal["active", "inactive"]
    created_at: datetime
    updated_at: datetime


class TeacherListResponse(BaseModel):
    items: List[TeacherResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class TeacherClassAssignmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    teacher_id: str
    class_id: str
    assigned_at: datetime


# Attendance Schemas
class AttendanceCreate(BaseModel):
    student_id: str
    class_id: str
    date: date
    status: Literal["present", "absent"]


class BulkAttendanceRecord(BaseModel):
    student_id: str
    status: Literal["present", "absent"]


class BulkAttendanceCreate(BaseModel):
    class_id: str
    date: date
    records: List[BulkAttendanceRecord]


class AttendanceUpdate(BaseModel):
    status: Literal["present", "absent"]


class AttendanceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    class_id: str
    date: date
    status: Literal["present", "absent"]
    student_first_name: Optional[str] = None
    student_last_name: Optional[str] = None
    class_name: Optional[str] = None
    marked_at: datetime
    last_modified_at: datetime
    created_at: datetime
    updated_at: datetime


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
    total_students: int
    total_school_days: int
    total_present: int
    total_absent: int
    attendance_rate: float


class AttendanceSummaryResponse(BaseModel):
    summaries: List[ClassAttendanceSummary]
    date_from: date
    date_to: date


# Dashboard Schemas
class DashboardStatsResponse(BaseModel):
    total_students: int
    total_teachers: int
    total_classes: int
    today_attendance_rate: Optional[float] = None
    classes_marked_today: int
    classes_pending_today: int


class TodayClassStatus(BaseModel):
    class_id: str
    class_name: str
    grade_level: str
    student_count: int
    marked_count: int
    is_complete: bool
    present_count: int
    absent_count: int


class TodayAttendanceStatusResponse(BaseModel):
    date: date
    classes: List[TodayClassStatus]


# Request body schemas for assignments
class TeacherAssignRequest(BaseModel):
    teacher_id: str


class StudentClassAssignRequest(BaseModel):
    class_id: str