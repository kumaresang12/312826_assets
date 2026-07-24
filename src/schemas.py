from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal
from datetime import datetime, date

# Error Response Schema
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None

# User Schemas
class UserBase(BaseModel):
    email: str = Field(..., max_length=255)
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    role: Literal["teacher", "student", "admin"]
    phone: Optional[str] = Field(None, max_length=20)
    status: Literal["active", "inactive"] = "active"

class UserCreate(UserBase):
    pass

class UserUpdate(BaseModel):
    email: Optional[str] = Field(None, max_length=255)
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    role: Optional[Literal["teacher", "student", "admin"]] = None
    phone: Optional[str] = Field(None, max_length=20)
    status: Optional[Literal["active", "inactive"]] = None

class UserResponse(UserBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

# Class Schemas
class ClassBase(BaseModel):
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(None, max_length=500)
    teacher_id: str
    schedule: str = Field(..., max_length=100)
    capacity: int = Field(..., ge=1, le=100)
    status: Literal["active", "archived"] = "active"

class ClassCreate(ClassBase):
    pass

class ClassUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=200)
    description: Optional[str] = Field(None, max_length=500)
    teacher_id: Optional[str] = None
    schedule: Optional[str] = Field(None, max_length=100)
    capacity: Optional[int] = Field(None, ge=1, le=100)
    status: Optional[Literal["active", "archived"]] = None

class ClassResponse(ClassBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    teacher_name: str
    enrolled_count: int
    created_at: datetime
    updated_at: datetime

# Enrollment Schemas
class EnrollmentBase(BaseModel):
    student_id: str
    class_id: str

class EnrollmentCreate(EnrollmentBase):
    pass

class EnrollmentResponse(EnrollmentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_name: str
    class_name: str
    status: Literal["active", "dropped"]
    enrolled_at: datetime

# Attendance Schemas
class AttendanceBase(BaseModel):
    student_id: str
    class_id: str
    date: date
    status: Literal["present", "absent", "late", "excused"]
    notes: Optional[str] = Field(None, max_length=300)

class AttendanceCreate(AttendanceBase):
    pass

class AttendanceUpdate(BaseModel):
    student_id: Optional[str] = None
    class_id: Optional[str] = None
    date: Optional[date] = None
    status: Optional[Literal["present", "absent", "late", "excused"]] = None
    notes: Optional[str] = Field(None, max_length=300)

class AttendanceResponse(AttendanceBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_name: str
    class_name: str
    marked_by: str
    marked_by_name: str
    created_at: datetime
    updated_at: datetime

# Correction Request Schemas
class CorrectionRequestBase(BaseModel):
    attendance_id: str
    requested_status: Literal["present", "absent", "late", "excused"]
    reason: str = Field(..., max_length=500)
    supporting_documents: Optional[str] = Field(None, max_length=1000)

class CorrectionRequestCreate(CorrectionRequestBase):
    pass

class CorrectionRequestResponse(CorrectionRequestBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    student_name: str
    class_name: str
    attendance_date: date
    original_status: Literal["present", "absent", "late", "excused"]
    status: Literal["pending", "approved", "rejected"]
    admin_notes: Optional[str] = Field(None, max_length=500)
    reviewed_by: Optional[str] = None
    reviewed_at: Optional[datetime] = None
    created_at: datetime

# Admin Action Schemas
class AdminActionRequest(BaseModel):
    admin_notes: str = Field(..., max_length=500)

# Attendance Summary Schemas
class ClassBreakdownItem(BaseModel):
    class_id: str
    class_name: str
    present: int
    absent: int
    late: int
    excused: int
    rate: float

class AttendanceSummaryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_days: int
    present_days: int
    absent_days: int
    late_days: int
    excused_days: int
    attendance_rate: float
    class_breakdown: List[ClassBreakdownItem]