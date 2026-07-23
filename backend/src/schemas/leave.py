"""Leave schemas."""

from pydantic import BaseModel
from typing import Literal
from datetime import date


LeaveType = Literal["sick", "personal", "family", "other"]
LeaveStatus = Literal["pending", "approved", "rejected"]


class LeaveCreate(BaseModel):
    """Schema for creating a leave application."""

    start_date: date
    end_date: date
    reason: str
    type: LeaveType


class LeaveUpdate(BaseModel):
    """Schema for updating a leave application."""

    start_date: date | None = None
    end_date: date | None = None
    reason: str | None = None
    type: LeaveType | None = None


class LeaveApproval(BaseModel):
    """Schema for approving/rejecting leave."""

    remarks: str | None = None


class LeaveOut(BaseModel):
    """Schema for leave output."""

    id: str
    student_id: str
    student_name: str
    start_date: str
    end_date: str
    reason: str
    type: str
    status: LeaveStatus
    reviewed_by: str | None
    reviewed_by_name: str | None = None
    review_remarks: str | None
    applied_at: str
    reviewed_at: str | None = None
