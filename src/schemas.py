from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict

# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# Student schemas
class StudentBase(BaseModel):
    first_name: str = Field(max_length=100)
    last_name: str = Field(max_length=100)
    email: str = Field(max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    program: str = Field(max_length=100)
    preferred_language: Literal["en", "es", "zh", "fr", "ar", "vi", "ko", "pt"] = "en"

class StudentCreate(StudentBase):
    pass

class StudentUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    phone: Optional[str] = Field(default=None, max_length=20)
    program: Optional[str] = Field(default=None, max_length=100)
    preferred_language: Optional[Literal["en", "es", "zh", "fr", "ar", "vi", "ko", "pt"]] = None
    status: Optional[Literal["pending", "in_progress", "completed", "blocked"]] = None

class StudentResponse(StudentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    status: Literal["pending", "in_progress", "completed", "blocked"]
    progress_percentage: int = Field(ge=0, le=100)
    created_at: datetime
    updated_at: datetime

class StudentListResponse(BaseModel):
    items: List[StudentResponse]
    total: int = Field(ge=0)
    page: int = Field(ge=1)
    page_size: int = Field(ge=1)
    pages: int = Field(ge=1)

# Task schemas
class TaskBase(BaseModel):
    title: str = Field(max_length=200)
    description: Optional[str] = None
    category: Literal["enrollment", "documents", "financial_aid", "orientation"]
    priority: Literal["low", "medium", "high"] = "medium"
    due_date: date

class TaskCreate(TaskBase):
    student_id: str

class TaskUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = None
    status: Optional[Literal["pending", "in_progress", "completed", "blocked"]] = None
    priority: Optional[Literal["low", "medium", "high"]] = None
    due_date: Optional[date] = None
    completion_notes: Optional[str] = None

class TaskResponse(TaskBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    status: Literal["pending", "in_progress", "completed", "blocked"]
    completion_notes: Optional[str] = None
    is_overdue: bool
    created_at: datetime
    updated_at: datetime

class TaskListResponse(BaseModel):
    items: List[TaskResponse]
    total: int = Field(ge=0)
    page: int = Field(ge=1)
    page_size: int = Field(ge=1)
    pages: int = Field(ge=1)

# Document schemas
class DocumentBase(BaseModel):
    name: str = Field(max_length=200)
    description: Optional[str] = None
    document_type: Literal["transcript", "id_document", "financial", "medical", "other"]
    file_url: str
    file_size: Optional[int] = Field(default=None, ge=0)

class DocumentCreate(DocumentBase):
    student_id: str

class DocumentUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = None
    status: Optional[Literal["pending", "submitted", "verified", "rejected"]] = None
    verification_notes: Optional[str] = None

class DocumentResponse(DocumentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    status: Literal["pending", "submitted", "verified", "rejected"]
    verification_notes: Optional[str] = None
    uploaded_at: datetime
    verified_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

class DocumentListResponse(BaseModel):
    items: List[DocumentResponse]
    total: int = Field(ge=0)
    page: int = Field(ge=1)
    page_size: int = Field(ge=1)
    pages: int = Field(ge=1)

# Notification schemas
class NotificationBase(BaseModel):
    title: str = Field(max_length=200)
    message: str
    channel: Literal["email", "sms", "push", "in_app"]
    priority: Literal["low", "medium", "high"] = "medium"

class NotificationCreate(NotificationBase):
    student_id: str

class NotificationUpdate(BaseModel):
    status: Optional[Literal["unread", "read", "archived"]] = None

class NotificationResponse(NotificationBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    status: Literal["unread", "read", "archived"]
    sent_at: Optional[datetime] = None
    read_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

class NotificationListResponse(BaseModel):
    items: List[NotificationResponse]
    total: int = Field(ge=0)
    page: int = Field(ge=1)
    page_size: int = Field(ge=1)
    pages: int = Field(ge=1)