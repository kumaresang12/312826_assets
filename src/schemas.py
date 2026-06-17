from datetime import datetime, date
from typing import Optional, Any, Literal
from pydantic import BaseModel, ConfigDict, Field, EmailStr


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Student Schemas
class StudentBase(BaseModel):
    email: str = Field(..., max_length=255)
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
    emergency_contact_relationship: Optional[str] = Field(default=None, max_length=100)
    accessibility_needs: Optional[str] = None
    consent_given: bool = False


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
    emergency_contact_relationship: Optional[str] = Field(default=None, max_length=100)
    accessibility_needs: Optional[str] = None
    consent_given: Optional[bool] = None
    status: Optional[Literal['incomplete', 'pending_verification', 'verified', 'active']] = None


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
    consent_given: bool
    status: Literal['incomplete', 'pending_verification', 'verified', 'active']
    profile_completion_percentage: int
    created_at: datetime
    updated_at: datetime


class StudentListResponse(BaseModel):
    items: list[StudentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Document Schemas
class DocumentCreate(BaseModel):
    student_id: str
    document_type: Literal['id_card', 'transcript', 'vaccination_record', 'consent_form', 'other']
    file_name: str = Field(..., max_length=255)
    file_url: str = Field(..., max_length=1000)
    file_size_bytes: Optional[int] = Field(default=0, ge=0)
    notes: Optional[str] = None


class DocumentUpdate(BaseModel):
    status: Optional[Literal['pending', 'approved', 'rejected']] = None
    reviewer_notes: Optional[str] = None
    notes: Optional[str] = None


class DocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    student_id: str
    document_type: Literal['id_card', 'transcript', 'vaccination_record', 'consent_form', 'other']
    file_name: str
    file_url: str
    file_size_bytes: int
    status: Literal['pending', 'approved', 'rejected']
    reviewer_notes: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class DocumentListResponse(BaseModel):
    items: list[DocumentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Orientation Module Schemas
class OrientationModuleCreate(BaseModel):
    title: str = Field(..., max_length=200)
    description: Optional[str] = None
    video_url: Optional[str] = Field(default=None, max_length=1000)
    content_html: Optional[str] = None
    sequence_order: int = Field(..., ge=1)
    duration_minutes: Optional[int] = Field(default=None, ge=0)
    is_required: bool = True
    passing_score: Optional[int] = Field(default=None, ge=0, le=100)


class OrientationModuleUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = None
    video_url: Optional[str] = Field(default=None, max_length=1000)
    content_html: Optional[str] = None
    sequence_order: Optional[int] = Field(default=None, ge=1)
    duration_minutes: Optional[int] = Field(default=None, ge=0)
    is_required: Optional[bool] = None
    passing_score: Optional[int] = Field(default=None, ge=0, le=100)


class OrientationModuleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    title: str
    description: Optional[str] = None
    video_url: Optional[str] = None
    content_html: Optional[str] = None
    sequence_order: int
    duration_minutes: Optional[int] = None
    is_required: bool
    passing_score: Optional[int] = None
    created_at: datetime
    updated_at: datetime


class OrientationModuleListResponse(BaseModel):
    items: list[OrientationModuleResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Student Progress Schemas
class StudentProgressCreate(BaseModel):
    student_id: str
    module_id: str


class StudentProgressUpdate(BaseModel):
    status: Optional[Literal['not_started', 'in_progress', 'completed']] = None
    quiz_score: Optional[int] = Field(default=None, ge=0, le=100)
    video_watch_percentage: Optional[int] = Field(default=None, ge=0, le=100)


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
    items: list[StudentProgressResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Stats Schema
class StudentsByStatus(BaseModel):
    incomplete: int = 0
    pending_verification: int = 0
    verified: int = 0
    active: int = 0


class DashboardStatsResponse(BaseModel):
    total_students: int
    students_by_status: StudentsByStatus
    total_documents: int
    documents_pending_review: int
    orientation_completion_rate: float