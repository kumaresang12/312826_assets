from pydantic import BaseModel


class TeacherCreate(BaseModel):
    name: str
    email: str
    phone: str
    department: str
    assigned_classes: list[str] = []
    assigned_subjects: list[str] = []


class TeacherUpdate(BaseModel):
    name: str | None = None
    email: str | None = None
    phone: str | None = None
    department: str | None = None
    assigned_classes: list[str] | None = None
    assigned_subjects: list[str] | None = None


class TeacherOut(BaseModel):
    id: str
    name: str
    email: str
    phone: str
    department: str
    assigned_classes: list[str]
    assigned_subjects: list[str]
    submission_percentage: float
    is_class_teacher: bool
    class_teacher_of: str | None
