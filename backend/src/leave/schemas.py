"""Leave schemas for request/response models."""

from pydantic import BaseModel
from typing import Optional, List
from datetime import date, datetime
from enum import Enum


class LeaveType(str, Enum):
    SICK = "sick"
    CASUAL = "casual"
    EMERGENCY = "emergency"
    OTHER = "other"


class LeaveStatus(str, Enum):
    PENDING = "pending"
    APPROVED = "approved"
    REJECTED = "rejected"
    CANCELLED = "cancelled"


class LeaveApplicationCreate(BaseModel):
    leave_type: LeaveType
    start_date: date
    end_date: date
    reason: str


class LeaveApplicationUpdate(BaseModel):
    leave_type: Optional[LeaveType] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    reason: Optional[str] = None


class LeaveApprovalRequest(BaseModel):
    remarks: Optional[str] = None


class LeaveRejectionRequest(BaseModel):
    remarks: str


class LeaveApplicationResponse(BaseModel):
    id: str
    applicant_id: str
    applicant_name: str
    applicant_role: str
    leave_type: LeaveType
    start_date: date
    end_date: date
    days_count: int
    reason: str
    status: LeaveStatus
    reviewed_by: Optional[str]
    reviewed_by_name: Optional[str]
    review_remarks: Optional[str]
    reviewed_at: Optional[datetime]
    created_at: datetime


class LeaveApplicationListResponse(BaseModel):
    items: List[LeaveApplicationResponse]
    total: int
    pending_count: int


class LeaveBalanceItem(BaseModel):
    leave_type: LeaveType
    total_days: int
    used_days: int
    remaining_days: int


class LeaveBalanceResponse(BaseModel):
    user_id: str
    balances: List[LeaveBalanceItem]
    academic_year: str
