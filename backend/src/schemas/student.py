"""Student schemas."""

from pydantic import BaseModel
from typing import Literal
from datetime import date


class StudentCreate(BaseModel):
    """Schema for creating a new student."""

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
    """Schema for updating a student."""

    name: str | None = None
    class_id: str | None = None
    section: str | None = None
    parent_phone: str | None = None
    address: str | None = None
    status: Literal["active", "inactive"] | None = None
    parent_name: str | None = None
    parent_email: str | None = None


class StudentOut(BaseModel):
    """Schema for student output."""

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
    date_of_birth: str | None = None
    parent_phone: str | None = None
    address: str | None = None


class StudentTransfer(BaseModel):
    """Schema for transferring a student."""

    target_class_id: str
    target_section: str


class StudentBulkImport(BaseModel):
    """Schema for bulk student import."""

    students: list[StudentCreate]


class StudentBulkImportResult(BaseModel):
    """Schema for bulk import result."""

    success_count: int
    error_count: int
    errors: list[dict]
