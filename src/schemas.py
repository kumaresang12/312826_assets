from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime, date
from decimal import Decimal

# Base schemas
class ErrorResponse(BaseModel):
    status_code: int = Field(example=422)
    error_type: str = Field(example="validation_error")
    message: str = Field(example="Invalid input")
    details: Optional[dict] = None

# Employee schemas
class EmployeeBase(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    email: str = Field(max_length=255)
    department: str = Field(max_length=100)
    manager_id: Optional[str] = None
    status: Literal["ACTIVE", "INACTIVE"]
    fte: float = Field(ge=0.1, le=1.0)
    hire_date: date

class EmployeeResponse(EmployeeBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    employee_number: str
    manager_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime

# Leave Request schemas
class LeaveRequestBase(BaseModel):
    employee_id: str
    leave_type: Literal["ANNUAL", "SICK", "UNPAID"]
    start_date: date
    end_date: date
    reason: str = Field(min_length=10, max_length=500)
    attachment_url: Optional[str] = None

class CreateLeaveRequest(BaseModel):
    leave_type: Literal["ANNUAL", "SICK", "UNPAID"]
    start_date: date
    end_date: date
    reason: str = Field(min_length=10, max_length=500)
    attachment_url: Optional[str] = None

class UpdateLeaveRequest(BaseModel):
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    reason: Optional[str] = Field(None, min_length=10, max_length=500)
    attachment_url: Optional[str] = None

class LeaveRequestResponse(LeaveRequestBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    request_number: str
    employee_name: Optional[str] = None
    employee_department: Optional[str] = None
    status: Literal["SUBMITTED", "PENDING_MANAGER_REVIEW", "MANAGER_APPROVED", "PENDING_HR_REVIEW", "HR_APPROVED", "REJECTED"]
    days_requested: int
    manager_approval_notes: Optional[str] = None
    hr_approval_notes: Optional[str] = None
    rejection_reason: Optional[str] = None
    approved_by_manager_id: Optional[str] = None
    approved_by_hr_id: Optional[str] = None
    manager_approved_at: Optional[datetime] = None
    hr_approved_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

class ApprovalRequest(BaseModel):
    approval_notes: str = Field(min_length=10, max_length=1000)

class RejectionRequest(BaseModel):
    rejection_reason: str = Field(min_length=10, max_length=1000)

# Leave Balance schemas
class LeaveBalanceBase(BaseModel):
    employee_id: str
    annual_opening: Decimal
    annual_accrued_ytd: Decimal
    annual_used_ytd: Decimal
    sick_opening: Decimal
    sick_accrued_ytd: Decimal
    sick_used_ytd: Decimal
    unpaid_used_ytd: Decimal

class UpdateLeaveBalance(BaseModel):
    annual_opening: Optional[Decimal] = None
    annual_accrued_ytd: Optional[Decimal] = None
    annual_used_ytd: Optional[Decimal] = None
    sick_opening: Optional[Decimal] = None
    sick_accrued_ytd: Optional[Decimal] = None
    sick_used_ytd: Optional[Decimal] = None
    unpaid_used_ytd: Optional[Decimal] = None

class LeaveBalanceResponse(LeaveBalanceBase):
    model_config = ConfigDict(from_attributes=True)
    employee_name: Optional[str] = None
    employee_department: Optional[str] = None
    annual_provisional_hold: Decimal
    annual_available: Decimal
    sick_provisional_hold: Decimal
    sick_available: Decimal
    unpaid_provisional_hold: Decimal
    last_updated: datetime
    updated_by: str

# Pagination response schemas
class LeaveRequestListResponse(BaseModel):
    items: List[LeaveRequestResponse]
    total: int
    page: int
    page_size: int
    total_pages: int

class EmployeeListResponse(BaseModel):
    items: List[EmployeeResponse]
    total: int
    page: int
    page_size: int
    total_pages: int

class LeaveBalanceListResponse(BaseModel):
    items: List[LeaveBalanceResponse]
    total: int
    page: int
    page_size: int
    total_pages: int