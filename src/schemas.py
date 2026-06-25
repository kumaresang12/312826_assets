from datetime import datetime, date
from typing import Optional, List, Any, Literal
from pydantic import BaseModel, ConfigDict, Field


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


class PaginationMeta(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    page: int
    page_size: int
    total_items: int
    total_pages: int


# Agent schemas
class AgentBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=255)
    description: str
    short_description: Optional[str] = Field(default=None, max_length=500)
    category_id: str
    icon_url: Optional[str] = None
    capabilities: Optional[List[str]] = None
    tags: Optional[List[str]] = None


class AgentCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=255)
    description: str
    short_description: Optional[str] = Field(default=None, max_length=500)
    category_id: str
    icon_url: Optional[str] = None
    capabilities: Optional[List[str]] = None
    tags: Optional[List[str]] = None


class AgentUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=255)
    description: Optional[str] = None
    short_description: Optional[str] = Field(default=None, max_length=500)
    category_id: Optional[str] = None
    icon_url: Optional[str] = None
    status: Optional[Literal["active", "inactive", "pending"]] = None
    is_featured: Optional[bool] = None
    capabilities: Optional[List[str]] = None
    tags: Optional[List[str]] = None


class AgentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: str
    short_description: Optional[str] = None
    category_id: str
    category_name: Optional[str] = None
    icon_url: Optional[str] = None
    status: Literal["active", "inactive", "pending"]
    is_featured: bool
    rating: float
    usage_count: int
    creator_id: str
    creator_name: Optional[str] = None
    capabilities: Optional[List[str]] = None
    tags: Optional[List[str]] = None
    created_at: datetime
    updated_at: datetime


class AgentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AgentResponse]
    pagination: PaginationMeta


# Category schemas
class CategoryBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    icon: Optional[str] = Field(default=None, max_length=50)


class CategoryCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    icon: Optional[str] = Field(default=None, max_length=50)


class CategoryUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    icon: Optional[str] = Field(default=None, max_length=50)


class CategoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    icon: Optional[str] = None
    agent_count: int
    created_at: datetime
    updated_at: datetime


class CategoryListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[CategoryResponse]


# User schemas
class UserUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=255)
    title: Optional[str] = Field(default=None, max_length=255)
    avatar_url: Optional[str] = None


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    title: Optional[str] = None
    avatar_url: Optional[str] = None
    created_at: datetime
    updated_at: datetime


# Project schemas
class ProjectCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=255)
    description: Optional[str] = None


class ProjectUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=255)
    description: Optional[str] = None


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    owner_id: str
    chat_count: int
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProjectResponse]
    pagination: PaginationMeta


# Chat schemas
class ChatCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, max_length=255)
    project_id: Optional[str] = None
    initial_message: Optional[str] = None


class ChatResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    project_id: Optional[str] = None
    project_name: Optional[str] = None
    user_id: str
    is_archived: bool
    last_message_at: Optional[datetime] = None
    message_count: int
    created_at: datetime
    updated_at: datetime


class ChatListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ChatResponse]
    pagination: PaginationMeta


class ArchiveChatRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    is_archived: bool


# Message schemas
class MessageCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    content: str
    file_ids: Optional[List[str]] = None


class MessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    chat_id: str
    role: Literal["user", "assistant"]
    content: str
    created_at: datetime


# Favorite schemas
class FavoriteCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    agent_id: str


class FavoriteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    agent_id: str
    agent: Optional[AgentResponse] = None
    created_at: datetime


class FavoriteListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[FavoriteResponse]
    pagination: PaginationMeta


# Notification schemas
class NotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    title: str
    message: str
    type: Literal["info", "success", "warning", "error"]
    is_read: bool
    link: Optional[str] = None
    created_at: datetime


class NotificationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[NotificationResponse]
    pagination: PaginationMeta
    unread_count: int


# Connector schemas
class ConnectorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    type: Literal["data_source", "api", "file_storage", "database"]
    icon_url: Optional[str] = None
    is_available: bool
    configuration_schema: Optional[dict[str, Any]] = None
    created_at: datetime


class ConnectorListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ConnectorResponse]


# Worklist schemas
class WorklistItemCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(max_length=255)
    description: Optional[str] = None
    status: Optional[Literal["pending", "in_progress", "completed", "blocked"]] = "pending"
    priority: Optional[Literal["high", "medium", "low"]] = "medium"
    due_date: Optional[date] = None
    project_id: Optional[str] = None


class WorklistItemUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, max_length=255)
    description: Optional[str] = None
    status: Optional[Literal["pending", "in_progress", "completed", "blocked"]] = None
    priority: Optional[Literal["high", "medium", "low"]] = None
    due_date: Optional[date] = None
    project_id: Optional[str] = None


class WorklistItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    description: Optional[str] = None
    status: Literal["pending", "in_progress", "completed", "blocked"]
    priority: Literal["high", "medium", "low"]
    due_date: Optional[date] = None
    project_id: Optional[str] = None
    project_name: Optional[str] = None
    assigned_to_id: str
    created_at: datetime
    updated_at: datetime


class WorklistItemListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[WorklistItemResponse]
    pagination: PaginationMeta


# Dashboard schemas
class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_projects: int
    total_chats: int
    total_agents_used: int
    pending_worklist_items: int
    recent_chats: List[ChatResponse]
    favorite_agents: List[AgentResponse]


# File upload schemas
class FileUploadResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    filename: str
    file_size: int
    mime_type: str
    url: str
    created_at: datetime


class MarkAllReadResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    updated_count: int