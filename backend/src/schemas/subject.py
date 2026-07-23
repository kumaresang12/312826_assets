"""Subject schemas."""

from pydantic import BaseModel


class SubjectCreate(BaseModel):
    """Schema for creating a new subject."""

    name: str
    code: str
    assigned_classes: list[str] = []
    weekly_periods: int = 1


class SubjectUpdate(BaseModel):
    """Schema for updating a subject."""

    name: str | None = None
    code: str | None = None
    assigned_classes: list[str] | None = None
    assigned_teachers: list[str] | None = None
    weekly_periods: int | None = None


class SubjectOut(BaseModel):
    """Schema for subject output."""

    id: str
    name: str
    code: str
    assigned_classes: list[str]
    assigned_teachers: list[str]
    weekly_periods: int
