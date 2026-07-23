from pydantic import BaseModel
from typing import Optional
from datetime import datetime


class SectionCreate(BaseModel):
    class_id: str
    name: str
    class_teacher_id: Optional[str] = None


class SectionUpdate(BaseModel):
    name: Optional[str] = None
    class_teacher_id: Optional[str] = None


class SectionResponse(BaseModel):
    id: str
    class_id: str
    name: str
    class_teacher_id: Optional[str] = None
    class_teacher_name: Optional[str] = None
    student_count: int = 0
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
