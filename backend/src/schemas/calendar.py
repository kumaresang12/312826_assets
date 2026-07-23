from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
from enum import Enum


class EventType(str, Enum):
    EXAM = "EXAM"
    EVENT = "EVENT"
    PARENT_MEETING = "PARENT_MEETING"
    FUNCTION = "FUNCTION"
    OTHER = "OTHER"


class CalendarEventCreate(BaseModel):
    title: str
    event_type: EventType
    start_date: str
    end_date: str
    description: Optional[str] = None
    applicable_classes: List[str] = []


class CalendarEventUpdate(BaseModel):
    title: Optional[str] = None
    event_type: Optional[EventType] = None
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    description: Optional[str] = None
    applicable_classes: Optional[List[str]] = None


class CalendarEventResponse(BaseModel):
    id: str
    title: str
    event_type: EventType
    start_date: str
    end_date: str
    description: Optional[str] = None
    applicable_classes: List[str]
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
