"""Pydantic schemas for request/response validation."""
from datetime import datetime, date
from typing import Optional, List, Any, Literal
from pydantic import BaseModel, ConfigDict, Field, EmailStr


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Student Schemas
class StudentBase(BaseModel):
    email: EmailStr = Field(..., max_length=255)
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    phone: Optional[str] = Field(default=None, max_length=20)
    date_of_birth: Optional[date] = None
    address_line1: Optional[str] = Field(default=None, max_length=255)
    address_line2: Optional[str] = Field(default=None, max_length=255)
    city: Optional[str] = Field(default=None, max_length=100)
    state: Optional[str] = Field(default=None, max_length=100)
    postal_code: Optional[str] = Field(default=None, max_length=20)
    country: Optional[str] = Field(default=None, max_length=100)
    emergency_contact_name: Optional[str] = Field(default=None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)
    emergency_contact_relationship: Optional[str] = Field(default=None, max_length=50)
    accessibility_needs: Optional[str] = None


class StudentCreate(StudentBase):
    pass


class StudentUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    phone: Optional[str] = Field(default=None, max_length=20)
    date_of_birth: Optional[date] = None
    address_line1: Optional[str] = Field(default=None, max_length=255)
    address_line2: Optional[str] = Field(default=None, max_length=255)
    city: Optional[str] = Field(default=None, max_length=100)
    state: Optional[str] = Field(default=None, max_length=100)
    postal_code: Optional[str] = Field(default=None, max_length=20)
    country: Optional[str] = Field(default=None, max_length=100)
    emergency_contact_name: Optional[str] = Field(default=None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)
    emergency_contact_relationship: Optional[str] = Field(default=None, max_length=50)
    accessibility_needs: Optional[str] = None
    status: Optional[Literal['pending', 'in_progress', 'completed', 'suspended']] = None


class StudentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    email: str
    first_name: str
    last_name: str
    phone: Optional[str] = None
    date_of_birth: Optional[date] = None
    address_line1: Optional[str] = None
    address_line2: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    postal_code: Optional[str] = None
    country: Optional[str] = None
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None
    emergency_contact_relationship: Optional[str] = None
    accessibility_needs: Optional[str] = None
    status: Literal['pending', 'in_progress', 'completed', 'suspended']
    profile_completion_percentage: int
    created_at: datetime
    updated_at: datetime


class StudentListResponse(BaseModel):
    items: List[StudentResponse]
    total: int
    page: int
    page_size: int


# Document Schemas
class DocumentCreate(BaseModel):
    student_id: str
    document_type: Literal['id_card', 'transcript', 'vaccination', 'insurance', 'other']
    file_name: str = Field(..., max_length=255)
    file_url: str = Field(..., max_length=1000)
    file_size_bytes: Optional[int] = Field(default=None, ge=0)
    notes: Optional[str] = None


class DocumentUpdate(BaseModel):
    status: Optional[Literal['pending', 'approved', 'rejected', 'under_review']] = None
    reviewer_notes: Optional[str] = None
    notes: Optional[str] = None


class DocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    student_id: str
    document_type: Literal['id_card', 'transcript', 'vaccination', 'insurance', 'other']
    file_name: str
    file_url: str
    file_size_bytes: Optional[int] = None
    status: Literal['pending', 'approved', 'rejected', 'under_review']
    notes: Optional[str] = None
    reviewer_notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class DocumentListResponse(BaseModel):
    items: List[DocumentResponse]
    total: int
    page: int
    page_size: int


# Orientation Module Schemas
class OrientationModuleCreate(BaseModel):
    title: str = Field(..., max_length=200)
    description: Optional[str] = None
    video_url: Optional[str] = Field(default=None, max_length=1000)
    duration_minutes: Optional[int] = Field(default=None, ge=0)
    sequence_order: int = Field(..., ge=1)
    is_required: bool = True
    passing_score: Optional[int] = Field(default=None, ge=0, le=100)


class OrientationModuleUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = None
    video_url: Optional[str] = Field(default=None, max_length=1000)
    duration_minutes: Optional[int] = Field(default=None, ge=0)
    sequence_order: Optional[int] = Field(default=None, ge=1)
    is_required: Optional[bool] = None
    passing_score: Optional[int] = Field(default=None, ge=0, le=100)


class OrientationModuleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    title: str
    description: Optional[str] = None
    video_url: Optional[str] = None
    duration_minutes: Optional[int] = None
    sequence_order: int
    is_required: bool
    passing_score: Optional[int] = None
    created_at: datetime
    updated_at: datetime


class OrientationModuleListResponse(BaseModel):
    items: List[OrientationModuleResponse]
    total: int
    page: int
    page_size: int


# Student Progress Schemas
class StudentProgressCreate(BaseModel):
    student_id: str
    module_id: str
    status: Literal['not_started', 'in_progress', 'completed'] = 'not_started'
    quiz_score: Optional[int] = Field(default=None, ge=0, le=100)
    video_watch_percentage: int = Field(default=0, ge=0, le=100)


class StudentProgressUpdate(BaseModel):
    status: Optional[Literal['not_started', 'in_progress', 'completed']] = None
    quiz_score: Optional[int] = Field(default=None, ge=0, le=100)
    video_watch_percentage: Optional[int] = Field(default=None, ge=0, le=100)
    completed_at: Optional[datetime] = None


class StudentProgressResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    student_id: str
    module_id: str
    status: Literal['not_started', 'in_progress', 'completed']
    quiz_score: Optional[int] = None
    video_watch_percentage: int
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class StudentProgressListResponse(BaseModel):
    items: List[StudentProgressResponse]
    total: int
    page: int
    page_size: int


# Dashboard Stats Schema
class DashboardStats(BaseModel):
    total_students: int
    students_completed: int
    students_in_progress: int
    students_pending: int
    documents_pending_review: int
    documents_approved: int
    documents_rejected: int
    orientation_completion_rate: float