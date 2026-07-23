from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from enum import Enum


class ClassStatus(str, Enum):
    ACTIVE = "ACTIVE"
    ARCHIVED = "ARCHIVED"


class ClassCreate(BaseModel):
    name: str
    academic_year: str


class ClassUpdate(BaseModel):
    name: Optional[str] = None
    academic_year: Optional[str] = None
    status: Optional[ClassStatus] = None


class ClassResponse(BaseModel):
    id: str
    name: str
    academic_year: str
    status: ClassStatus
    student_count: int = 0
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
