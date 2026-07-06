from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime, date

class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# Employee schemas
class EmployeeBase(BaseModel):
    first_name: str = Field(max_length=50)
    last_name: str = Field(max_length=50)
    email: str = Field(max_length=100)
    employee_number: str = Field(max_length=20)
    department: str = Field(max_length=100)
    job_title: str = Field(max_length=100)
    manager_id: Optional[str] = None
    start_date: date
    phone: Optional[str] = Field(None, max_length=20)
    role: Literal["employee", "manager", "hr_admin", "system_admin"] = "employee"

class EmployeeCreate(EmployeeBase):
    pass

class EmployeeUpdate(BaseModel):
    first_name: Optional[str] = Field(None, max_length=50)
    last_name: Optional[str] = Field(None, max_length=50)
    email: Optional[str] = Field(None, max_length=100)
    department: Optional[str] = Field(None, max_length=100)
    job_title: Optional[str] = Field(None, max_length=100)
    manager_id: Optional[str] = None
    phone: Optional[str] = Field(None, max_length=20)
    role: Optional[Literal["employee", "manager", "hr_admin", "system_admin"]] = None
    is_active: Optional[bool] = None

class EmployeeResponse(EmployeeBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    full_name: str
    manager_name: Optional[str] = None
    is_active: bool = True
    created_at: datetime
    updated_at: datetime

# Leave Request schemas
class LeaveRequestBase(BaseModel):
    leave_type: Literal["annual", "sick", "maternity", "paternity", "compassionate"]
    start_date: date
    end_date: date
    reason: str = Field(max_length=1000)
    emergency_contact: Optional[str] = Field(None, max_length=200)
    document_urls: Optional[List[str]] = []

class LeaveRequestCreate(LeaveRequestBase):
    pass

class LeaveRequestUpdate(BaseModel):
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    reason: Optional[str] = Field(None, max_length=1000)
    emergency_contact: Optional[str] = Field(None, max_length=200)
    document_urls: Optional[List[str]] = None

class LeaveRequestResponse(LeaveRequestBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    employee_id: str
    employee_name: str
    days_count: int
    status: Literal["pending", "manager_approved", "hr_approved", "approved", "rejected", "cancelled"]
    manager_comments: Optional[str] = None
    hr_comments: Optional[str] = None
    created_at: datetime
    updated_at: datetime

# Leave Balance schemas
class LeaveBalanceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    employee_id: str
    leave_type: Literal["annual", "sick", "maternity", "paternity", "compassionate"]
    total_entitlement: float
    used_days: float
    remaining_days: float
    carryover_days: float
    year: int

# Request/Response wrapper schemas
class EmployeeListResponse(BaseModel):
    items: List[EmployeeResponse]
    total: int
    page: int
    page_size: int

class LeaveRequestListResponse(BaseModel):
    items: List[LeaveRequestResponse]
    total: int
    page: int
    page_size: int

class ApprovalRequest(BaseModel):
    comments: Optional[str] = Field(None, max_length=500)

class RejectionRequest(BaseModel):
    comments: str = Field(max_length=500)