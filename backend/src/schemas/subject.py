from pydantic import BaseModel


class SubjectCreate(BaseModel):
    name: str
    code: str
    assigned_classes: list[str] = []
    weekly_periods: int = 4


class SubjectUpdate(BaseModel):
    name: str | None = None
    code: str | None = None
    assigned_classes: list[str] | None = None
    weekly_periods: int | None = None


class SubjectOut(BaseModel):
    id: str
    name: str
    code: str
    assigned_classes: list[str]
    assigned_teachers: list[str]
    weekly_periods: int
