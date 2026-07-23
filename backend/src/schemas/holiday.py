from pydantic import BaseModel
from typing import Literal
from datetime import date


class HolidayCreate(BaseModel):
    name: str
    type: Literal["national", "religious", "school"]
    start_date: date
    end_date: date


class HolidayUpdate(BaseModel):
    name: str | None = None
    type: Literal["national", "religious", "school"] | None = None
    start_date: date | None = None
    end_date: date | None = None


class HolidayOut(BaseModel):
    id: str
    name: str
    type: str
    start_date: date
    end_date: date
