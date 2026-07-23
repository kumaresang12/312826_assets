from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from enum import Enum


class ApplicantType(str, Enum):
    STUDENT = "STUDENT"
    TEACHER = "TEACHER"


class LeaveType(str, Enum):
    SICK = "SICK"
    PERSONAL = "PERSONAL"
    FAMILY = "FAMILY"
    OTHER = "OTHER"


class LeaveStatus(str, Enum):
    PENDING = "PENDING"
    APPROVED = "APPROVED"
    REJECTED = "REJECTED"
    CANCELLED = "CANCELLED"


class LeaveCreate(BaseModel):
    applicant_type: ApplicantType
    applicant_id: str
    start_date: str
    end_date: str
    reason: str
    leave_type: LeaveType


class LeaveUpdate(BaseModel):
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    reason: Optional[str] = None
    leave_type: Optional[LeaveType] = None


class LeaveApproveRequest(BaseModel):
    pass


class LeaveRejectRequest(BaseModel):
    rejection_reason: str


class LeaveResponse(BaseModel):
    id: str
    applicant_type: ApplicantType
    applicant_id: str
    applicant_name: str
    start_date: str
    end_date: str
    reason: str
    leave_type: LeaveType
    status: LeaveStatus
    applied_at: datetime
    approved_by: Optional[str] = None
    approved_at: Optional[datetime] = None
    rejection_reason: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
