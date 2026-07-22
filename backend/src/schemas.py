from datetime import date, datetime
from enum import Enum
from typing import Optional

from pydantic import BaseModel, EmailStr, Field


class UserRole(str, Enum):
    EMPLOYEE = "employee"
    MANAGER = "manager"
    HR_ADMIN = "hr_admin"


class LeaveStatus(str, Enum):
    PENDING = "pending"
    APPROVED = "approved"
    REJECTED = "rejected"
    CANCELLED = "cancelled"


class GenderApplicability(str, Enum):
    ALL = "all"
    MALE = "male"
    FEMALE = "female"


class HalfDayPeriod(str, Enum):
    MORNING = "morning"
    AFTERNOON = "afternoon"


# User schemas
class UserBase(BaseModel):
    email: str
    name: str
    role: UserRole
    department: str
    manager_id: Optional[str] = None
    avatar_url: Optional[str] = None


class User(UserBase):
    id: str
    created_at: datetime


class UserResponse(User):
    pass


class LoginRequest(BaseModel):
    email: str = Field(..., max_length=100)
    password: str = Field(..., min_length=8)
    role: UserRole


class LoginResponse(BaseModel):
    user: User
    token: str


# Leave Type schemas
class LeaveTypeBase(BaseModel):
    name: str
    description: Optional[str] = None
    default_entitlement: int = 0
    is_active: bool = True
    is_paid: bool = True
    requires_attachment: bool = False
    max_consecutive_days: Optional[int] = None
    min_notice_days: int = 0
    gender_applicability: GenderApplicability = GenderApplicability.ALL
    carry_forward_max: int = 0
    carry_forward_expiry_months: int = 0


class LeaveTypeCreate(LeaveTypeBase):
    pass


class LeaveTypeUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    default_entitlement: Optional[int] = None
    is_active: Optional[bool] = None
    is_paid: Optional[bool] = None
    requires_attachment: Optional[bool] = None
    max_consecutive_days: Optional[int] = None
    min_notice_days: Optional[int] = None
    gender_applicability: Optional[GenderApplicability] = None
    carry_forward_max: Optional[int] = None
    carry_forward_expiry_months: Optional[int] = None


class LeaveType(LeaveTypeBase):
    id: str
    created_at: datetime


# Leave Balance schemas
class LeaveBalance(BaseModel):
    id: str
    user_id: str
    leave_type_id: str
    leave_type_name: str
    year: int
    total_entitlement: int
    used: float
    remaining: float
    carried_forward: int = 0


# Leave Request schemas
class LeaveRequestBase(BaseModel):
    leave_type_id: str
    start_date: date
    end_date: date
    is_half_day: bool = False
    half_day_period: Optional[HalfDayPeriod] = None
    reason: str = Field(..., min_length=10, max_length=500)


class LeaveRequestCreate(LeaveRequestBase):
    pass


class LeaveRequestUpdate(BaseModel):
    status: Optional[LeaveStatus] = None
    approver_comment: Optional[str] = None


class LeaveRequest(LeaveRequestBase):
    id: str
    user_id: str
    user_name: str
    user_department: str
    leave_type_name: str
    status: LeaveStatus
    days: float
    approver_id: Optional[str] = None
    approver_comment: Optional[str] = None
    attachment_urls: list[str] = []
    created_at: datetime
    updated_at: datetime


# Holiday schemas
class HolidayBase(BaseModel):
    name: str
    date: date
    description: Optional[str] = None
    is_recurring: bool = False


class HolidayCreate(HolidayBase):
    pass


class HolidayUpdate(BaseModel):
    name: Optional[str] = None
    date: Optional[date] = None
    description: Optional[str] = None
    is_recurring: Optional[bool] = None


class Holiday(HolidayBase):
    id: str
    created_at: datetime


# Dashboard stats schemas
class DashboardStats(BaseModel):
    total_leaves_this_month: int
    pending_approvals: int
    on_leave_today: int
    upcoming_leaves: int


class EmployeeOnLeave(BaseModel):
    id: str
    name: str
    avatar_url: Optional[str]
    leave_type: str
    department: str


# Notification schemas
class Notification(BaseModel):
    id: str
    user_id: str
    title: str
    message: str
    is_read: bool = False
    created_at: datetime


# Response wrappers
class HealthResponse(BaseModel):
    status: str
    timestamp: datetime
