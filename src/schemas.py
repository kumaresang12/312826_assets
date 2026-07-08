from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal
from datetime import datetime, date

class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None

# User Schemas
class UserBase(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    email: str = Field(max_length=255)
    role: Literal["ADMIN", "TEACHER"]
    status: Literal["ACTIVE", "INACTIVE"] = "ACTIVE"
    phone: Optional[str] = Field(default=None, max_length=20)

class CreateUserRequest(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    email: str = Field(max_length=255)
    role: Literal["ADMIN", "TEACHER"]
    password: str = Field(min_length=8)
    phone: Optional[str] = Field(default=None, max_length=20)

class UpdateUserRequest(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    email: Optional[str] = Field(default=None, max_length=255)
    status: Optional[Literal["ACTIVE", "INACTIVE"]] = None
    phone: Optional[str] = Field(default=None, max_length=20)

class User(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    first_name: str
    last_name: str
    email: str
    role: Literal["ADMIN", "TEACHER"]
    status: Literal["ACTIVE", "INACTIVE"]
    phone: Optional[str] = None
    created_at: datetime
    updated_at: datetime

# Class Schemas
class ClassBase(BaseModel):
    name: str = Field(max_length=100)
    grade: str = Field(max_length=20)
    section: Optional[str] = Field(default=None, max_length=10)
    teacher_id: str
    description: Optional[str] = Field(default=None, max_length=500)

class CreateClassRequest(BaseModel):
    name: str = Field(max_length=100)
    grade: str = Field(max_length=20)
    section: Optional[str] = Field(default=None, max_length=10)
    teacher_id: str
    description: Optional[str] = Field(default=None, max_length=500)

class UpdateClassRequest(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    grade: Optional[str] = Field(default=None, max_length=20)
    section: Optional[str] = Field(default=None, max_length=10)
    teacher_id: Optional[str] = None
    description: Optional[str] = Field(default=None, max_length=500)

class Class(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    grade: str
    section: Optional[str] = None
    teacher_id: str
    teacher_name: str
    student_count: int
    description: Optional[str] = None
    created_at: datetime
    updated_at: datetime

# Student Schemas
class StudentBase(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    class_id: str
    date_of_birth: Optional[date] = None
    parent_email: Optional[str] = Field(default=None, max_length=255)
    parent_phone: Optional[str] = Field(default=None, max_length=20)

class CreateStudentRequest(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    class_id: str
    date_of_birth: Optional[date] = None
    parent_email: Optional[str] = Field(default=None, max_length=255)
    parent_phone: Optional[str] = Field(default=None, max_length=20)

class UpdateStudentRequest(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    class_id: Optional[str] = None
    date_of_birth: Optional[date] = None
    parent_email: Optional[str] = Field(default=None, max_length=255)
    parent_phone: Optional[str] = Field(default=None, max_length=20)

class Student(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_number: str
    first_name: str
    last_name: str
    class_id: str
    class_name: str
    grade: str
    date_of_birth: Optional[date] = None
    parent_email: Optional[str] = None
    parent_phone: Optional[str] = None
    created_at: datetime
    updated_at: datetime

# Attendance Schemas
class AttendanceRecordBase(BaseModel):
    student_id: str
    date: date
    status: Literal["PRESENT", "ABSENT"]
    marked_by: str
    notes: Optional[str] = Field(default=None, max_length=500)

class CreateAttendanceRequest(BaseModel):
    student_id: str
    date: date
    status: Literal["PRESENT", "ABSENT"]
    marked_by: str
    notes: Optional[str] = Field(default=None, max_length=500)

class UpdateAttendanceRequest(BaseModel):
    status: Optional[Literal["PRESENT", "ABSENT"]] = None
    notes: Optional[str] = Field(default=None, max_length=500)

class AttendanceRecord(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    student_name: str
    class_id: str
    class_name: str
    date: date
    status: Literal["PRESENT", "ABSENT"]
    marked_by: str
    marked_by_name: str
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime

class BulkAttendanceRequest(BaseModel):
    class_id: str
    date: date
    marked_by: str
    records: List[dict]

# Report Schemas
class DailyReport(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    date: date
    summary: dict
    class_reports: List[dict]

class SummaryReport(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    date_from: date
    date_to: date
    summary: dict
    student_summaries: List[dict]