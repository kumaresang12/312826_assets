from datetime import datetime
from typing import Optional, List, Literal, Any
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


# Client schemas
class ClientResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    created_at: datetime


class ClientListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ClientResponse]


# Project schemas
class ProjectBase(BaseModel):
    name: str = Field(max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)


class ProjectCreate(ProjectBase):
    client_id: str


class ProjectUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    client_id: str
    client_name: str
    archived: bool
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProjectResponse]
    pagination: PaginationMeta


# Task schemas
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
    created_at: datetime
    updated_at: datetime


class TaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskResponse]
    pagination: PaginationMeta


class TaskStatusUpdate(BaseModel):
    status: Literal["Mark as completed", "Completed"]


# Agent schemas
class AgentBase(BaseModel):
    name: str = Field(max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    icon: Optional[str] = Field(default=None, max_length=100)
    category: Literal["Research", "Data Analysis", "Support", "Creative", "Custom"] = "Custom"


class AgentCreate(AgentBase):
    pass


class AgentUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    icon: Optional[str] = Field(default=None, max_length=100)
    instructions: Optional[str] = None
    instruction_template: Optional[Literal["News Digest", "Data Analyst", "Support Agent", "Researcher", "Custom"]] = None
    model_id: Optional[str] = None
    prompt_examples: Optional[List[str]] = None
    category: Optional[Literal["Research", "Data Analysis", "Support", "Creative", "Custom"]] = None


class AgentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    icon: Optional[str] = None
    instructions: Optional[str] = None
    instruction_template: Optional[Literal["News Digest", "Data Analyst", "Support Agent", "Researcher", "Custom"]] = None
    model_id: Optional[str] = None
    model_name: Optional[str] = None
    prompt_examples: List[str] = []
    category: Literal["Research", "Data Analysis", "Support", "Creative", "Custom"]
    status: Literal["draft", "published", "archived"]
    completion_percentage: int
    created_at: datetime
    updated_at: datetime


class AgentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AgentResponse]
    pagination: PaginationMeta


class AgentPreviewRequest(BaseModel):
    message: str = Field(max_length=5000)


class AgentPreviewResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    response: str
    response_time_ms: int


# Knowledge file schemas
class KnowledgeFileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    agent_id: str
    filename: str
    file_type: Literal["pdf", "docx", "csv", "txt"]
    file_size_bytes: int
    uploaded_at: datetime


class KnowledgeFileListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[KnowledgeFileResponse]


# Model schemas
class ModelResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: str
    is_recommended: bool


class ModelListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ModelResponse]


# Chat schemas
class ChatCreate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=200)
    project_id: Optional[str] = None
    agent_id: Optional[str] = None
    initial_message: Optional[str] = Field(default=None, max_length=5000)


class ChatResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    project_id: Optional[str] = None
    agent_id: Optional[str] = None
    archived: bool
    last_message_at: Optional[datetime] = None
    created_at: datetime


class ChatMessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    chat_id: str
    role: Literal["user", "assistant"]
    content: str
    response_time_ms: Optional[int] = None
    created_at: datetime


class ChatDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    project_id: Optional[str] = None
    agent_id: Optional[str] = None
    archived: bool
    messages: List[ChatMessageResponse]
    created_at: datetime


class ChatListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ChatResponse]
    pagination: PaginationMeta


class ChatMessageCreate(BaseModel):
    content: str = Field(max_length=5000)


# Favorite schemas
class FavoriteCreate(BaseModel):
    entity_type: Literal["agent", "project", "chat"]
    entity_id: str


class FavoriteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    entity_type: Literal["agent", "project", "chat"]
    entity_id: str
    entity_name: str
    created_at: datetime


class FavoriteListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[FavoriteResponse]
    pagination: PaginationMeta


# Notification schemas
class NotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    message: str
    type: Literal["info", "success", "warning", "error"]
    is_read: bool
    created_at: datetime


class NotificationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[NotificationResponse]
    pagination: PaginationMeta
    unread_count: int


# Dashboard schemas
class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_agents: int
    published_agents: int
    total_projects: int
    pending_tasks: int
    recent_chats_count: int


# Connector schemas
class ConnectorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: str
    icon: str
    is_available: bool


class ConnectorListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ConnectorResponse]


# User schemas
class UserProfileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    title: str
    avatar_url: Optional[str] = None


# Archive request schema
class ArchiveRequest(BaseModel):
    archived: bool