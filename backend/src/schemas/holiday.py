"""Holiday schemas."""

from pydantic import BaseModel
from typing import Literal
from datetime import date


HolidayType = Literal["national", "religious", "school"]


class HolidayCreate(BaseModel):
    """Schema for creating a holiday."""

    name: str
    type: HolidayType
    start_date: date
    end_date: date


class HolidayUpdate(BaseModel):
    """Schema for updating a holiday."""

    name: str | None = None
    type: HolidayType | None = None
    start_date: date | None = None
    end_date: date | None = None


class HolidayOut(BaseModel):
    """Schema for holiday output."""

    id: str
    name: str
    type: str
    start_date: str
    end_date: str
