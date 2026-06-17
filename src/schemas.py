"""Pydantic schemas for request/response validation."""
from datetime import datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, ConfigDict, Field


# ========== Pagination ==========
class PaginationMeta(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    page: int
    page_size: int
    total_items: int
    total_pages: int


# ========== Error ==========
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# ========== Task ==========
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


# ========== Client ==========
class ClientBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    industry: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=1000)


class ClientCreateRequest(ClientBase):
    pass


class ClientResponse(ClientBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime


class ClientListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ClientResponse]
    pagination: PaginationMeta


# ========== Project ==========
class ProjectBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    status: Literal["Active", "Completed", "On Hold", "Archived"] = "Active"


class ProjectCreateRequest(ProjectBase):
    client_id: str


class ProjectUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    status: Optional[Literal["Active", "Completed", "On Hold", "Archived"]] = None


class ProjectResponse(ProjectBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    client_id: str
    client_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProjectResponse]
    pagination: PaginationMeta


# ========== File Reference ==========
class FileReference(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    filename: str


# ========== Connector Reference ==========
class ConnectorReference(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str


# ========== Agent ==========
class AgentBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    category: Literal["Analysis", "Automation", "Research", "Communication", "Data Processing"]


class AgentCreateRequest(AgentBase):
    avatar_url: Optional[str] = Field(default=None, max_length=500)
    instructions: Optional[str] = Field(default=None, max_length=10000)
    model_id: Optional[str] = None
    temperature: Optional[float] = Field(default=None, ge=0, le=2)
    max_tokens: Optional[int] = Field(default=None, ge=100, le=32000)
    knowledge_file_ids: Optional[List[str]] = None
    connector_ids: Optional[List[str]] = None


class AgentUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    category: Optional[Literal["Analysis", "Automation", "Research", "Communication", "Data Processing"]] = None
    avatar_url: Optional[str] = Field(default=None, max_length=500)
    instructions: Optional[str] = Field(default=None, max_length=10000)
    model_id: Optional[str] = None
    temperature: Optional[float] = Field(default=None, ge=0, le=2)
    max_tokens: Optional[int] = Field(default=None, ge=100, le=32000)
    knowledge_file_ids: Optional[List[str]] = None
    connector_ids: Optional[List[str]] = None


class AgentResponse(AgentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal["Draft", "Published", "Archived"]
    avatar_url: Optional[str] = None
    instructions: Optional[str] = None
    model_id: Optional[str] = None
    model_name: Optional[str] = None
    temperature: float = 0.7
    max_tokens: int = 4096
    knowledge_files: List[FileReference] = []
    connectors: List[ConnectorReference] = []
    rating: Optional[float] = None
    usage_count: int = 0
    created_by: str
    published_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class AgentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AgentResponse]
    pagination: PaginationMeta


class AgentPreviewRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=4000)


class AgentPreviewResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    response: str
    tokens_used: Optional[int] = None


# ========== Message ==========
class MessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    chat_id: str
    role: Literal["user", "assistant"]
    content: str
    created_at: datetime


class MessageCreateRequest(BaseModel):
    content: str = Field(..., min_length=1, max_length=4000)


# ========== Chat ==========
class ChatBase(BaseModel):
    title: str = Field(..., max_length=255)


class ChatCreateRequest(BaseModel):
    title: Optional[str] = Field(default=None, max_length=255)
    project_id: Optional[str] = None
    initial_message: Optional[str] = Field(default=None, max_length=4000)


class ChatUpdateRequest(BaseModel):
    title: Optional[str] = Field(default=None, max_length=255)
    archived: Optional[bool] = None


class ChatResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    project_id: Optional[str] = None
    project_name: Optional[str] = None
    archived: bool = False
    last_message_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class ChatDetailResponse(ChatResponse):
    messages: List[MessageResponse] = []


class ChatListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ChatResponse]
    pagination: PaginationMeta


# ========== Favorite ==========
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


# ========== Notification ==========
class NotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    type: Literal["task_assigned", "task_completed", "agent_published", "project_update", "system"]
    title: str
    message: Optional[str] = None
    read: bool = False
    link: Optional[str] = None
    created_at: datetime


class NotificationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[NotificationResponse]
    pagination: PaginationMeta
    unread_count: int


# ========== Dashboard ==========
class ActivityItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    type: Literal["task", "project", "agent", "chat"]
    description: str
    timestamp: datetime


class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    pending_tasks: int
    active_projects: int
    published_agents: int
    total_chats: int
    recent_activity: List[ActivityItem] = []


# ========== Connector ==========
class ConnectorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    type: Literal["Database", "API", "File", "Cloud Storage"]
    description: Optional[str] = None
    icon_url: Optional[str] = None


class ConnectorListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ConnectorResponse]
    pagination: PaginationMeta


# ========== Model ==========
class ModelResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    provider: Literal["OpenAI", "Anthropic", "Google", "Azure", "Custom"]
    description: Optional[str] = None
    max_context_length: int
    supports_vision: bool = False
    supports_function_calling: bool = False


class ModelListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ModelResponse]


# ========== File ==========
class FileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    filename: str
    size: int
    mime_type: Optional[str] = None
    purpose: Literal["knowledge", "attachment", "avatar"]
    url: str
    created_at: datetime


# ========== User ==========
class UserProfileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    role: str
    avatar_url: Optional[str] = None