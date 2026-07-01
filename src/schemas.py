from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Pagination
class PaginationMeta(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    page: int = Field(ge=1)
    page_size: int = Field(ge=1)
    total_items: int = Field(ge=0)
    total_pages: int = Field(ge=0)


# Document Schemas
class DocumentBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=1000)
    category: Literal["user_guide", "product_walkthrough", "training"]
    file_url: str = Field(max_length=2048)
    file_type: Literal["pdf", "doc", "docx", "ppt", "pptx", "video", "html"] = "pdf"
    file_size_bytes: Optional[int] = Field(default=None, ge=0)
    published_date: Optional[date] = None
    is_active: bool = True


class DocumentCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=1000)
    category: Literal["user_guide", "product_walkthrough", "training"]
    file_url: str = Field(max_length=2048)
    file_type: Literal["pdf", "doc", "docx", "ppt", "pptx", "video", "html"] = "pdf"
    file_size_bytes: Optional[int] = Field(default=None, ge=0)
    published_date: Optional[date] = None
    is_active: bool = True


class DocumentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=1000)
    category: Optional[Literal["user_guide", "product_walkthrough", "training"]] = None
    file_url: Optional[str] = Field(default=None, max_length=2048)
    file_type: Optional[Literal["pdf", "doc", "docx", "ppt", "pptx", "video", "html"]] = None
    file_size_bytes: Optional[int] = Field(default=None, ge=0)
    published_date: Optional[date] = None
    is_active: Optional[bool] = None


class DocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    description: Optional[str] = None
    category: Literal["user_guide", "product_walkthrough", "training"]
    file_url: str
    file_type: Literal["pdf", "doc", "docx", "ppt", "pptx", "video", "html"]
    file_size_bytes: Optional[int] = None
    published_date: Optional[date] = None
    is_active: bool
    view_count: int
    download_count: int
    created_at: datetime
    updated_at: datetime


class DocumentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[DocumentResponse]
    pagination: PaginationMeta


class DocumentDownloadResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    download_url: str
    filename: str
    file_type: Literal["pdf", "doc", "docx", "ppt", "pptx", "video", "html"]


class DocumentViewResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    view_url: str
    file_type: Literal["pdf", "doc", "docx", "ppt", "pptx", "video", "html"]


# FAQ Schemas
class FAQBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    question: str = Field(min_length=10, max_length=500)
    answer: str = Field(min_length=10, max_length=5000)
    category: Literal["general", "construct", "projects", "prompts", "agents"]
    display_order: int = Field(default=0, ge=0)
    is_active: bool = True


class FAQCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    question: str = Field(min_length=10, max_length=500)
    answer: str = Field(min_length=10, max_length=5000)
    category: Literal["general", "construct", "projects", "prompts", "agents"]
    display_order: Optional[int] = Field(default=0, ge=0)
    is_active: bool = True


class FAQUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    question: Optional[str] = Field(default=None, min_length=10, max_length=500)
    answer: Optional[str] = Field(default=None, min_length=10, max_length=5000)
    category: Optional[Literal["general", "construct", "projects", "prompts", "agents"]] = None
    display_order: Optional[int] = Field(default=None, ge=0)
    is_active: Optional[bool] = None


class FAQResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    question: str
    answer: str
    category: Literal["general", "construct", "projects", "prompts", "agents"]
    display_order: int
    is_active: bool
    created_at: datetime
    updated_at: datetime


class FAQListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[FAQResponse]
    pagination: PaginationMeta


class FAQCategoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    category: Literal["general", "construct", "projects", "prompts", "agents"]
    label: str
    faq_count: int = Field(ge=0)


class FAQCategoryListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    categories: List[FAQCategoryResponse]


# Notification Schemas
class NotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    message: str
    type: Literal["info", "success", "warning", "error"]
    is_read: bool
    link_url: Optional[str] = None
    created_at: datetime


class NotificationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[NotificationResponse]
    pagination: PaginationMeta


class UnreadCountResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    unread_count: int = Field(ge=0)


class MarkAllReadResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    updated_count: int


# Support Contact Schemas
class SupportContactsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: str
    message: str
    phone: Optional[str] = None
    hours: Optional[str] = None


# Global Search Schemas
class GlobalSearchResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    documents: List[DocumentResponse]
    faqs: List[FAQResponse]
    total_results: int = Field(ge=0)


# Health Check
class HealthResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: str