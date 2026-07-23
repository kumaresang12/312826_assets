"""Teacher schemas."""

from pydantic import BaseModel
from typing import Literal


class TeacherCreate(BaseModel):
    """Schema for creating a new teacher."""

    name: str
    email: str
    phone: str
    department: str
    assigned_classes: list[str] = []
    assigned_subjects: list[str] = []


class TeacherUpdate(BaseModel):
    """Schema for updating a teacher."""

    name: str | None = None
    email: str | None = None
    phone: str | None = None
    department: str | None = None
    assigned_classes: list[str] | None = None
    assigned_subjects: list[str] | None = None
    status: Literal["active", "inactive"] | None = None


class TeacherOut(BaseModel):
    """Schema for teacher output."""

    id: str
    name: str
    email: str
    phone: str | None = None
    department: str
    assigned_classes: list[str]
    assigned_subjects: list[str]
    submission_percentage: float
    is_class_teacher: bool
    class_teacher_of: str | None
    status: str = "active"
