from pydantic import BaseModel
from typing import Literal
from datetime import date


class StudentCreate(BaseModel):
    name: str
    admission_number: str
    class_id: str
    section: str
    date_of_birth: date
    gender: Literal["male", "female", "other"]
    parent_name: str
    parent_email: str
    parent_phone: str
    address: str | None = None


class StudentUpdate(BaseModel):
    name: str | None = None
    class_id: str | None = None
    section: str | None = None
    parent_phone: str | None = None
    address: str | None = None
    status: Literal["active", "inactive"] | None = None


class StudentOut(BaseModel):
    id: str
    name: str
    admission_number: str
    class_id: str
    class_name: str
    section: str
    gender: str
    status: str
    attendance_percentage: float
    parent_name: str
    parent_email: str
    parent_phone: str
    date_of_birth: date
    address: str | None = None


class StudentTransfer(BaseModel):
    target_class_id: str
    target_section: str


class StudentBulkImport(BaseModel):
    students: list[StudentCreate]
