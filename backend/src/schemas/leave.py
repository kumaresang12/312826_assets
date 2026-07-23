from pydantic import BaseModel
from typing import Literal
from datetime import date


class LeaveCreate(BaseModel):
    start_date: date
    end_date: date
    reason: str
    type: Literal["sick", "personal", "family", "other"]


class LeaveApprove(BaseModel):
    review_remarks: str | None = None


class LeaveReject(BaseModel):
    review_remarks: str | None = None


class LeaveOut(BaseModel):
    id: str
    student_id: str
    student_name: str
    class_name: str
    section: str
    start_date: date
    end_date: date
    reason: str
    type: str
    status: Literal["pending", "approved", "rejected"]
    reviewed_by: str | None
    reviewed_by_name: str | None
    review_remarks: str | None
    created_at: date
