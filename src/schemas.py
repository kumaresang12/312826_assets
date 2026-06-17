from datetime import datetime, date
from typing import Optional, List, Any
from pydantic import BaseModel, Field, ConfigDict
from typing import Literal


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
    date_of_birth: Optional[date] = None
    address: Optional[str] = Field(default=None, max_length=500)
    program: Optional[str] = Field(default=None, max_length=200)
    enrollment_term: Optional[str] = Field(default=None, max_length=50)


class StudentCreate(StudentBase):
    pass


class StudentUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    phone: Optional[str] = Field(default=None, max_length=20)
    date_of_birth: Optional[date] = None
    address: Optional[str] = Field(default=None, max_length=500)
    program: Optional[str] = Field(default=None, max_length=200)
    enrollment_term: Optional[str] = Field(default=None, max_length=50)
    status: Optional[Literal['pending', 'in_progress', 'completed', 'on_hold']] = None


class StudentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_number: str
    first_name: str
    last_name: str
    email: str
    phone: Optional[str] = None
    date_of_birth: Optional[date] = None
    address: Optional[str] = None
    program: Optional[str] = None
    enrollment_term: Optional[str] = None
    status: Literal['pending', 'in_progress', 'completed', 'on_hold']
    progress_percentage: int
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
    document_type: Literal['government_id', 'transcript', 'proof_of_address', 'vaccination_record', 'other']
    file_name: str = Field(..., max_length=255)
    file_url: str = Field(..., max_length=1000)
    file_size_bytes: Optional[int] = Field(default=None, ge=1, le=10485760)
    notes: Optional[str] = Field(default=None, max_length=1000)


class DocumentCreate(DocumentBase):
    pass


class DocumentUpdate(BaseModel):
    document_type: Optional[Literal['government_id', 'transcript', 'proof_of_address', 'vaccination_record', 'other']] = None
    notes: Optional[str] = Field(default=None, max_length=1000)


class DocumentVerification(BaseModel):
    verification_status: Literal['verified', 'rejected']
    reviewer_notes: Optional[str] = Field(default=None, max_length=1000)


class DocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    student_name: str
    document_type: Literal['government_id', 'transcript', 'proof_of_address', 'vaccination_record', 'other']
    file_name: str
    file_url: str
    file_size_bytes: Optional[int] = None
    verification_status: Literal['pending', 'verified', 'rejected']
    reviewer_notes: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class DocumentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[DocumentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Task Schemas
class TaskBase(BaseModel):
    student_id: str
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    due_date: date
    category: Optional[Literal['document', 'form', 'orientation', 'payment', 'other']] = 'other'


class TaskCreate(TaskBase):
    pass


class TaskUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    due_date: Optional[date] = None
    status: Optional[Literal['not_started', 'in_progress', 'completed', 'blocked']] = None
    category: Optional[Literal['document', 'form', 'orientation', 'payment', 'other']] = None


class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    student_name: str
    title: str
    description: Optional[str] = None
    due_date: date
    status: Literal['not_started', 'in_progress', 'completed', 'blocked']
    category: Literal['document', 'form', 'orientation', 'payment', 'other']
    is_overdue: bool
    created_at: datetime
    updated_at: datetime


class TaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Stats
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_students: int
    students_pending: int
    students_in_progress: int
    students_completed: int
    total_documents: int
    documents_pending_review: int
    documents_verified: int
    documents_rejected: int
    total_tasks: int
    tasks_overdue: int
    average_progress_percentage: float