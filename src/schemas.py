from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime, date
from decimal import Decimal

# Error Response Schema
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# Employee Schemas
class EmployeeBase(BaseModel):
    name: str = Field(..., max_length=100)
    email: str = Field(..., max_length=255)
    department: str = Field(..., max_length=100)
    manager_id: Optional[str] = None
    hire_date: Optional[date] = None

class EmployeeCreate(EmployeeBase):
    pass

class EmployeeUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    email: Optional[str] = Field(None, max_length=255)
    department: Optional[str] = Field(None, max_length=100)
    manager_id: Optional[str] = None
    hire_date: Optional[date] = None

class EmployeeResponse(EmployeeBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    manager_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime

# Leave Request Schemas
class LeaveRequestBase(BaseModel):
    start_date: date
    end_date: date
    leave_type: Literal["ANNUAL", "SICK", "MATERNITY", "PATERNITY", "PERSONAL"]
    reason: str = Field(..., max_length=1000)

class LeaveRequestCreate(LeaveRequestBase):
    pass

class LeaveRequestUpdate(BaseModel):
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    leave_type: Optional[Literal["ANNUAL", "SICK", "MATERNITY", "PATERNITY", "PERSONAL"]] = None
    reason: Optional[str] = Field(None, max_length=1000)

class LeaveRequestResponse(LeaveRequestBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    request_number: str
    employee_id: str
    employee_name: Optional[str] = None
    status: Literal["DRAFT", "SUBMITTED", "APPROVED", "REJECTED"]
    business_days: int
    manager_id: Optional[str] = None
    manager_name: Optional[str] = None
    manager_comments: Optional[str] = None
    approved_at: Optional[datetime] = None
    rejected_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

# Leave Balance Schemas
class LeaveBalanceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    leave_type: Literal["ANNUAL", "SICK", "MATERNITY", "PATERNITY", "PERSONAL"]
    total_allocated: Decimal
    used: Decimal
    pending: Decimal
    available: Decimal
    year: int

# Leave Type Schemas
class LeaveTypeResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    code: str
    name: str
    max_days_per_year: int
    carry_over_allowed: bool
    max_carry_over_days: Optional[int] = None

# Action Schemas
class ApprovalRequest(BaseModel):
    comments: Optional[str] = Field(None, max_length=500)

class RejectionRequest(BaseModel):
    comments: str = Field(..., max_length=500)

# Pagination Response Schemas
class EmployeesListResponse(BaseModel):
    items: List[EmployeeResponse]
    total: int
    page: int
    page_size: int

class LeaveRequestsListResponse(BaseModel):
    items: List[LeaveRequestResponse]
    total: int
    page: int
    page_size: int