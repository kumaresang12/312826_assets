from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict, EmailStr


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Student Schemas
class StudentBase(BaseModel):
    name: str = Field(..., max_length=100)
    roll_number: str = Field(..., max_length=20)
    class_name: str = Field(..., max_length=10)
    section: str = Field(..., max_length=5)
    date_of_birth: Optional[date] = None
    parent_contact: Optional[str] = Field(default=None, max_length=20)
    status: Literal["active", "inactive"] = "active"


class StudentCreate(BaseModel):
    name: str = Field(..., max_length=100)
    roll_number: str = Field(..., max_length=20)
    class_name: str = Field(..., max_length=10)
    section: str = Field(..., max_length=5)
    date_of_birth: Optional[date] = None
    parent_contact: Optional[str] = Field(default=None, max_length=20)
    status: Literal["active", "inactive"] = "active"


class StudentUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    roll_number: Optional[str] = Field(default=None, max_length=20)
    class_name: Optional[str] = Field(default=None, max_length=10)
    section: Optional[str] = Field(default=None, max_length=5)
    date_of_birth: Optional[date] = None
    parent_contact: Optional[str] = Field(default=None, max_length=20)
    status: Optional[Literal["active", "inactive"]] = None


class StudentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    roll_number: str
    class_name: str
    section: str
    date_of_birth: Optional[date] = None
    parent_contact: Optional[str] = None
    status: Literal["active", "inactive"]
    created_at: datetime
    updated_at: datetime


class StudentListResponse(BaseModel):
    items: List[StudentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Teacher Schemas
class TeacherBase(BaseModel):
    first_name: str = Field(..., max_length=50)
    last_name: str = Field(..., max_length=50)
    email: str = Field(..., max_length=100)
    phone: Optional[str] = Field(default=None, max_length=20)
    status: Literal["active", "inactive"] = "active"


class TeacherCreate(BaseModel):
    first_name: str = Field(..., max_length=50)
    last_name: str = Field(..., max_length=50)
    email: str = Field(..., max_length=100)
    phone: Optional[str] = Field(default=None, max_length=20)
    status: Literal["active", "inactive"] = "active"


class TeacherUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=50)
    last_name: Optional[str] = Field(default=None, max_length=50)
    email: Optional[str] = Field(default=None, max_length=100)
    phone: Optional[str] = Field(default=None, max_length=20)
    status: Optional[Literal["active", "inactive"]] = None


class TeacherResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    first_name: str
    last_name: str
    full_name: str
    email: str
    phone: Optional[str] = None
    status: Literal["active", "inactive"]
    assigned_classes_count: int
    created_at: datetime
    updated_at: datetime


class TeacherListResponse(BaseModel):
    items: List[TeacherResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# ClassSection Schemas
class ClassSectionBase(BaseModel):
    class_name: str = Field(..., max_length=10)
    section: str = Field(..., max_length=5)
    strength: int = Field(default=0, ge=0)
    room_number: Optional[str] = Field(default=None, max_length=20)
    teacher_id: Optional[str] = None
    academic_year: str = Field(..., max_length=10)


class ClassSectionCreate(BaseModel):
    class_name: str = Field(..., max_length=10)
    section: str = Field(..., max_length=5)
    strength: int = Field(default=0, ge=0)
    room_number: Optional[str] = Field(default=None, max_length=20)
    teacher_id: Optional[str] = None
    academic_year: str = Field(..., max_length=10)


class ClassSectionUpdate(BaseModel):
    class_name: Optional[str] = Field(default=None, max_length=10)
    section: Optional[str] = Field(default=None, max_length=5)
    strength: Optional[int] = Field(default=None, ge=0)
    room_number: Optional[str] = Field(default=None, max_length=20)
    teacher_id: Optional[str] = None
    academic_year: Optional[str] = Field(default=None, max_length=10)


class ClassSectionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    class_name: str
    section: str
    strength: int
    room_number: Optional[str] = None
    teacher_id: Optional[str] = None
    teacher_name: Optional[str] = None
    academic_year: str
    created_at: datetime
    updated_at: datetime


class ClassSectionListResponse(BaseModel):
    items: List[ClassSectionResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class ClassSectionStudentsResponse(BaseModel):
    items: List[StudentResponse]
    total: int


# Attendance Schemas
class AttendanceCreate(BaseModel):
    student_id: str
    class_section_id: str
    date: date
    status: Literal["present", "absent", "leave", "half_day"]
    remarks: Optional[str] = Field(default=None, max_length=255)


class AttendanceUpdate(BaseModel):
    status: Literal["present", "absent", "leave", "half_day"]
    remarks: Optional[str] = Field(default=None, max_length=255)
    correction_reason: str = Field(..., max_length=255)


class AttendanceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    student_name: str
    student_roll_number: str
    class_section_id: str
    class_name: str
    section: str
    date: date
    status: Literal["present", "absent", "leave", "half_day"]
    remarks: Optional[str] = None
    submitted_at: datetime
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
    status: Literal["present", "absent", "leave", "half_day"]
    remarks: Optional[str] = Field(default=None, max_length=255)


class BulkAttendanceCreate(BaseModel):
    class_section_id: str
    date: date
    class_remarks: Optional[str] = Field(default=None, max_length=255)
    records: List[BulkAttendanceRecord]


class BulkAttendanceResponse(BaseModel):
    message: str
    records_created: int
    records_updated: int


class DateRange(BaseModel):
    from_date: date = Field(..., alias="from")
    to_date: date = Field(..., alias="to")

    model_config = ConfigDict(populate_by_name=True)


class AttendanceSummary(BaseModel):
    total_students: int
    total_present: int
    total_absent: int
    total_leave: int
    total_half_day: int
    attendance_percentage: float
    date_range: dict[str, str]


# Dashboard Schemas
class DashboardStats(BaseModel):
    total_students: int
    total_teachers: int
    total_class_sections: int
    today_attendance_percentage: Optional[float] = None
    today_present: int
    today_absent: int
    classes_submitted_today: int
    classes_pending_today: int


class RecentAttendanceItem(BaseModel):
    class_section_id: str
    class_name: str
    section: str
    date: date
    present_count: int
    absent_count: int
    total_count: int
    submitted_at: datetime


class RecentAttendanceResponse(BaseModel):
    items: List[RecentAttendanceItem]


# Health Check
class HealthResponse(BaseModel):
    status: str