from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime, date
from decimal import Decimal

# Base schemas
class LeaveRequestBase(BaseModel):
    leave_type_id: str = Field(..., description="UUID of the leave type")
    start_date: date
    end_date: date
    reason: str = Field(..., max_length=500)
    comments: Optional[str] = Field(None, max_length=1000)
    half_day_type: Optional[Literal["morning", "afternoon"]] = None

class LeaveRequestCreate(LeaveRequestBase):
    pass

class LeaveRequestUpdate(BaseModel):
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    reason: Optional[str] = Field(None, max_length=500)
    comments: Optional[str] = Field(None, max_length=1000)
    half_day_type: Optional[Literal["morning", "afternoon"]] = None

class LeaveRequestResponse(LeaveRequestBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    employee_id: str
    employee_name: Optional[str] = None
    leave_type_name: Optional[str] = None
    duration_days: Optional[Decimal] = None
    status: Literal["draft", "submitted", "pending_approval", "approved", "rejected", "returned", "cancelled", "processed"]
    approver_comments: Optional[str] = None
    workday_absence_id: Optional[str] = None
    created_at: datetime
    updated_at: datetime

# Leave Balance schemas
class LeaveBalanceBase(BaseModel):
    employee_id: str
    leave_type_id: str
    accrued_balance: Decimal = Field(default=Decimal("0"))
    used_balance: Decimal = Field(default=Decimal("0"))
    pending_balance: Decimal = Field(default=Decimal("0"))

class LeaveBalanceUpdate(BaseModel):
    manual_adjustment: Optional[Decimal] = None
    adjustment_reason: Optional[str] = Field(None, max_length=500)

class LeaveBalanceResponse(LeaveBalanceBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    employee_name: Optional[str] = None
    leave_type_name: Optional[str] = None
    available_balance: Decimal
    manual_adjustment: Decimal = Field(default=Decimal("0"))
    workday_sync_status: Literal["synced", "pending", "failed"] = "pending"
    last_sync_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

# Leave Type schemas
class LeaveTypeBase(BaseModel):
    name: str = Field(..., max_length=100)
    code: str = Field(..., max_length=20)
    description: Optional[str] = Field(None, max_length=500)
    accrual_method: Literal["monthly", "annual", "manual", "formula"]
    accrual_rate: Optional[Decimal] = None
    max_balance: Decimal
    carryover_limit: Optional[Decimal] = None
    region: Optional[str] = Field(None, max_length=50)
    requires_approval: bool = True
    is_active: bool = True

class LeaveTypeCreate(LeaveTypeBase):
    pass

class LeaveTypeUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    description: Optional[str] = Field(None, max_length=500)
    accrual_method: Optional[Literal["monthly", "annual", "manual", "formula"]] = None
    accrual_rate: Optional[Decimal] = None
    max_balance: Optional[Decimal] = None
    carryover_limit: Optional[Decimal] = None
    region: Optional[str] = Field(None, max_length=50)
    requires_approval: Optional[bool] = None
    is_active: Optional[bool] = None

class LeaveTypeResponse(LeaveTypeBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

# Approval schemas
class ApprovalItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    leave_request_id: str
    employee_name: str
    leave_type_name: str
    start_date: date
    end_date: date
    duration_days: Decimal
    reason: str
    submitted_at: datetime
    sla_due_at: datetime
    is_overdue: bool

# Action schemas
class ApprovalAction(BaseModel):
    comments: Optional[str] = Field(None, max_length=500)

class RejectionAction(BaseModel):
    reason: str = Field(..., max_length=500)
    comments: Optional[str] = Field(None, max_length=500)

# Error response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None