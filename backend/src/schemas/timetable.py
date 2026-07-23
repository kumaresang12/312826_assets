from pydantic import BaseModel
from typing import Literal


class TimetableSlot(BaseModel):
    day: Literal["monday", "tuesday", "wednesday", "thursday", "friday", "saturday"]
    start_time: str
    end_time: str
    subject_id: str
    teacher_id: str


class TimetableCreate(BaseModel):
    class_id: str
    section: str
    slots: list[TimetableSlot]


class TimetableUpdate(BaseModel):
    slots: list[TimetableSlot] | None = None


class TimetableOut(BaseModel):
    id: str
    class_id: str
    class_name: str
    section: str
    slots: list[TimetableSlot]
