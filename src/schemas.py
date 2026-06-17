from datetime import datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict, EmailStr


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# User Schemas
class UserBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: str = Field(..., max_length=255)
    full_name: str = Field(..., max_length=100)
    role: Literal["admin", "user", "viewer"]
    avatar_url: Optional[str] = Field(default=None, max_length=500)


class UserCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: str = Field(..., max_length=255)
    full_name: str = Field(..., max_length=100)
    role: Literal["admin", "user", "viewer"]
    avatar_url: Optional[str] = Field(default=None, max_length=500)


class UserUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    full_name: Optional[str] = Field(default=None, max_length=100)
    role: Optional[Literal["admin", "user", "viewer"]] = None
    status: Optional[Literal["active", "inactive", "pending"]] = None
    avatar_url: Optional[str] = Field(default=None, max_length=500)


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    full_name: str
    role: Literal["admin", "user", "viewer"]
    status: Literal["active", "inactive", "pending"]
    avatar_url: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class UserListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[UserResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Document Schemas
class DocumentBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    file_name: str = Field(..., max_length=255)
    file_url: str = Field(..., max_length=500)
    file_size: int = Field(..., ge=0)
    file_type: str = Field(..., max_length=50)
    category: Literal["report", "contract", "invoice", "policy", "other"]


class DocumentCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    file_name: str = Field(..., max_length=255)
    file_url: str = Field(..., max_length=500)
    file_size: int = Field(..., ge=0)
    file_type: str = Field(..., max_length=50)
    category: Literal["report", "contract", "invoice", "policy", "other"]
    uploaded_by: str


class DocumentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    category: Optional[Literal["report", "contract", "invoice", "policy", "other"]] = None
    status: Optional[Literal["draft", "pending_review", "approved", "rejected"]] = None


class DocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    description: Optional[str] = None
    file_name: str
    file_url: str
    file_size: int
    file_type: str
    category: Literal["report", "contract", "invoice", "policy", "other"]
    status: Literal["draft", "pending_review", "approved", "rejected"]
    uploaded_by: str
    uploader_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class DocumentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[DocumentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Notification Schemas
class NotificationBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    user_id: str
    type: Literal["document_uploaded", "document_approved", "document_rejected", "user_registered", "system"]
    title: str = Field(..., max_length=200)
    message: str = Field(..., max_length=500)
    reference_id: Optional[str] = None
    reference_type: Optional[Literal["document", "user"]] = None


class NotificationCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    user_id: str
    type: Literal["document_uploaded", "document_approved", "document_rejected", "user_registered", "system"]
    title: str = Field(..., max_length=200)
    message: str = Field(..., max_length=500)
    reference_id: Optional[str] = None
    reference_type: Optional[Literal["document", "user"]] = None


class NotificationUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    is_read: Optional[bool] = None


class NotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    type: Literal["document_uploaded", "document_approved", "document_rejected", "user_registered", "system"]
    title: str
    message: str
    is_read: bool
    reference_id: Optional[str] = None
    reference_type: Optional[Literal["document", "user"]] = None
    created_at: datetime
    updated_at: datetime


class NotificationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[NotificationResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Stats
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_users: int
    active_users: int
    pending_users: int
    total_documents: int
    documents_pending_review: int
    documents_approved: int
    documents_rejected: int
    unread_notifications: int


# Mark All Read Request
class MarkAllReadRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    user_id: str


# Mark All Read Response
class MarkAllReadResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    updated_count: int


# Health Check Response
class HealthResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: str
    timestamp: datetime