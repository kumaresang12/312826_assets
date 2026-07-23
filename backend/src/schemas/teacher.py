from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime
from enum import Enum


class TeacherStatus(str, Enum):
    ACTIVE = "ACTIVE"
    INACTIVE = "INACTIVE"


class TeacherCreate(BaseModel):
    first_name: str
    last_name: str
    email: EmailStr
    phone: str
    department: Optional[str] = None
    qualification: Optional[str] = None
    joining_date: str


class TeacherUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    department: Optional[str] = None
    qualification: Optional[str] = None
    status: Optional[TeacherStatus] = None


class TeacherResponse(BaseModel):
    id: str
    teacher_id: str
    first_name: str
    last_name: str
    email: str
    phone: str
    department: Optional[str] = None
    qualification: Optional[str] = None
    joining_date: str
    status: TeacherStatus
    submission_percentage: float = 0.0
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
