from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, ConfigDict, Field


class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


class LoginRequest(BaseModel):
    email: str = Field(..., max_length=255)
    password: str = Field(..., min_length=8, max_length=128)


class LoginResponse(BaseModel):
    access_token: str
    token_type: str = "Bearer"
    expires_in: int = 1800
    employee_id: str
    role: Literal["employee", "manager", "hr_admin", "system_admin"]


class EmployeeBase(BaseModel):
    email: str = Field(..., max_length=255)
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    department_id: str
    role: Literal["employee", "manager", "hr_admin", "system_admin"]
    phone: Optional[str] = Field(default=None, max_length=20)
    hire_date: Optional[date] = None


class EmployeeCreateRequest(EmployeeBase):
    password: str = Field(..., min_length=8, max_length=128)


class EmployeeUpdateRequest(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    department_id: Optional[str] = None
    role: Optional[Literal["employee", "manager", "hr_admin", "system_admin"]] = None
    phone: Optional[str] = Field(default=None, max_length=20)
    status: Optional[Literal["active", "inactive"]] = None


class EmployeeResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    employee_number: str
    email: str
    first_name: str
    last_name: str
    department_id: str
    department_name: Optional[str] = None
    role: Literal["employee", "manager", "hr_admin", "system_admin"]
    phone: Optional[str] = None
    hire_date: Optional[date] = None
    status: Literal["active", "inactive"]
    created_at: datetime
    updated_at: datetime


class EmployeeListResponse(BaseModel):
    items: List[EmployeeResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class CheckInRequest(BaseModel):
    employee_id: str
    notes: Optional[str] = Field(default=None, max_length=500)


class CheckOutRequest(BaseModel):
    employee_id: str
    notes: Optional[str] = Field(default=None, max_length=500)


class AttendanceRecordResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    employee_id: str
    employee_name: Optional[str] = None
    date: date
    check_in_time: Optional[datetime] = None
    check_out_time: Optional[datetime] = None
    duration_minutes: Optional[int] = None
    status: Literal["present", "late", "early_checkout", "absent"]
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class AttendanceRecordListResponse(BaseModel):
    items: List[AttendanceRecordResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class TodayAttendanceResponse(BaseModel):
    has_checked_in: bool
    has_checked_out: bool
    check_in_time: Optional[datetime] = None
    check_out_time: Optional[datetime] = None
    duration_minutes: Optional[int] = None
    status: Optional[Literal["not_checked_in", "checked_in", "checked_out"]] = None


class CorrectionRequestCreateRequest(BaseModel):
    employee_id: str
    attendance_record_id: str
    correction_type: Literal["check_in", "check_out", "both"]
    requested_check_in_time: Optional[datetime] = None
    requested_check_out_time: Optional[datetime] = None
    requested_time: datetime
    reason: str = Field(..., max_length=1000)


class CorrectionRequestUpdateRequest(BaseModel):
    status: Literal["approved", "rejected"]
    reviewer_notes: Optional[str] = Field(default=None, max_length=500)


class CorrectionRequestResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    employee_id: str
    employee_name: Optional[str] = None
    attendance_record_id: str
    attendance_date: Optional[date] = None
    correction_type: Literal["check_in", "check_out", "both"]
    requested_check_in_time: Optional[datetime] = None
    requested_check_out_time: Optional[datetime] = None
    reason: str
    status: Literal["pending", "approved", "rejected"]
    reviewed_by: Optional[str] = None
    reviewer_name: Optional[str] = None
    reviewer_notes: Optional[str] = None
    reviewed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class CorrectionRequestListResponse(BaseModel):
    items: List[CorrectionRequestResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class DepartmentBase(BaseModel):
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    manager_id: Optional[str] = None


class DepartmentCreateRequest(DepartmentBase):
    pass


class DepartmentUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    manager_id: Optional[str] = None


class DepartmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    manager_id: Optional[str] = None
    manager_name: Optional[str] = None
    employee_count: int = 0
    created_at: datetime
    updated_at: datetime


class DepartmentListResponse(BaseModel):
    items: List[DepartmentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class DashboardSummaryResponse(BaseModel):
    date: date
    total_employees: int
    checked_in_count: int
    checked_out_count: int
    late_count: int
    absent_count: int
    pending_corrections: int