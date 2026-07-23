from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime


class SubjectCreate(BaseModel):
    name: str
    code: str
    description: Optional[str] = None
    weekly_periods: int = 0


class SubjectUpdate(BaseModel):
    name: Optional[str] = None
    code: Optional[str] = None
    description: Optional[str] = None
    weekly_periods: Optional[int] = None


class SubjectResponse(BaseModel):
    id: str
    name: str
    code: str
    description: Optional[str] = None
    weekly_periods: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class TeacherAssignment(BaseModel):
    teacher_id: str
    class_id: str
    section_id: str
