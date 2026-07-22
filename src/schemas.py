from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal
from datetime import datetime, date

# Error Response Schema
class ErrorResponse(BaseModel):
    status_code: int = Field(example=422)
    error_type: str = Field(example="validation_error")
    message: str = Field(example="Invalid input")
    details: Optional[dict] = None

# Student Schemas
class StudentBase(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    date_of_birth: date
    gender: Literal["male", "female", "other"]
    class_id: str
    parent_name: Optional[str] = Field(None, max_length=200)
    parent_phone: Optional[str] = Field(None, max_length=20)
    parent_email: Optional[str] = Field(None, max_length=100)
    address: Optional[str] = Field(None, max_length=500)
    status: Literal["active", "inactive", "graduated"] = "active"
    notes: Optional[str] = Field(None, max_length=1000)

class StudentRequest(StudentBase):
    pass

class StudentResponse(StudentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    full_name: str
    class_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime

# Class Schemas
class ClassBase(BaseModel):
    name: str = Field(max_length=100)
    grade: str = Field(max_length=20)
    academic_year: str = Field(max_length=20)
    teacher_id: Optional[str] = None
    capacity: int = Field(default=30, ge=1, le=50)
    room_number: Optional[str] = Field(None, max_length=20)

class ClassRequest(ClassBase):
    pass

class ClassResponse(ClassBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    teacher_name: Optional[str] = None
    current_enrollment: int = 0
    created_at: datetime
    updated_at: datetime

# Attendance Schemas
class AttendanceBase(BaseModel):
    student_id: str
    class_id: str
    date: date
    status: Literal["present", "absent", "late", "excused"]
    notes: Optional[str] = Field(None, max_length=500)

class AttendanceRequest(AttendanceBase):
    pass

class AttendanceResponse(AttendanceBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_name: Optional[str] = None
    class_name: Optional[str] = None
    marked_by: Optional[str] = None
    marked_by_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime

class BulkAttendanceRecord(BaseModel):
    student_id: str
    status: Literal["present", "absent", "late", "excused"]

class BulkAttendanceRequest(BaseModel):
    class_id: str
    date: date
    records: List[BulkAttendanceRecord]

class BulkAttendanceResponse(BaseModel):
    marked_count: int
    class_id: str
    date: date

# Staff Schemas
class StaffBase(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    email: str = Field(max_length=100)
    phone: Optional[str] = Field(None, max_length=20)
    role: Literal["admin", "principal", "admissions_officer", "teacher"]
    hire_date: Optional[date] = None
    active: bool = True
    qualifications: Optional[str] = Field(None, max_length=500)
    subjects: Optional[List[str]] = None

class StaffRequest(StaffBase):
    pass

class StaffResponse(StaffBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    employee_id: str
    full_name: str
    classes_assigned: List[str] = []
    created_at: datetime
    updated_at: datetime

# Application Schemas
class ApplicationBase(BaseModel):
    applicant_first_name: str = Field(max_length=100)
    applicant_last_name: str = Field(max_length=100)
    date_of_birth: date
    grade_applied: str = Field(max_length=20)
    parent_name: str = Field(max_length=200)
    parent_email: str = Field(max_length=100)
    parent_phone: Optional[str] = Field(None, max_length=20)
    address: Optional[str] = Field(None, max_length=500)
    previous_school: Optional[str] = Field(None, max_length=200)
    status: Literal["pending", "under_review", "interview_scheduled", "approved", "rejected"] = "pending"
    interview_date: Optional[datetime] = None
    notes: Optional[str] = Field(None, max_length=1000)

class ApplicationRequest(ApplicationBase):
    pass

class ApplicationResponse(ApplicationBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_number: str
    applicant_full_name: str
    created_at: datetime
    updated_at: datetime

# Pagination Response Schemas
class StudentListResponse(BaseModel):
    students: List[StudentResponse]
    total: int
    page: int
    page_size: int

class ClassListResponse(BaseModel):
    classes: List[ClassResponse]

class AttendanceListResponse(BaseModel):
    attendance: List[AttendanceResponse]
    total: int
    page: int
    page_size: int

class StaffListResponse(BaseModel):
    staff: List[StaffResponse]
    total: int
    page: int
    page_size: int

class ApplicationListResponse(BaseModel):
    applications: List[ApplicationResponse]
    total: int
    page: int
    page_size: int