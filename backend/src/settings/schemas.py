"""Settings schemas for request/response models."""

from pydantic import BaseModel
from typing import List, Optional


class SchoolSettingsUpdate(BaseModel):
    school_name: Optional[str] = None
    logo_url: Optional[str] = None
    address: Optional[str] = None
    timezone: Optional[str] = None


class SchoolSettingsResponse(BaseModel):
    school_name: str
    logo_url: Optional[str]
    address: Optional[str]
    timezone: str


class AttendanceRulesUpdate(BaseModel):
    late_threshold_minutes: Optional[int] = None
    half_day_threshold_time: Optional[str] = None
    attendance_lock_time: Optional[str] = None
    attendance_threshold_percentage: Optional[int] = None
    working_days: Optional[List[str]] = None


class AttendanceRulesResponse(BaseModel):
    late_threshold_minutes: int
    half_day_threshold_time: str
    attendance_lock_time: str
    attendance_threshold_percentage: int
    working_days: List[str]
