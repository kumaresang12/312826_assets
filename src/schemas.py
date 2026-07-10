from datetime import date, datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Class Schemas
class ClassBase(BaseModel):
    name: str = Field(..., max_length=200)
    code: str = Field(..., max_length=50)
    description: Optional[str] = None
    schedule: Optional[str] = Field(default=None, max_length=500)
    capacity: Optional[int] = Field(default=None, ge=1, le=100)
    academic_year: str = Field(..., max_length=20)


class ClassCreate(ClassBase):
    pass


class ClassUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    code: Optional[str] = Field(default=None, max_length=50)
    description: Optional[str] = None
    schedule: Optional[str] = Field(default=None, max_length=500)
    capacity: Optional[int] = Field(default=None, ge=1, le=100)
    academic_year: Optional[str] = Field(default=None, max_length=20)
    is_active: Optional[bool] = None


class ClassResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    name: str
    code: str
    description: Optional[str] = None
    schedule: Optional[str] = None
    capacity: Optional[int] = None
    academic_year: str
    is_active: bool
    student_count: int
    created_at: datetime
    updated_at: datetime


class ClassListResponse(BaseModel):
    items: List[ClassResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Student Schemas
class StudentBase(BaseModel):
    student_number: str = Field(..., max_length=50)
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    date_of_birth: Optional[date] = None
    email: Optional[str] = Field(default=None, max_length=255)


class StudentCreate(StudentBase):
    pass


class StudentUpdate(BaseModel):
    student_number: Optional[str] = Field(default=None, max_length=50)
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    date_of_birth: Optional[date] = None
    email: Optional[str] = Field(default=None, max_length=255)
    is_active: Optional[bool] = None


class StudentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    student_number: str
    first_name: str
    last_name: str
    date_of_birth: Optional[date] = None
    email: Optional[str] = None
    is_active: bool
    created_at: datetime
    updated_at: datetime


class StudentListResponse(BaseModel):
    items: List[StudentResponse]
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
    class_id: str
    enrolled_date: date
    withdrawn_date: Optional[date] = None
    status: Literal["ACTIVE", "WITHDRAWN"]
    student: StudentResponse
    created_at: datetime
    updated_at: datetime


class ClassRosterResponse(BaseModel):
    class_id: str
    class_name: str
    items: List[EnrollmentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Attendance Schemas
class AttendanceRecordInput(BaseModel):
    student_id: str
    status: Literal["PRESENT", "ABSENT"]


class AttendanceSubmit(BaseModel):
    date: date
    records: List[AttendanceRecordInput]


class AttendanceSubmitResponse(BaseModel):
    class_id: str
    date: date
    record_count: int
    present_count: int
    absent_count: int
    submitted_at: datetime


class AttendanceUpdate(BaseModel):
    status: Literal["PRESENT", "ABSENT"]
    notes: Optional[str] = Field(default=None, max_length=500)


class AttendanceRecordResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    student_id: str
    class_id: str
    date: date
    status: Literal["PRESENT", "ABSENT"]
    notes: Optional[str] = None
    student_name: str
    created_at: datetime
    updated_at: datetime


class ClassAttendanceResponse(BaseModel):
    class_id: str
    class_name: str
    date: date
    is_submitted: bool
    records: List[AttendanceRecordResponse]
    present_count: int
    absent_count: int
    total_students: int


class AttendanceHistoryResponse(BaseModel):
    student_id: str
    student_name: str
    items: List[AttendanceRecordResponse]
    total: int
    present_count: int
    absent_count: int
    attendance_percentage: float
    page: int
    page_size: int
    total_pages: int


class DailyAttendanceSummary(BaseModel):
    date: date
    present_count: int
    absent_count: int
    total_students: int
    attendance_percentage: float


class ClassAttendanceHistoryResponse(BaseModel):
    class_id: str
    class_name: str
    items: List[DailyAttendanceSummary]
    total: int
    page: int
    page_size: int
    total_pages: int