"""Calendar schemas for request/response models."""

from pydantic import BaseModel
from typing import Optional, List
from datetime import date
from enum import Enum


class HolidayType(str, Enum):
    PUBLIC = "public"
    SCHOOL = "school"
    EXAM = "exam"


class AcademicYearCreate(BaseModel):
    name: str
    start_date: date
    end_date: date
    is_current: bool = False


class AcademicYearResponse(BaseModel):
    id: str
    name: str
    start_date: date
    end_date: date
    is_current: bool


class HolidayCreate(BaseModel):
    name: str
    start_date: date
    end_date: date
    type: HolidayType


class HolidayUpdate(BaseModel):
    name: Optional[str] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    type: Optional[HolidayType] = None


class HolidayResponse(BaseModel):
    id: str
    name: str
    start_date: date
    end_date: date
    type: HolidayType


class EventCreate(BaseModel):
    name: str
    description: Optional[str] = None
    start_date: date
    end_date: date
    event_type: str


class EventUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    event_type: Optional[str] = None


class EventResponse(BaseModel):
    id: str
    name: str
    description: Optional[str]
    start_date: date
    end_date: date
    event_type: str


class CalendarResponse(BaseModel):
    academic_year: AcademicYearResponse
    holidays: List[HolidayResponse]
    events: List[EventResponse]
    working_days: List[str]
