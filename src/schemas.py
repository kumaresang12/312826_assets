from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict, EmailStr


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Student Schemas
class StudentBase(BaseModel):
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    email: str = Field(..., max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    date_of_birth: date
    program: str = Field(..., max_length=150)
    address: Optional[str] = Field(default=None, max_length=500)
    emergency_contact_name: Optional[str] = Field(default=None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)


class StudentCreate(StudentBase):
    pass


class StudentUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    phone: Optional[str] = Field(default=None, max_length=20)
    program: Optional[str] = Field(default=None, max_length=150)
    address: Optional[str] = Field(default=None, max_length=500)
    emergency_contact_name: Optional[str] = Field(default=None, max_length=200)
    emergency_contact_phone: Optional[str] = Field(default=None, max_length=20)
    status: Optional[Literal["pending", "documents_submitted", "orientation_scheduled", "completed"]] = None


class StudentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_number: str
    first_name: str
    last_name: str
    email: str
    phone: Optional[str] = None
    date_of_birth: date
    program: str
    address: Optional[str] = None
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None
    status: Literal["pending", "documents_submitted", "orientation_scheduled", "completed"]
    created_at: datetime
    updated_at: datetime


class StudentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[StudentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Document Schemas
class DocumentBase(BaseModel):
    student_id: str
    document_type: Literal["id_proof", "transcript", "photo", "medical_form", "other"]
    file_name: str = Field(..., max_length=255)
    file_url: str = Field(..., max_length=1000)
    notes: Optional[str] = Field(default=None, max_length=500)


class DocumentCreate(DocumentBase):
    pass


class DocumentUpdate(BaseModel):
    status: Optional[Literal["pending_review", "approved", "rejected"]] = None
    review_notes: Optional[str] = Field(default=None, max_length=500)


class DocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    student_name: str
    document_type: Literal["id_proof", "transcript", "photo", "medical_form", "other"]
    file_name: str
    file_url: str
    status: Literal["pending_review", "approved", "rejected"]
    notes: Optional[str] = None
    review_notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class DocumentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[DocumentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Enrollment Schemas
class EnrollmentCreate(BaseModel):
    student_id: str


class EnrollmentUpdate(BaseModel):
    attendance_status: Optional[Literal["enrolled", "attended", "no_show"]] = None


class EnrollmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    session_id: str
    student_id: str
    student_name: str
    student_email: str
    attendance_status: Literal["enrolled", "attended", "no_show"]
    created_at: datetime


# Orientation Session Schemas
class OrientationSessionBase(BaseModel):
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    session_date: date
    start_time: str = Field(..., pattern=r"^([01]?[0-9]|2[0-3]):[0-5][0-9]$")
    end_time: str = Field(..., pattern=r"^([01]?[0-9]|2[0-3]):[0-5][0-9]$")
    location: str = Field(..., max_length=300)
    capacity: int = Field(..., ge=1, le=500)


class OrientationSessionCreate(OrientationSessionBase):
    pass


class OrientationSessionUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    session_date: Optional[date] = None
    start_time: Optional[str] = Field(default=None, pattern=r"^([01]?[0-9]|2[0-3]):[0-5][0-9]$")
    end_time: Optional[str] = Field(default=None, pattern=r"^([01]?[0-9]|2[0-3]):[0-5][0-9]$")
    location: Optional[str] = Field(default=None, max_length=300)
    capacity: Optional[int] = Field(default=None, ge=1, le=500)
    status: Optional[Literal["scheduled", "in_progress", "completed", "cancelled"]] = None


class OrientationSessionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    description: Optional[str] = None
    session_date: date
    start_time: str
    end_time: str
    location: str
    capacity: int
    enrolled_count: int
    status: Literal["scheduled", "in_progress", "completed", "cancelled"]
    enrollments: List[EnrollmentResponse]
    created_at: datetime
    updated_at: datetime


class OrientationSessionListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[OrientationSessionResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class StatusBreakdown(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    pending: int = 0
    documents_submitted: int = 0
    orientation_scheduled: int = 0
    completed: int = 0


class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_students: int
    students_pending: int
    students_completed: int
    documents_pending_review: int
    upcoming_sessions: int
    recent_registrations: List[StudentResponse]
    status_breakdown: StatusBreakdown