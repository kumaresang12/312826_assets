from datetime import datetime, date
from typing import Optional, List, Any
from pydantic import BaseModel, Field, ConfigDict
from typing import Literal


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Student Schemas
class StudentBase(BaseModel):
    email: str = Field(..., max_length=255)
    full_name: str = Field(..., max_length=200)
    phone_number: Optional[str] = Field(default=None, max_length=20)
    date_of_birth: Optional[date] = None
    address: Optional[str] = Field(default=None, max_length=500)
    program: Optional[str] = Field(default=None, max_length=200)
    enrollment_term: Optional[str] = Field(default=None, max_length=50)


class StudentCreate(BaseModel):
    email: str = Field(..., max_length=255)
    full_name: str = Field(..., max_length=200)
    phone_number: Optional[str] = Field(default=None, max_length=20)
    date_of_birth: Optional[date] = None
    address: Optional[str] = Field(default=None, max_length=500)
    program: Optional[str] = Field(default=None, max_length=200)
    enrollment_term: Optional[str] = Field(default=None, max_length=50)


class StudentUpdate(BaseModel):
    full_name: Optional[str] = Field(default=None, max_length=200)
    phone_number: Optional[str] = Field(default=None, max_length=20)
    date_of_birth: Optional[date] = None
    address: Optional[str] = Field(default=None, max_length=500)
    program: Optional[str] = Field(default=None, max_length=200)
    enrollment_term: Optional[str] = Field(default=None, max_length=50)
    status: Optional[Literal['pending', 'in_progress', 'completed', 'blocked']] = None


class StudentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_number: str
    email: str
    full_name: str
    phone_number: Optional[str] = None
    date_of_birth: Optional[date] = None
    address: Optional[str] = None
    program: Optional[str] = None
    enrollment_term: Optional[str] = None
    status: Literal['pending', 'in_progress', 'completed', 'blocked']
    progress_percentage: int
    created_at: datetime
    updated_at: datetime


class StudentListResponse(BaseModel):
    items: List[StudentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Document Schemas
class DocumentCreate(BaseModel):
    student_id: str
    document_type: Literal['government_id', 'transcript', 'proof_of_address', 'vaccination_record', 'other']
    file_name: str = Field(..., max_length=255)
    file_url: str = Field(..., max_length=1000)
    file_size_bytes: int = Field(..., ge=1, le=10485760)
    mime_type: Optional[str] = Field(default=None, max_length=100)
    notes: Optional[str] = Field(default=None, max_length=1000)


class DocumentUpdate(BaseModel):
    document_type: Optional[Literal['government_id', 'transcript', 'proof_of_address', 'vaccination_record', 'other']] = None
    notes: Optional[str] = Field(default=None, max_length=1000)


class DocumentReview(BaseModel):
    decision: Literal['approved', 'rejected']
    reviewer_notes: Optional[str] = Field(default=None, max_length=1000)


class DocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    student_name: str
    document_type: Literal['government_id', 'transcript', 'proof_of_address', 'vaccination_record', 'other']
    file_name: str
    file_url: str
    file_size_bytes: int
    mime_type: Optional[str] = None
    status: Literal['pending', 'approved', 'rejected', 'expired']
    notes: Optional[str] = None
    reviewer_notes: Optional[str] = None
    reviewed_at: Optional[datetime] = None
    version: int
    created_at: datetime
    updated_at: datetime


class DocumentListResponse(BaseModel):
    items: List[DocumentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Task Schemas
class TaskCreate(BaseModel):
    student_id: str
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    category: Literal['academic', 'administrative', 'financial', 'compliance']
    due_date: Optional[date] = None
    depends_on_task_id: Optional[str] = None


class TaskUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    category: Optional[Literal['academic', 'administrative', 'financial', 'compliance']] = None
    status: Optional[Literal['not_started', 'in_progress', 'completed', 'blocked']] = None
    due_date: Optional[date] = None
    depends_on_task_id: Optional[str] = None


class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    student_name: str
    title: str
    description: Optional[str] = None
    category: Literal['academic', 'administrative', 'financial', 'compliance']
    status: Literal['not_started', 'in_progress', 'completed', 'blocked']
    due_date: Optional[date] = None
    is_overdue: bool
    depends_on_task_id: Optional[str] = None
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class TaskListResponse(BaseModel):
    items: List[TaskResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Notification Schemas
class NotificationCreate(BaseModel):
    student_id: str
    notification_type: Literal['reminder', 'approval', 'rejection', 'system', 'deadline']
    title: str = Field(..., max_length=200)
    message: str = Field(..., max_length=2000)


class NotificationUpdate(BaseModel):
    is_read: Optional[bool] = None


class NotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    notification_type: Literal['reminder', 'approval', 'rejection', 'system', 'deadline']
    title: str
    message: str
    is_read: bool
    created_at: datetime
    updated_at: datetime


class NotificationListResponse(BaseModel):
    items: List[NotificationResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Stats
class DashboardStats(BaseModel):
    total_students: int
    students_pending: int
    students_in_progress: int
    students_completed: int
    students_blocked: int
    documents_pending_review: int
    documents_approved: int
    documents_rejected: int
    tasks_overdue: int
    average_progress_percentage: float