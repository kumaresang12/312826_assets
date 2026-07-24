"""Class and section schemas for request/response models."""

from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime


class SectionCreate(BaseModel):
    name: str
    class_teacher_id: Optional[str] = None
    capacity: Optional[int] = None


class SectionUpdate(BaseModel):
    name: Optional[str] = None
    class_teacher_id: Optional[str] = None
    capacity: Optional[int] = None


class SectionResponse(BaseModel):
    id: str
    name: str
    class_teacher_id: Optional[str]
    class_teacher_name: Optional[str]
    capacity: Optional[int]
    student_count: int


class ClassCreate(BaseModel):
    name: str
    grade_level: int
    sections: List[SectionCreate] = []


class ClassUpdate(BaseModel):
    name: Optional[str] = None
    grade_level: Optional[int] = None


class ClassResponse(BaseModel):
    id: str
    name: str
    grade_level: int
    academic_year_id: str
    sections: List[SectionResponse]
    is_active: bool
    created_at: datetime


class ClassListResponse(BaseModel):
    items: List[ClassResponse]
    total: int
