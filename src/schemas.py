from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal
from datetime import datetime, date
from decimal import Decimal

class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None

# Employee schemas
class EmployeeBase(BaseModel):
    employee_id: str = Field(max_length=20)
    first_name: str = Field(max_length=50)
    last_name: str = Field(max_length=50)
    email: str = Field(max_length=100)
    phone: Optional[str] = Field(None, max_length=20)
    department: str = Field(max_length=50)
    role: Literal["employee", "manager", "hr_admin", "system_admin"]
    manager_id: Optional[str] = None
    hire_date: Optional[date] = None

class EmployeeCreate(EmployeeBase):
    pass

class EmployeeUpdate(BaseModel):
    employee_id: Optional[str] = Field(None, max_length=20)
    first_name: Optional[str] = Field(None, max_length=50)
    last_name: Optional[str] = Field(None, max_length=50)
    email: Optional[str] = Field(None, max_length=100)
    phone: Optional[str] = Field(None, max_length=20)
    department: Optional[str] = Field(None, max_length=50)
    role: Optional[Literal["employee", "manager", "hr_admin", "system_admin"]] = None
    manager_id: Optional[str] = None
    hire_date: Optional[date] = None

class EmployeeResponse(EmployeeBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    manager_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime

# Leave Request schemas
class LeaveRequestBase(BaseModel):
    employee_id: str
    leave_type: Literal["annual", "sick", "maternity", "paternity", "compassionate"]
    start_date: date
    end_date: date
    reason: str = Field(max_length=500)
    comments: Optional[str] = Field(None, max_length=1000)
    half_day: bool = False
    return_to_work_plan: Optional[str] = Field(None, max_length=1000)

class LeaveRequestRequest(LeaveRequestBase):
    pass

class LeaveRequestResponse(LeaveRequestBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    employee_name: str
    days_requested: Decimal
    status: Literal["pending", "approved", "rejected", "cancelled"]
    approved_by: Optional[str] = None
    approved_at: Optional[datetime] = None
    rejection_reason: Optional[str] = None
    created_at: datetime
    updated_at: datetime

# Leave Balance schemas
class LeaveBalanceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    leave_type: Literal["annual", "sick", "maternity", "paternity", "compassionate"]
    total_days: Decimal
    used_days: Decimal
    remaining_days: Decimal
    accrued_this_year: Decimal
    carried_over: Optional[Decimal] = None

# Calendar Event schemas
class CalendarEventResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    employee_id: str
    employee_name: str
    department: Optional[str] = None
    leave_type: Literal["annual", "sick", "maternity", "paternity", "compassionate"]
    start_date: date
    end_date: date
    status: Literal["pending", "approved", "rejected", "cancelled"]
    half_day: Optional[bool] = None

# Approval schemas
class ApprovalResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    leave_request_id: str
    employee_name: str
    department: Optional[str] = None
    leave_type: Literal["annual", "sick", "maternity", "paternity", "compassionate"]
    start_date: date
    end_date: date
    days_requested: Decimal
    approval_level: Literal["manager", "hr"]
    due_at: datetime
    is_overdue: bool
    reason: Optional[str] = None
    submitted_at: datetime

# Blackout Date schemas
class BlackoutDateBase(BaseModel):
    start_date: date
    end_date: date
    reason: str = Field(max_length=200)
    department: Optional[str] = Field(None, max_length=50)
    applies_to_all: bool = True

class BlackoutDateRequest(BlackoutDateBase):
    pass

class BlackoutDateResponse(BlackoutDateBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_by: Optional[str] = None
    created_at: datetime
    updated_at: datetime

# Action schemas
class ApprovalAction(BaseModel):
    approver_id: str
    comments: Optional[str] = Field(None, max_length=500)

class RejectionAction(BaseModel):
    approver_id: str
    reason: str = Field(max_length=500)