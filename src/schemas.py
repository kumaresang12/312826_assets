from datetime import date, datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Employee Schemas
class EmployeeBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: str = Field(..., max_length=255)
    full_name: str = Field(..., max_length=200)
    department: str = Field(..., max_length=100)
    role: Literal["employee", "manager", "admin"]
    manager_id: Optional[str] = None
    phone: Optional[str] = Field(default=None, max_length=20)
    hire_date: date


class EmployeeCreate(EmployeeBase):
    pass


class EmployeeUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    full_name: Optional[str] = Field(default=None, max_length=200)
    department: Optional[str] = Field(default=None, max_length=100)
    role: Optional[Literal["employee", "manager", "admin"]] = None
    manager_id: Optional[str] = None
    phone: Optional[str] = Field(default=None, max_length=20)
    status: Optional[Literal["active", "inactive"]] = None


class EmployeeResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    full_name: str
    department: str
    role: Literal["employee", "manager", "admin"]
    manager_id: Optional[str] = None
    manager_name: Optional[str] = None
    phone: Optional[str] = None
    hire_date: date
    status: Literal["active", "inactive"]
    created_at: datetime
    updated_at: datetime


class EmployeeListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[EmployeeResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Attendance Schemas
class CheckInRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    employee_id: str
    notes: Optional[str] = Field(default=None, max_length=500)


class CheckOutRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    notes: Optional[str] = Field(default=None, max_length=500)


class AttendanceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    employee_id: str
    employee_name: str
    date: date
    check_in_time: Optional[datetime] = None
    check_out_time: Optional[datetime] = None
    hours_worked: Optional[float] = None
    status: Literal["checked_in", "checked_out", "absent"]
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class AttendanceListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AttendanceResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class AttendanceSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    date: date
    total_employees: int
    checked_in: int
    checked_out: int
    absent: int
    on_leave: int
    average_hours_worked: Optional[float] = None


# Leave Request Schemas
class LeaveRequestBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    employee_id: str
    leave_type: Literal["annual", "sick", "personal", "unpaid"]
    start_date: date
    end_date: date
    reason: str = Field(..., max_length=1000)


class LeaveRequestCreate(LeaveRequestBase):
    pass


class LeaveRequestUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    leave_type: Optional[Literal["annual", "sick", "personal", "unpaid"]] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    reason: Optional[str] = Field(default=None, max_length=1000)


class LeaveDecisionRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    reviewer_id: str
    comment: Optional[str] = Field(default=None, max_length=1000)


class LeaveRequestResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    employee_id: str
    employee_name: str
    leave_type: Literal["annual", "sick", "personal", "unpaid"]
    start_date: date
    end_date: date
    total_days: int
    reason: str
    status: Literal["pending", "approved", "rejected", "changes_requested"]
    reviewer_id: Optional[str] = None
    reviewer_name: Optional[str] = None
    reviewer_comment: Optional[str] = None
    reviewed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class LeaveRequestListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[LeaveRequestResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Leave Balance Schemas
class LeaveBalanceUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    year: Optional[int] = Field(default=None, ge=2020, le=2100)
    annual_total: Optional[float] = Field(default=None, ge=0)
    sick_total: Optional[float] = Field(default=None, ge=0)
    personal_total: Optional[float] = Field(default=None, ge=0)


class LeaveBalanceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    employee_id: str
    employee_name: str
    year: int
    annual_total: float
    annual_used: float
    annual_remaining: float
    sick_total: float
    sick_used: float
    sick_remaining: float
    personal_total: float
    personal_used: float
    personal_remaining: float
    created_at: datetime
    updated_at: datetime


class LeaveBalanceListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[LeaveBalanceResponse]
    total: int
    page: int
    page_size: int
    total_pages: int