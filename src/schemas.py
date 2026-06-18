from datetime import datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, ConfigDict, Field


# Pagination
class PaginationMeta(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    page: int
    page_size: int
    total_items: int
    total_pages: int


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Task Schemas
class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    client_id: str
    client_name: str
    project_id: str
    project_name: str
    step_name: str
    task_type: Literal["Review", "Approve", "Input Required"]
    status: Literal["Mark as completed", "Completed"]
    assigned_at: datetime
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class TaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskResponse]
    pagination: PaginationMeta


class TaskStatusUpdateRequest(BaseModel):
    status: Literal["Mark as completed", "Completed"]


# Client Schemas
class ClientResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    created_at: Optional[datetime] = None


class ClientListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ClientResponse]
    pagination: PaginationMeta


# Project Schemas
class ProjectBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)


class ProjectCreateRequest(ProjectBase):
    client_id: str


class ProjectUpdateRequest(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    status: Optional[Literal["Active", "Completed", "On Hold", "Archived"]] = None


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    client_id: str
    client_name: str
    status: Literal["Active", "Completed", "On Hold", "Archived"]
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProjectResponse]
    pagination: PaginationMeta


# File Schemas
class FileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    filename: str
    size: int
    mime_type: str
    url: Optional[str] = None
    purpose: Optional[Literal["knowledge", "attachment", "avatar"]] = None
    created_at: Optional[datetime] = None


# Connector Schemas
class ConnectorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    category: Literal["Database", "API", "File Storage", "Analytics", "Communication"]
    icon_url: Optional[str] = None
    is_enabled: bool


class ConnectorListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ConnectorResponse]


# Model Schemas
class ModelResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    provider: str
    description: Optional[str] = None
    max_tokens: int
    supports_vision: bool
    supports_function_calling: bool


class ModelListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ModelResponse]


# Agent Schemas
class AgentBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    avatar_url: Optional[str] = Field(None, max_length=500)
    category: Literal["Reinvention", "Analytics", "Automation", "Research", "Custom"]
    instructions: Optional[str] = Field(None, max_length=10000)
    model_id: Optional[str] = None
    temperature: Optional[float] = Field(None, ge=0, le=2)
    max_tokens: Optional[int] = Field(None, ge=1, le=32000)


class AgentCreateRequest(AgentBase):
    knowledge_file_ids: Optional[List[str]] = None
    connector_ids: Optional[List[str]] = None


class AgentUpdateRequest(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    avatar_url: Optional[str] = Field(None, max_length=500)
    category: Optional[Literal["Reinvention", "Analytics", "Automation", "Research", "Custom"]] = None
    instructions: Optional[str] = Field(None, max_length=10000)
    model_id: Optional[str] = None
    temperature: Optional[float] = Field(None, ge=0, le=2)
    max_tokens: Optional[int] = Field(None, ge=1, le=32000)
    knowledge_file_ids: Optional[List[str]] = None
    connector_ids: Optional[List[str]] = None


class AgentPublishRequest(BaseModel):
    visibility: Literal["Private", "Team", "Organization", "Public"]


class AgentPreviewRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=5000)


class AgentPreviewResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    response: str
    tokens_used: Optional[int] = None


class AgentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    avatar_url: Optional[str] = None
    category: Literal["Reinvention", "Analytics", "Automation", "Research", "Custom"]
    status: Literal["Draft", "Published", "Archived"]
    instructions: Optional[str] = None
    model_id: Optional[str] = None
    model_name: Optional[str] = None
    temperature: Optional[float] = None
    max_tokens: Optional[int] = None
    knowledge_files: Optional[List[FileResponse]] = None
    connectors: Optional[List[ConnectorResponse]] = None
    visibility: Optional[Literal["Private", "Team", "Organization", "Public"]] = None
    rating: Optional[float] = None
    usage_count: int = 0
    created_by_id: str
    created_by_name: str
    created_at: datetime
    updated_at: datetime
    published_at: Optional[datetime] = None


class AgentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AgentResponse]
    pagination: PaginationMeta


# Message Schemas
class MessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    role: Literal["user", "assistant"]
    content: str
    attachments: Optional[List[FileResponse]] = None
    created_at: datetime


class ChatMessageRequest(BaseModel):
    content: str = Field(..., min_length=1, max_length=5000)
    attachment_ids: Optional[List[str]] = None


class ChatMessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    user_message: MessageResponse
    assistant_message: MessageResponse


# Chat Schemas
class ChatBase(BaseModel):
    title: Optional[str] = Field(None, max_length=255)
    project_id: Optional[str] = None
    agent_id: Optional[str] = None


class ChatCreateRequest(ChatBase):
    initial_message: Optional[str] = Field(None, max_length=5000)


class ChatUpdateRequest(BaseModel):
    title: Optional[str] = Field(None, max_length=255)
    is_archived: Optional[bool] = None


class ChatResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    project_id: Optional[str] = None
    project_name: Optional[str] = None
    agent_id: Optional[str] = None
    agent_name: Optional[str] = None
    is_archived: bool
    last_message_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class ChatDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    project_id: Optional[str] = None
    project_name: Optional[str] = None
    agent_id: Optional[str] = None
    agent_name: Optional[str] = None
    is_archived: Optional[bool] = None
    messages: List[MessageResponse]
    created_at: datetime


class ChatListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ChatResponse]
    pagination: PaginationMeta


# Favorite Schemas
class FavoriteCreateRequest(BaseModel):
    item_type: Literal["agent", "project", "chat"]
    item_id: str


class FavoriteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    item_type: Literal["agent", "project", "chat"]
    item_id: str
    item_name: str
    created_at: datetime


class FavoriteListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[FavoriteResponse]
    pagination: PaginationMeta


# Notification Schemas
class NotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    type: Literal["task_assigned", "task_completed", "project_update", "agent_published", "mention", "system"]
    title: str
    message: Optional[str] = None
    is_read: bool
    action_url: Optional[str] = None
    created_at: datetime


class NotificationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[NotificationResponse]
    pagination: PaginationMeta
    unread_count: int


# Activity Schemas
class ActivityResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    type: Literal["task", "project", "agent", "chat"]
    description: str
    item_id: Optional[str] = None
    created_at: datetime


# Dashboard Schemas
class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    pending_tasks: int
    active_projects: int
    published_agents: int
    total_chats: int
    recent_activity: Optional[List[ActivityResponse]] = None


# User Schemas
class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    role: str
    avatar_url: Optional[str] = None
    created_at: datetime