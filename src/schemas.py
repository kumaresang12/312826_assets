from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal
from datetime import datetime, date, time

# Error Response Schema
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None

# Student Schemas
class StudentBase(BaseModel):
    student_id: str = Field(..., max_length=20)
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    email: str = Field(..., max_length=255)
    department: str = Field(..., max_length=100)
    phone: Optional[str] = Field(None, max_length=20)
    status: Literal["active", "inactive", "graduated"] = "active"

class StudentRequest(StudentBase):
    pass

class StudentUpdate(BaseModel):
    student_id: Optional[str] = Field(None, max_length=20)
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    email: Optional[str] = Field(None, max_length=255)
    department: Optional[str] = Field(None, max_length=100)
    phone: Optional[str] = Field(None, max_length=20)
    status: Optional[Literal["active", "inactive", "graduated"]] = None

class StudentResponse(StudentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

# Instructor Schemas
class InstructorBase(BaseModel):
    employee_id: str = Field(..., max_length=20)
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    email: str = Field(..., max_length=255)
    department: str = Field(..., max_length=100)
    phone: Optional[str] = Field(None, max_length=20)
    status: Literal["active", "inactive"] = "active"

class InstructorRequest(InstructorBase):
    pass

class InstructorUpdate(BaseModel):
    employee_id: Optional[str] = Field(None, max_length=20)
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    email: Optional[str] = Field(None, max_length=255)
    department: Optional[str] = Field(None, max_length=100)
    phone: Optional[str] = Field(None, max_length=20)
    status: Optional[Literal["active", "inactive"]] = None

class InstructorResponse(InstructorBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

# Class Schemas
class ClassBase(BaseModel):
    class_code: str = Field(..., max_length=20)
    class_name: str = Field(..., max_length=200)
    instructor_id: str
    department: str = Field(..., max_length=100)
    start_time: time
    end_time: time
    room: str = Field(..., max_length=50)
    days_of_week: Optional[List[Literal["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]]] = None
    capacity: Optional[int] = Field(None, ge=1)
    status: Literal["active", "completed", "cancelled"] = "active"

class ClassRequest(ClassBase):
    pass

class ClassUpdate(BaseModel):
    class_code: Optional[str] = Field(None, max_length=20)
    class_name: Optional[str] = Field(None, max_length=200)
    instructor_id: Optional[str] = None
    department: Optional[str] = Field(None, max_length=100)
    start_time: Optional[time] = None
    end_time: Optional[time] = None
    room: Optional[str] = Field(None, max_length=50)
    days_of_week: Optional[List[Literal["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]]] = None
    capacity: Optional[int] = Field(None, ge=1)
    status: Optional[Literal["active", "completed", "cancelled"]] = None

class ClassResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    class_code: str
    class_name: str
    instructor_id: str
    instructor_name: str
    department: str
    start_time: time
    end_time: time
    room: str
    days_of_week: Optional[List[str]] = None
    capacity: Optional[int] = None
    status: str
    created_at: datetime
    updated_at: datetime

# Attendance Schemas
class AttendanceBase(BaseModel):
    student_id: str
    class_id: str
    class_date: date
    status: Literal["present", "absent", "late", "excused"]
    recording_method: Literal["manual", "self_checkin", "biometric", "qr_code"]
    check_in_time: Optional[time] = None
    absence_reason: Optional[str] = Field(None, max_length=500)
    instructor_notes: Optional[str] = Field(None, max_length=1000)

class AttendanceRequest(AttendanceBase):
    pass

class AttendanceUpdateRequest(BaseModel):
    status: Literal["present", "absent", "late", "excused"]
    check_in_time: Optional[time] = None
    absence_reason: Optional[str] = Field(None, max_length=500)
    instructor_notes: Optional[str] = Field(None, max_length=1000)

class AttendanceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    student_name: str
    class_id: str
    class_name: str
    class_date: date
    status: str
    recording_method: str
    check_in_time: Optional[time] = None
    absence_reason: Optional[str] = None
    instructor_notes: Optional[str] = None
    recorded_at: datetime
    created_at: datetime
    updated_at: datetime

# Paginated Response Schemas
class StudentListResponse(BaseModel):
    items: List[StudentResponse]
    total: int
    page: int
    page_size: int

class InstructorListResponse(BaseModel):
    items: List[InstructorResponse]
    total: int
    page: int
    page_size: int

class ClassListResponse(BaseModel):
    items: List[ClassResponse]
    total: int
    page: int
    page_size: int

class AttendanceListResponse(BaseModel):
    items: List[AttendanceResponse]
    total: int
    page: int
    page_size: int