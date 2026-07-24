"""Parent schemas for request/response models."""

from pydantic import BaseModel, EmailStr
from typing import Optional, List
from datetime import datetime
from enum import Enum


class Relationship(str, Enum):
    FATHER = "father"
    MOTHER = "mother"
    GUARDIAN = "guardian"


class ParentCreate(BaseModel):
    email: EmailStr
    password: str
    first_name: str
    last_name: str
    relationship: Relationship
    phone: Optional[str] = None
    occupation: Optional[str] = None


class ParentUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    relationship: Optional[Relationship] = None
    phone: Optional[str] = None
    occupation: Optional[str] = None


class LinkStudentRequest(BaseModel):
    student_id: str
    is_primary: bool = False


class LinkedStudent(BaseModel):
    student_id: str
    student_name: str
    is_primary: bool


class ParentResponse(BaseModel):
    id: str
    user_id: str
    email: str
    first_name: str
    last_name: str
    relationship: Relationship
    phone: Optional[str]
    occupation: Optional[str]
    linked_students: List[LinkedStudent]
    is_active: bool
    created_at: datetime


class ParentListResponse(BaseModel):
    items: List[ParentResponse]
    total: int
