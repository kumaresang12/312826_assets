from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict

# Error Response Schema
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
    phone: Optional[str] = Field(None, max_length=20)
    enrollment_term: str = Field(..., max_length=20)
    program: Optional[str] = Field(None, max_length=100)
    student_id_number: Optional[str] = Field(None, max_length=50)

class StudentRequest(StudentBase):
    pass

class StudentUpdate(BaseModel):
    email: Optional[str] = Field(None, max_length=255)
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    phone: Optional[str] = Field(None, max_length=20)
    enrollment_term: Optional[str] = Field(None, max_length=20)
    program: Optional[str] = Field(None, max_length=100)
    student_id_number: Optional[str] = Field(None, max_length=50)

class StudentResponse(StudentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal['pending', 'in_progress', 'completed', 'blocked']
    progress_percentage: int = Field(ge=0, le=100)
    created_at: datetime
    updated_at: datetime

# Checklist Item Schemas
class ChecklistItemBase(BaseModel):
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(None, max_length=500)
    category: Literal['registration', 'documents', 'academic', 'housing', 'financial']
    required: bool = True
    order_index: int = Field(ge=0)
    due_date: Optional[date] = None

class ChecklistItemUpdate(BaseModel):
    status: Literal['pending', 'in_progress', 'completed', 'failed']
    notes: Optional[str] = Field(None, max_length=500)

class ChecklistItemResponse(ChecklistItemBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    status: Literal['pending', 'in_progress', 'completed', 'failed']
    notes: Optional[str] = Field(None, max_length=500)
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

# Document Schemas
class DocumentBase(BaseModel):
    document_type: Literal['transcript', 'id_document', 'photo', 'immunization', 'financial', 'other']
    file_name: str = Field(..., max_length=255)
    file_url: str = Field(..., max_length=500)
    file_size: Optional[int] = Field(None, ge=0)
    description: Optional[str] = Field(None, max_length=500)

class DocumentRequest(DocumentBase):
    student_id: str

class DocumentUpdate(BaseModel):
    status: Optional[Literal['uploaded', 'pending_review', 'approved', 'rejected']] = None
    review_notes: Optional[str] = Field(None, max_length=1000)

class DocumentResponse(DocumentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    status: Literal['uploaded', 'pending_review', 'approved', 'rejected']
    review_notes: Optional[str] = Field(None, max_length=1000)
    uploaded_at: datetime
    reviewed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

# Integration Schemas
class IntegrationBase(BaseModel):
    name: str = Field(..., max_length=100)
    system_type: Literal['sis', 'lms', 'email', 'library', 'housing', 'finance']
    endpoint_url: str = Field(..., max_length=500)
    configuration: Optional[dict[str, Any]] = None
    enabled: bool = True

class IntegrationRequest(IntegrationBase):
    api_key: Optional[str] = Field(None, max_length=255)

class IntegrationResponse(IntegrationBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal['active', 'inactive', 'error', 'maintenance']
    last_sync_at: Optional[datetime] = None
    error_message: Optional[str] = Field(None, max_length=1000)
    created_at: datetime
    updated_at: datetime

# Pagination Response
class StudentListResponse(BaseModel):
    students: List[StudentResponse]
    total: int
    page: int
    page_size: int

class DocumentListResponse(BaseModel):
    documents: List[DocumentResponse]
    total: int
    page: int
    page_size: int

# Dashboard Stats Response
class DashboardStatsResponse(BaseModel):
    total_students: int
    pending_students: int
    completed_students: int
    pending_documents: int
    active_integrations: int
    recent_registrations: int

# Sync Response
class SyncResponse(BaseModel):
    message: str
    sync_id: str