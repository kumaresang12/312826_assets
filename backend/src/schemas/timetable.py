"""Timetable schemas."""

from pydantic import BaseModel
from typing import Literal


DayType = Literal["monday", "tuesday", "wednesday", "thursday", "friday", "saturday"]


class TimetableSlot(BaseModel):
    """Single timetable slot."""

    day: DayType
    start_time: str
    end_time: str
    subject_id: str
    teacher_id: str
    subject_name: str | None = None
    teacher_name: str | None = None


class TimetableCreate(BaseModel):
    """Schema for creating a timetable."""

    class_id: str
    section: str
    slots: list[TimetableSlot]


class TimetableUpdate(BaseModel):
    """Schema for updating a timetable."""

    slots: list[TimetableSlot]


class TimetableOut(BaseModel):
    """Schema for timetable output."""

    id: str
    class_id: str
    class_name: str | None = None
    section: str
    slots: list[TimetableSlot]
