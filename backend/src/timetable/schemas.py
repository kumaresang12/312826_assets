"""Timetable schemas for request/response models."""

from pydantic import BaseModel
from typing import Optional, List
from enum import Enum


class DayOfWeek(str, Enum):
    MON = "mon"
    TUE = "tue"
    WED = "wed"
    THU = "thu"
    FRI = "fri"
    SAT = "sat"
    SUN = "sun"


class TimetableEntryCreate(BaseModel):
    class_id: str
    section_id: str
    day_of_week: DayOfWeek
    period_number: int
    start_time: str  # "HH:MM" format
    end_time: str
    subject_id: Optional[str] = None
    teacher_id: Optional[str] = None
    room: Optional[str] = None
    is_break: bool = False


class TimetableEntryUpdate(BaseModel):
    subject_id: Optional[str] = None
    teacher_id: Optional[str] = None
    room: Optional[str] = None
    start_time: Optional[str] = None
    end_time: Optional[str] = None
    is_break: Optional[bool] = None


class TimetableEntryResponse(BaseModel):
    id: str
    class_id: str
    section_id: str
    day_of_week: DayOfWeek
    period_number: int
    start_time: str
    end_time: str
    subject_id: Optional[str]
    subject_name: Optional[str]
    teacher_id: Optional[str]
    teacher_name: Optional[str]
    room: Optional[str]
    is_break: bool


class TimetableResponse(BaseModel):
    class_id: str
    section_id: str
    entries: List[TimetableEntryResponse]
