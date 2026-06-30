from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime, date
import base64

# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# Application Schemas
class ApplicationBase(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    email: str = Field(max_length=255)
    phone: Optional[str] = Field(None, max_length=20)
    date_of_birth: Optional[date] = None
    address: Optional[str] = Field(None, max_length=500)
    program: str = Field(max_length=100)
    gpa: Optional[float] = Field(None, ge=0, le=4.0)
    sat_score: Optional[int] = Field(None, ge=400, le=1600)
    act_score: Optional[int] = Field(None, ge=1, le=36)
    essay: str

class ApplicationCreateRequest(ApplicationBase):
    pass

class ApplicationUpdateRequest(BaseModel):
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    phone: Optional[str] = Field(None, max_length=20)
    address: Optional[str] = Field(None, max_length=500)
    gpa: Optional[float] = Field(None, ge=0, le=4.0)
    sat_score: Optional[int] = Field(None, ge=400, le=1600)
    act_score: Optional[int] = Field(None, ge=1, le=36)
    essay: Optional[str] = None
    status: Optional[Literal['submitted', 'under_review', 'admitted', 'rejected', 'hold']] = None
    admin_notes: Optional[str] = None

class ApplicationResponse(ApplicationBase):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    application_number: str
    status: Literal['submitted', 'under_review', 'admitted', 'rejected', 'hold']
    admission_score: Optional[float] = None
    admin_notes: Optional[str] = None
    submitted_at: datetime
    decision_date: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

# Document Schemas
class DocumentCreateRequest(BaseModel):
    application_id: str
    document_type: Literal['transcript', 'test_scores', 'recommendation_letter', 'essay', 'other']
    filename: str = Field(max_length=255)
    file_data: str  # base64 encoded
    description: Optional[str] = Field(None, max_length=500)

class DocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    application_id: str
    document_type: Literal['transcript', 'test_scores', 'recommendation_letter', 'essay', 'other']
    filename: str
    file_size: int
    mime_type: str
    status: Literal['uploaded', 'processing', 'verified', 'rejected']
    description: Optional[str] = None
    upload_url: str
    created_at: datetime
    updated_at: datetime

# Student Schemas
class StudentUpdateRequest(BaseModel):
    phone: Optional[str] = Field(None, max_length=20)
    address: Optional[str] = Field(None, max_length=500)
    emergency_contact: Optional[str] = Field(None, max_length=255)
    enrollment_status: Optional[Literal['enrolled', 'deferred', 'withdrawn']] = None
    advisor_notes: Optional[str] = None

class StudentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    student_id: str
    first_name: str
    last_name: str
    email: str
    phone: Optional[str] = None
    date_of_birth: Optional[date] = None
    address: Optional[str] = None
    program: str
    enrollment_status: Literal['enrolled', 'deferred', 'withdrawn']
    enrollment_date: date
    gpa: Optional[float] = None
    credit_hours: int
    emergency_contact: Optional[str] = None
    advisor_notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime

# Dashboard Schema
class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    total_applications: int
    pending_review: int
    admitted_students: int
    enrolled_students: int
    documents_pending: int
    avg_processing_days: float
    applications_by_status: dict[str, int]