from pydantic import BaseModel


class ClassCreate(BaseModel):
    name: str
    sections: list[str]
    academic_year: str
    class_teacher_id: str | None = None


class ClassUpdate(BaseModel):
    name: str | None = None
    sections: list[str] | None = None
    academic_year: str | None = None
    class_teacher_id: str | None = None


class ClassOut(BaseModel):
    id: str
    name: str
    sections: list[str]
    class_teacher_id: str | None
    class_teacher_name: str | None
    student_count: int
    academic_year: str
