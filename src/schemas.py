from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime, date, time

# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# Attendance Record Schemas
class AttendanceRecordBase(BaseModel):
    user_id: str
    date: date
    status: Literal["present", "absent", "late", "half_day", "sick_leave"]
    check_in_time: Optional[time] = None
    check_out_time: Optional[time] = None
    notes: Optional[str] = Field(None, max_length=500)

class AttendanceRecordCreate(AttendanceRecordBase):
    pass

class AttendanceRecordUpdate(BaseModel):
    status: Optional[Literal["present", "absent", "late", "half_day", "sick_leave"]] = None
    check_in_time: Optional[time] = None
    check_out_time: Optional[time] = None
    notes: Optional[str] = Field(None, max_length=500)

class AttendanceRecordResponse(AttendanceRecordBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_name: Optional[str] = None
    department_name: Optional[str] = None
    approval_status: Literal["pending", "approved", "rejected"]
    approved_by: Optional[str] = None
    approved_by_name: Optional[str] = None
    approved_at: Optional[datetime] = None
    approval_comments: Optional[str] = Field(None, max_length=500)
    created_at: datetime
    updated_at: datetime

# Department Schemas
class DepartmentBase(BaseModel):
    name: str = Field(..., max_length=100)
    code: str = Field(..., max_length=10)
    head_id: Optional[str] = None

class DepartmentCreate(DepartmentBase):
    pass

class DepartmentUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    code: Optional[str] = Field(None, max_length=10)
    head_id: Optional[str] = None

class DepartmentResponse(DepartmentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    head_name: Optional[str] = None
    teacher_count: int = 0
    created_at: datetime
    updated_at: datetime

# User Schemas
class UserBase(BaseModel):
    email: str = Field(..., max_length=255)
    first_name: str = Field(..., max_length=50)
    last_name: str = Field(..., max_length=50)
    employee_id: Optional[str] = Field(None, max_length=20)
    phone: Optional[str] = Field(None, max_length=20)
    role: Literal["teacher", "department_head", "hr_manager", "administrator", "principal"]
    department_id: Optional[str] = None
    status: Literal["active", "inactive"] = "active"
    hire_date: Optional[date] = None

class UserCreate(UserBase):
    pass

class UserUpdate(BaseModel):
    first_name: Optional[str] = Field(None, max_length=50)
    last_name: Optional[str] = Field(None, max_length=50)
    employee_id: Optional[str] = Field(None, max_length=20)
    phone: Optional[str] = Field(None, max_length=20)
    role: Optional[Literal["teacher", "department_head", "hr_manager", "administrator", "principal"]] = None
    department_id: Optional[str] = None
    status: Optional[Literal["active", "inactive"]] = None
    hire_date: Optional[date] = None

class UserResponse(UserBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    full_name: str
    department_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime

# Bulk Approve Request
class BulkApproveRequest(BaseModel):
    record_ids: List[str]
    comments: Optional[str] = Field(None, max_length=500)

# Approval Request
class ApprovalRequest(BaseModel):
    comments: Optional[str] = Field(None, max_length=500)

# Paginated Responses
class PaginatedAttendanceResponse(BaseModel):
    data: List[AttendanceRecordResponse]
    total: int
    page: int
    page_size: int
    total_pages: int

class PaginatedUsersResponse(BaseModel):
    data: List[UserResponse]
    total: int
    page: int
    page_size: int
    total_pages: int

# Bulk Approve Response
class BulkApproveResponse(BaseModel):
    approved_count: int
    failed_records: List[dict[str, str]]

# Attendance Summary Response
class AttendanceSummaryResponse(BaseModel):
    total_days: int
    present_days: int
    absent_days: int
    late_days: int
    half_days: int
    sick_leave_days: int
    attendance_rate: float
    by_department: List[dict[str, Any]]