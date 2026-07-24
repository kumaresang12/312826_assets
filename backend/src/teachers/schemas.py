"""Teacher schemas for request/response models."""

from pydantic import BaseModel, EmailStr
from typing import Optional, List
from datetime import date, datetime


class TeacherCreate(BaseModel):
    email: EmailStr
    password: str
    first_name: str
    last_name: str
    employee_id: str
    joining_date: date
    phone: Optional[str] = None
    qualification: Optional[str] = None
    specialization: Optional[str] = None


class TeacherUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    employee_id: Optional[str] = None
    phone: Optional[str] = None
    qualification: Optional[str] = None
    specialization: Optional[str] = None


class TeacherAssignment(BaseModel):
    class_id: str
    section_id: str
    subject_id: str


class TeacherAssignmentsUpdate(BaseModel):
    assignments: List[TeacherAssignment]


class TeacherResponse(BaseModel):
    id: str
    user_id: str
    email: str
    first_name: str
    last_name: str
    employee_id: str
    joining_date: date
    phone: Optional[str]
    qualification: Optional[str]
    specialization: Optional[str]
    assignments: List[TeacherAssignment]
    is_active: bool
    created_at: datetime


class TeacherListResponse(BaseModel):
    items: List[TeacherResponse]
    total: int
