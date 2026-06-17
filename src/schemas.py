from datetime import datetime, date
from typing import Optional, List, Any, Literal
from pydantic import BaseModel, ConfigDict, Field


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


class LoginRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: str = Field(max_length=255)
    password: str = Field(min_length=8, max_length=128)


class EmployeeBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: str = Field(max_length=255)
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    department_id: str
    role: Literal["employee", "manager", "hr_admin", "system_admin"]
    status: Literal["active", "inactive"] = "active"
    hire_date: Optional[date] = None


class EmployeeCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: str = Field(max_length=255)
    password: str = Field(min_length=8, max_length=128)
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    department_id: str
    role: Literal["employee", "manager", "hr_admin", "system_admin"]
    hire_date: Optional[date] = None


class EmployeeUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    department_id: Optional[str] = None
    role: Optional[Literal["employee", "manager", "hr_admin", "system_admin"]] = None
    status: Optional[Literal["active", "inactive"]] = None
    hire_date: Optional[date] = None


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
    status: Literal["active", "inactive"]
    hire_date: Optional[date] = None
    created_at: datetime
    updated_at: datetime


class LoginResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    access_token: str
    token_type: str = "Bearer"
    expires_in: int = 1800
    employee: EmployeeResponse


class EmployeeListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[EmployeeResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class DepartmentBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=100)
    code: str = Field(max_length=10)
    manager_id: Optional[str] = None


class DepartmentCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=100)
    code: str = Field(max_length=10)
    manager_id: Optional[str] = None


class DepartmentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    code: Optional[str] = Field(default=None, max_length=10)
    manager_id: Optional[str] = None


class DepartmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    code: str
    manager_id: Optional[str] = None
    manager_name: Optional[str] = None
    employee_count: int = 0
    created_at: datetime
    updated_at: datetime


class DepartmentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[DepartmentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class AttendanceRecordResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    employee_id: str
    employee_name: Optional[str] = None
    employee_number: Optional[str] = None
    department_name: Optional[str] = None
    date: date
    check_in_time: Optional[datetime] = None
    check_out_time: Optional[datetime] = None
    total_hours: Optional[float] = None
    status: Literal["present", "absent", "late", "half_day", "on_leave"]
    is_late: bool = False
    is_early_checkout: bool = False
    device_info: Optional[dict[str, Any]] = None
    created_at: datetime
    updated_at: datetime


class AttendanceRecordListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AttendanceRecordResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class CheckInRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    employee_id: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    device_info: Optional[dict[str, Any]] = None


class CheckOutRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    employee_id: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    device_info: Optional[dict[str, Any]] = None


class TodayStatusResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    has_checked_in: bool
    has_checked_out: bool
    check_in_time: Optional[datetime] = None
    check_out_time: Optional[datetime] = None
    total_hours: Optional[float] = None
    status: Optional[Literal["not_checked_in", "checked_in", "checked_out"]] = None


class CorrectionBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    employee_id: str
    attendance_record_id: Optional[str] = None
    correction_date: date
    correction_type: Literal["missed_check_in", "missed_check_out", "time_adjustment", "manual_entry"]
    requested_check_in: Optional[datetime] = None
    requested_check_out: Optional[datetime] = None
    reason: str = Field(max_length=500)


class CorrectionCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    employee_id: str
    attendance_record_id: Optional[str] = None
    correction_date: date
    correction_type: Literal["missed_check_in", "missed_check_out", "time_adjustment", "manual_entry"]
    requested_check_in: Optional[datetime] = None
    requested_check_out: Optional[datetime] = None
    reason: str = Field(max_length=500)


class CorrectionReviewRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    review_notes: Optional[str] = Field(default=None, max_length=500)


class CorrectionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    employee_id: str
    employee_name: Optional[str] = None
    attendance_record_id: Optional[str] = None
    correction_date: date
    correction_type: Literal["missed_check_in", "missed_check_out", "time_adjustment", "manual_entry"]
    requested_check_in: Optional[datetime] = None
    requested_check_out: Optional[datetime] = None
    reason: str
    status: Literal["pending", "approved", "rejected"]
    reviewed_by_id: Optional[str] = None
    reviewed_by_name: Optional[str] = None
    review_notes: Optional[str] = None
    reviewed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class CorrectionListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[CorrectionResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class TeamAttendanceSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_employees: int
    present_count: int
    absent_count: int
    late_count: int


class TeamAttendanceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AttendanceRecordResponse]
    total: int
    page: int
    page_size: int
    total_pages: int
    summary: TeamAttendanceSummary


class TeamSummaryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_employees: int
    total_working_days: int
    average_attendance_rate: float
    total_late_arrivals: int
    total_early_checkouts: int
    pending_corrections: int