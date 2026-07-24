"""Student schemas for request/response models."""

from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List
from datetime import date, datetime
from enum import Enum


class Gender(str, Enum):
    MALE = "male"
    FEMALE = "female"
    OTHER = "other"


class StudentCreate(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8)
    first_name: str
    last_name: str
    roll_number: str
    class_id: str
    section_id: str
    admission_date: date
    date_of_birth: Optional[date] = None
    gender: Optional[Gender] = None
    phone: Optional[str] = None
    address: Optional[str] = None


class StudentUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    roll_number: Optional[str] = None
    class_id: Optional[str] = None
    section_id: Optional[str] = None
    date_of_birth: Optional[date] = None
    gender: Optional[Gender] = None
    phone: Optional[str] = None
    address: Optional[str] = None


class StudentResponse(BaseModel):
    id: str
    user_id: str
    email: str
    first_name: str
    last_name: str
    roll_number: str
    class_id: str
    class_name: str
    section_id: str
    section_name: str
    admission_date: date
    date_of_birth: Optional[date]
    gender: Optional[Gender]
    phone: Optional[str]
    address: Optional[str]
    is_active: bool
    created_at: datetime


class StudentListResponse(BaseModel):
    items: List[StudentResponse]
    total: int
    page: int
    page_size: int


class StudentPromoteRequest(BaseModel):
    target_class_id: str
    target_section_id: str


class StudentTransferRequest(BaseModel):
    target_section_id: str
    effective_date: date


class BulkImportRequest(BaseModel):
    students: List[StudentCreate]


class BulkImportResponse(BaseModel):
    success_count: int
    error_count: int
    errors: List[dict]
