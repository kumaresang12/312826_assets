"""Subject schemas for request/response models."""

from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
from enum import Enum


class SubjectType(str, Enum):
    CORE = "core"
    ELECTIVE = "elective"
    EXTRA_CURRICULAR = "extra_curricular"


class SubjectCreate(BaseModel):
    name: str
    code: str
    type: SubjectType


class SubjectUpdate(BaseModel):
    name: Optional[str] = None
    code: Optional[str] = None
    type: Optional[SubjectType] = None


class SubjectAssignRequest(BaseModel):
    class_id: str
    section_id: str
    teacher_id: str


class SubjectResponse(BaseModel):
    id: str
    name: str
    code: str
    type: SubjectType
    is_active: bool
    created_at: datetime


class SubjectListResponse(BaseModel):
    items: List[SubjectResponse]
    total: int
