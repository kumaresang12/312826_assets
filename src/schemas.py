from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime, date

# Error Response Schema
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# Student Schemas
class StudentBase(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    email: str = Field(max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    date_of_birth: Optional[date] = None
    address: Optional[str] = Field(default=None, max_length=500)
    program: Optional[str] = Field(default=None, max_length=100)
    status: Optional[Literal['pending', 'active', 'completed', 'inactive']] = 'pending'

class StudentRequest(StudentBase):
    pass

class StudentUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    date_of_birth: Optional[date] = None
    address: Optional[str] = Field(default=None, max_length=500)
    program: Optional[str] = Field(default=None, max_length=100)
    status: Optional[Literal['pending', 'active', 'completed', 'inactive']] = None

class StudentResponse(StudentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    progress: int = Field(ge=0, le=100)
    created_at: datetime
    updated_at: datetime

# Task Schemas
class TaskBase(BaseModel):
    student_id: str
    title: str = Field(max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    type: Literal['document_upload', 'form_completion', 'meeting', 'verification', 'other']
    due_date: Optional[datetime] = None
    status: Optional[Literal['pending', 'in_progress', 'completed', 'overdue']] = 'pending'
    priority: Optional[Literal['low', 'medium', 'high']] = 'medium'

class TaskRequest(TaskBase):
    pass

class TaskUpdate(BaseModel):
    student_id: Optional[str] = None
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    type: Optional[Literal['document_upload', 'form_completion', 'meeting', 'verification', 'other']] = None
    due_date: Optional[datetime] = None
    status: Optional[Literal['pending', 'in_progress', 'completed', 'overdue']] = None
    priority: Optional[Literal['low', 'medium', 'high']] = None

class TaskResponse(TaskBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

# Document Schemas
class DocumentBase(BaseModel):
    student_id: str
    name: str = Field(max_length=255)
    type: Literal['transcript', 'id_card', 'photo', 'application', 'other']
    file_url: str = Field(max_length=500)
    file_size: Optional[int] = Field(default=None, ge=0)
    mime_type: Optional[str] = Field(default=None, max_length=100)
    status: Optional[Literal['pending', 'processing', 'verified', 'rejected']] = 'pending'

class DocumentRequest(DocumentBase):
    pass

class DocumentUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=255)
    type: Optional[Literal['transcript', 'id_card', 'photo', 'application', 'other']] = None
    file_size: Optional[int] = Field(default=None, ge=0)
    mime_type: Optional[str] = Field(default=None, max_length=100)
    status: Optional[Literal['pending', 'processing', 'verified', 'rejected']] = None
    verification_notes: Optional[str] = Field(default=None, max_length=1000)

class DocumentResponse(DocumentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    verification_notes: Optional[str] = Field(default=None, max_length=1000)
    created_at: datetime
    updated_at: datetime

# Pagination Response Schemas
class StudentListResponse(BaseModel):
    students: List[StudentResponse]
    total: int
    page: int
    page_size: int

class TaskListResponse(BaseModel):
    tasks: List[TaskResponse]
    total: int
    page: int
    page_size: int

class DocumentListResponse(BaseModel):
    documents: List[DocumentResponse]
    total: int
    page: int
    page_size: int