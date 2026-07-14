from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime, date

class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

class EmployeeBase(BaseModel):
    name: str
    email: str
    department: str
    manager_id: Optional[str] = None

class EmployeeCreate(EmployeeBase):
    pass

class EmployeeUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = None
    department: Optional[str] = None
    manager_id: Optional[str] = None

class Employee(EmployeeBase):
    model_config = ConfigDict(from_attributes=True)
    id: str

class LeaveRequestBase(BaseModel):
    employee_id: str
    employee_name: str
    leave_type: Literal['annual', 'sick', 'casual', 'sabbatical', 'maternity', 'paternity']
    start_date: date
    end_date: date
    duration_days: int
    reason: Optional[str] = None
    status: Literal['pending', 'approved', 'rejected', 'cancelled']
    attachment_url: Optional[str] = None

class CreateLeaveRequest(BaseModel):
    leave_type: Literal['annual', 'sick', 'casual', 'sabbatical', 'maternity', 'paternity']
    start_date: date
    end_date: date
    reason: Optional[str] = Field(None, max_length=1000)
    attachment_url: Optional[str] = None

class UpdateLeaveRequest(BaseModel):
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    reason: Optional[str] = Field(None, max_length=1000)
    attachment_url: Optional[str] = None

class LeaveRequest(LeaveRequestBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

class ApprovalTaskBase(BaseModel):
    request_id: str
    approver_id: str
    approval_level: int
    status: Literal['pending', 'approved', 'rejected']
    decision_at: Optional[datetime] = None
    comments: Optional[str] = Field(None, max_length=500)

class ApprovalTask(ApprovalTaskBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    leave_request: LeaveRequest
    created_at: datetime

class LeaveBalance(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    employee_id: str
    leave_type: Literal['annual', 'sick', 'casual', 'sabbatical', 'maternity', 'paternity']
    balance_available: float = Field(ge=0)
    balance_used: float = Field(ge=0)
    balance_pending: float = Field(ge=0)
    last_synced: datetime

class ApproveRequest(BaseModel):
    comments: Optional[str] = Field(None, max_length=500)

class RejectRequest(BaseModel):
    comments: str = Field(min_length=1, max_length=500)

class PaginatedLeaveRequests(BaseModel):
    items: List[LeaveRequest]
    total: int
    page: int
    page_size: int

class PaginatedApprovalTasks(BaseModel):
    items: List[ApprovalTask]
    total: int
    page: int
    page_size: int