from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from enum import IntEnum


class DayOfWeek(IntEnum):
    MONDAY = 0
    TUESDAY = 1
    WEDNESDAY = 2
    THURSDAY = 3
    FRIDAY = 4
    SATURDAY = 5
    SUNDAY = 6


class TimetableEntryCreate(BaseModel):
    class_id: str
    section_id: str
    subject_id: str
    teacher_id: str
    day_of_week: DayOfWeek
    period_number: int
    start_time: str
    end_time: str


class TimetableEntryUpdate(BaseModel):
    subject_id: Optional[str] = None
    teacher_id: Optional[str] = None
    start_time: Optional[str] = None
    end_time: Optional[str] = None


class TimetableEntryResponse(BaseModel):
    id: str
    class_id: str
    section_id: str
    subject_id: str
    subject_name: str
    teacher_id: str
    teacher_name: str
    day_of_week: DayOfWeek
    period_number: int
    start_time: str
    end_time: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
