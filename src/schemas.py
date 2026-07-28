from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal
from datetime import datetime, date
from decimal import Decimal

class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None

class EmployeeBase(BaseModel):
    employee_id: str
    first_name: str
    last_name: str
    email: str
    department: str
    position: str
    manager_id: Optional[str] = None
    hire_date: date
    status: Literal['active', 'inactive', 'probation']

class EmployeeResponse(EmployeeBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    manager_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime

class LeaveRequestBase(BaseModel):
    leave_type: str
    start_date: date
    end_date: date
    reason: str = Field(max_length=2000)
    half_day: bool = False

class LeaveRequestCreate(LeaveRequestBase):
    pass

class LeaveRequestUpdate(BaseModel):
    leave_type: Optional[str] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    reason: Optional[str] = Field(None, max_length=2000)
    half_day: Optional[bool] = None

class LeaveRequestResponse(LeaveRequestBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    employee_id: str
    employee_name: str
    total_days: Decimal
    status: Literal['DRAFT', 'SUBMITTED', 'MANAGER_REVIEW', 'APPROVED', 'DENIED', 'ESCALATED']
    approver_id: Optional[str] = None
    approver_name: Optional[str] = None
    approval_comments: Optional[str] = None
    approved_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

class LeaveBalanceUpdate(BaseModel):
    annual_allocation: Optional[Decimal] = Field(None, ge=0)
    carryover_days: Optional[Decimal] = Field(None, ge=0)
    adjustment_reason: Optional[str] = Field(None, max_length=500)

class LeaveBalanceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    employee_id: str
    employee_name: str
    leave_type: str
    annual_allocation: Decimal
    used_days: Decimal
    pending_days: Decimal
    available_days: Decimal
    carryover_days: Decimal
    fiscal_year: int
    created_at: datetime
    updated_at: datetime

class LeaveTypeResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    code: str
    is_paid: bool
    requires_documentation: bool
    notice_period_days: int
    max_consecutive_days: Optional[int] = None
    created_at: datetime
    updated_at: datetime

class NotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    employee_id: str
    type: Literal['leave_request_submitted', 'leave_request_approved', 'leave_request_denied', 'leave_balance_low', 'manager_approval_required']
    title: str
    message: str
    is_read: bool
    related_request_id: Optional[str] = None
    created_at: datetime
    updated_at: datetime

class ApprovalRequest(BaseModel):
    comments: str = Field(max_length=1000)