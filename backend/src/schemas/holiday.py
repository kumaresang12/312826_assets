from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from enum import Enum


class HolidayType(str, Enum):
    NATIONAL = "NATIONAL"
    REGIONAL = "REGIONAL"
    SCHOOL = "SCHOOL"


class HolidayCreate(BaseModel):
    name: str
    type: HolidayType
    start_date: str
    end_date: str
    description: Optional[str] = None


class HolidayUpdate(BaseModel):
    name: Optional[str] = None
    type: Optional[HolidayType] = None
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    description: Optional[str] = None


class HolidayResponse(BaseModel):
    id: str
    name: str
    type: HolidayType
    start_date: str
    end_date: str
    description: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
