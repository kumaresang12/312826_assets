from datetime import date, datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict

# Health check response
class HealthResponse(BaseModel):
    status: str

# Error response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# Student schemas
class StudentCreateRequest(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    email: str = Field(max_length=255)
    password: str = Field(min_length=8, max_length=128)
    phone: str = Field(max_length=20)
    date_of_birth: date
    address: Optional[str] = Field(None, max_length=500)
    program: str = Field(max_length=100)
    expected_start_date: date
    emergency_contact_name: Optional[str] = Field(None, max_length=100)
    emergency_contact_phone: Optional[str] = Field(None, max_length=20)

class StudentUpdateRequest(BaseModel):
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    phone: Optional[str] = Field(None, max_length=20)
    address: Optional[str] = Field(None, max_length=500)
    program: Optional[str] = Field(None, max_length=100)
    expected_start_date: Optional[date] = None
    emergency_contact_name: Optional[str] = Field(None, max_length=100)
    emergency_contact_phone: Optional[str] = Field(None, max_length=20)

class StudentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_number: str
    first_name: str
    last_name: str
    email: str
    phone: str
    date_of_birth: date
    address: Optional[str] = None
    program: str
    expected_start_date: date
    emergency_contact_name: Optional[str] = None
    emergency_contact_phone: Optional[str] = None
    profile_picture_url: Optional[str] = None
    verification_status: Literal['pending', 'verified', 'rejected']
    email_verified: bool
    created_at: datetime
    updated_at: datetime

# Profile picture response
class ProfilePictureResponse(BaseModel):
    profile_picture_url: str

# Document schemas
class DocumentUpdateRequest(BaseModel):
    type: Optional[Literal['transcript', 'diploma', 'id_document', 'other']] = None
    description: Optional[str] = Field(None, max_length=500)

class DocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    filename: str
    type: Literal['transcript', 'diploma', 'id_document', 'other']
    description: Optional[str] = None
    file_size: int = Field(ge=0)
    mime_type: str
    file_url: str
    status: Literal['pending', 'processing', 'verified', 'rejected']
    rejection_reason: Optional[str] = None
    resubmission_count: int = Field(ge=0)
    virus_scan_status: Literal['pending', 'clean', 'infected']
    ocr_text: Optional[str] = None
    uploaded_at: datetime
    verified_at: Optional[datetime] = None

# Document rejection request
class DocumentRejectRequest(BaseModel):
    rejection_reason: str = Field(max_length=500)

# Verification request schemas
class VerificationRequestResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    request_type: Literal['document_verification', 'profile_verification']
    status: Literal['pending', 'in_progress', 'completed', 'failed']
    priority: Literal['low', 'normal', 'high']
    notes: Optional[str] = Field(None, max_length=1000)
    assigned_to: Optional[str] = Field(None, max_length=100)
    estimated_completion: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime
    completed_at: Optional[datetime] = None

# Paginated response schemas
class StudentsListResponse(BaseModel):
    students: List[StudentResponse]
    total: int
    page: int
    page_size: int

class DocumentsListResponse(BaseModel):
    documents: List[DocumentResponse]
    total: int
    page: int
    page_size: int

class VerificationRequestsListResponse(BaseModel):
    verification_requests: List[VerificationRequestResponse]
    total: int
    page: int
    page_size: int

class DocumentsUploadResponse(BaseModel):
    documents: List[DocumentResponse]