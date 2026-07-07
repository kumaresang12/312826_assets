from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime, date, time
from decimal import Decimal

class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# Employee Schemas
class EmployeeBase(BaseModel):
    employee_number: str = Field(max_length=20)
    first_name: str = Field(max_length=50)
    last_name: str = Field(max_length=50)
    email: str = Field(max_length=100)
    phone: Optional[str] = Field(None, max_length=20)
    department: str = Field(max_length=100)
    job_title: Optional[str] = Field(None, max_length=100)
    employee_group: Literal["full_time", "part_time", "contractor", "union", "exempt", "non_exempt"]
    hourly_rate: Decimal = Field(ge=0)
    overtime_eligible: bool = True
    hire_date: Optional[date] = None
    status: Literal["active", "inactive"] = "active"

class EmployeeRequest(EmployeeBase):
    pass

class EmployeeResponse(EmployeeBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    full_name: str
    created_at: datetime
    updated_at: datetime

# Attendance Schemas
class AttendanceBase(BaseModel):
    employee_id: str
    punch_type: Literal["clock_in", "clock_out", "break_start", "break_end"]
    punch_time: datetime
    location_lat: Optional[Decimal] = None
    location_lng: Optional[Decimal] = None
    notes: Optional[str] = Field(None, max_length=500)

class AttendanceRequest(AttendanceBase):
    pass

class AttendanceUpdateRequest(BaseModel):
    punch_time: Optional[datetime] = None
    notes: Optional[str] = Field(None, max_length=500)
    approval_reason: Optional[str] = Field(None, max_length=500)

class AttendanceResponse(AttendanceBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    employee_name: str
    status: Literal["present", "absent", "late", "early_departure"]
    hours_worked: Optional[Decimal] = None
    overtime_hours: Optional[Decimal] = None
    approval_reason: Optional[str] = Field(None, max_length=500)
    created_at: datetime
    updated_at: datetime

# Schedule Schemas
class ScheduleBase(BaseModel):
    employee_id: str
    shift_date: date
    start_time: time
    end_time: time
    break_duration_minutes: int = Field(30, ge=0)
    notes: Optional[str] = Field(None, max_length=500)

class ScheduleRequest(ScheduleBase):
    pass

class ScheduleResponse(ScheduleBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    employee_name: str
    scheduled_hours: Decimal
    created_at: datetime
    updated_at: datetime

# Overtime Request Schemas
class OvertimeRequestBase(BaseModel):
    employee_id: str
    request_date: date
    overtime_hours: Decimal = Field(ge=0.25)
    reason: str = Field(max_length=500)
    urgency: Literal["low", "medium", "high"] = "medium"

class OvertimeRequestRequest(OvertimeRequestBase):
    pass

class OvertimeRequestUpdateRequest(BaseModel):
    status: Optional[Literal["approved", "rejected"]] = None
    approval_notes: Optional[str] = Field(None, max_length=500)

class OvertimeRequestResponse(OvertimeRequestBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    employee_name: str
    status: Literal["pending", "approved", "rejected"] = "pending"
    approval_notes: Optional[str] = Field(None, max_length=500)
    approved_by: Optional[str] = None
    approved_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

# Report Schemas
class AttendanceSummaryEmployee(BaseModel):
    employee_id: str
    employee_name: str
    department: str
    total_hours: Decimal
    overtime_hours: Decimal
    days_present: int
    days_absent: int
    late_count: int

class AttendanceSummaryReport(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    date_from: date
    date_to: date
    total_employees: int
    summary_by_employee: List[AttendanceSummaryEmployee]