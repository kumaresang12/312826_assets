from pydantic import BaseModel, EmailStr
from typing import Optional, List
from datetime import datetime
from enum import Enum


class Gender(str, Enum):
    MALE = "MALE"
    FEMALE = "FEMALE"
    OTHER = "OTHER"


class StudentStatus(str, Enum):
    ACTIVE = "ACTIVE"
    INACTIVE = "INACTIVE"
    ARCHIVED = "ARCHIVED"
    TRANSFERRED = "TRANSFERRED"


class StudentCreate(BaseModel):
    admission_number: str
    roll_number: str
    first_name: str
    last_name: str
    gender: Gender
    date_of_birth: str
    class_id: str
    section_id: str
    father_name: str
    mother_name: Optional[str] = None
    parent_contact: str
    parent_email: Optional[EmailStr] = None
    address: str
    city: str
    state: str
    pincode: str
    emergency_contact: Optional[str] = None
    academic_year: str
    admission_date: str
    previous_school: Optional[str] = None
    photograph: Optional[str] = None


class StudentUpdate(BaseModel):
    roll_number: Optional[str] = None
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    gender: Optional[Gender] = None
    date_of_birth: Optional[str] = None
    class_id: Optional[str] = None
    section_id: Optional[str] = None
    father_name: Optional[str] = None
    mother_name: Optional[str] = None
    parent_contact: Optional[str] = None
    parent_email: Optional[EmailStr] = None
    address: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    pincode: Optional[str] = None
    emergency_contact: Optional[str] = None
    status: Optional[StudentStatus] = None
    photograph: Optional[str] = None


class StudentResponse(BaseModel):
    id: str
    student_id: str
    admission_number: str
    roll_number: str
    first_name: str
    last_name: str
    photograph: Optional[str] = None
    gender: Gender
    date_of_birth: str
    class_id: str
    section_id: str
    class_name: Optional[str] = None
    section_name: Optional[str] = None
    father_name: str
    mother_name: Optional[str] = None
    parent_contact: str
    parent_email: Optional[str] = None
    address: str
    city: str
    state: str
    pincode: str
    emergency_contact: Optional[str] = None
    academic_year: str
    admission_date: str
    previous_school: Optional[str] = None
    status: StudentStatus
    attendance_percentage: float = 0.0
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class StudentTransferRequest(BaseModel):
    new_class_id: str
    new_section_id: str
    new_roll_number: Optional[str] = None


class BulkPromoteRequest(BaseModel):
    student_ids: List[str]
    target_class_id: str
    target_section_id: str
