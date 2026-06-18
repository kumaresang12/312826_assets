"""Pydantic schemas for request/response validation."""
from datetime import datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, ConfigDict, Field


# ============== Pagination ==============
class PaginationMeta(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    page: int
    page_size: int
    total_items: int
    total_pages: int


# ============== Error ==============
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# ============== Client ==============
class ClientBase(BaseModel):
    name: str = Field(..., max_length=255)


class ClientResponse(ClientBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime


class ClientListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ClientResponse]
    pagination: PaginationMeta


# ============== Project ==============
class ProjectBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)


class ProjectCreate(ProjectBase):
    client_id: str


class ProjectUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    status: Optional[Literal["Active", "Completed", "Archived"]] = None


class ProjectResponse(ProjectBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    client_id: str
    client_name: str
    status: Literal["Active", "Completed", "Archived"]
    task_count: Optional[int] = 0
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProjectResponse]
    pagination: PaginationMeta


# ============== Task ==============
class TaskBase(BaseModel):
    client_id: Optional[str] = None
    client_name: str = Field(..., max_length=255)
    project_id: Optional[str] = None
    project_name: str = Field(..., max_length=255)
    step_id: Optional[str] = None
    step_name: str = Field(..., max_length=255)
    task_type: Literal["Review", "Approve", "Input Required"]
    status: Literal["Mark as completed", "Completed"]


class TaskStatusUpdateRequest(BaseModel):
    status: Literal["Mark as completed", "Completed"]


class TaskResponse(TaskBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    assigned_at: datetime
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class TaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskResponse]
    pagination: PaginationMeta


# ============== File ==============
class FileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    filename: str = Field(..., max_length=255)
    mime_type: Optional[str] = Field(default=None, max_length=100)
    size_bytes: int = Field(..., ge=0)
    purpose: Optional[Literal["chat", "knowledge", "attachment"]] = None
    url: Optional[str] = None
    created_at: datetime


# ============== Message ==============
class MessageBase(BaseModel):
    role: Literal["user", "assistant"]
    content: str


class MessageCreate(BaseModel):
    content: str = Field(..., min_length=1, max_length=10000)
    attachment_ids: Optional[List[str]] = None


class MessageResponse(MessageBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    attachments: Optional[List[FileResponse]] = None
    created_at: datetime


# ============== Chat ==============
class ChatBase(BaseModel):
    title: str = Field(..., max_length=255)


class ChatCreate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=255)
    project_id: Optional[str] = None
    initial_message: Optional[str] = Field(default=None, max_length=10000)


class ChatResponse(ChatBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    project_id: Optional[str] = None
    project_name: Optional[str] = None
    is_archived: bool
    message_count: Optional[int] = 0
    last_message_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class ChatDetailResponse(ChatBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    project_id: Optional[str] = None
    project_name: Optional[str] = None
    is_archived: bool
    messages: List[MessageResponse]
    created_at: datetime
    updated_at: datetime


class ChatListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ChatResponse]
    pagination: PaginationMeta


# ============== Connector ==============
class ConnectorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str = Field(..., max_length=255)
    description: Optional[str] = Field(default=None, max_length=1000)
    category: Literal["Database", "API", "File", "Cloud"]
    icon_url: Optional[str] = None
    is_configured: Optional[bool] = False


class ConnectorListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ConnectorResponse]


# ============== Model ==============
class ModelResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str = Field(..., max_length=255)
    provider: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=1000)
    max_tokens: int = Field(..., ge=1)
    supports_vision: Optional[bool] = False
    supports_function_calling: Optional[bool] = False


class ModelListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ModelResponse]


# ============== Agent ==============
class AgentBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    icon_url: Optional[str] = None
    category: Optional[Literal["Strategy", "Technology", "Operations", "Finance", "Marketing", "HR"]] = None


class AgentCreate(AgentBase):
    pass


class AgentUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    icon_url: Optional[str] = None
    category: Optional[Literal["Strategy", "Technology", "Operations", "Finance", "Marketing", "HR"]] = None


class AgentInstructionsRequest(BaseModel):
    instructions: Optional[str] = Field(default=None, max_length=50000)
    system_prompt: Optional[str] = Field(default=None, max_length=50000)


class AgentIntelligenceRequest(BaseModel):
    model_id: Optional[str] = None
    temperature: Optional[float] = Field(default=None, ge=0, le=2)
    max_tokens: Optional[int] = Field(default=None, ge=1, le=100000)
    tools: Optional[List[str]] = None
    connector_ids: Optional[List[str]] = None


class AgentKnowledgeRequest(BaseModel):
    knowledge_file_ids: Optional[List[str]] = None


class AgentPreviewRequest(BaseModel):
    prompt: str = Field(..., min_length=1, max_length=10000)


class AgentPreviewResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    response: str
    tokens_used: Optional[int] = 0
    latency_ms: Optional[int] = 0


class AgentPublishRequest(BaseModel):
    visibility: Literal["Private", "Team", "Organization", "Public"]


class AgentResponse(AgentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal["Draft", "Published", "Archived"]
    usage_count: Optional[int] = 0
    created_by_id: Optional[str] = None
    created_by_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class AgentDetailResponse(AgentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal["Draft", "Published", "Archived"]
    instructions: Optional[str] = None
    system_prompt: Optional[str] = None
    model_id: Optional[str] = None
    model_name: Optional[str] = None
    temperature: Optional[float] = None
    max_tokens: Optional[int] = None
    tools: Optional[List[str]] = None
    connectors: Optional[List[ConnectorResponse]] = None
    knowledge_files: Optional[List[FileResponse]] = None
    visibility: Optional[Literal["Private", "Team", "Organization", "Public"]] = "Private"
    usage_count: Optional[int] = 0
    created_by_id: Optional[str] = None
    created_by_name: Optional[str] = None
    published_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class AgentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AgentResponse]
    pagination: PaginationMeta


# ============== Favorite ==============
class FavoriteBase(BaseModel):
    item_type: Literal["agent", "project", "chat"]
    item_id: str


class FavoriteCreate(FavoriteBase):
    pass


class FavoriteResponse(FavoriteBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    item_name: Optional[str] = None
    created_at: datetime


class FavoriteListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[FavoriteResponse]
    pagination: PaginationMeta


# ============== Notification ==============
class NotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str = Field(..., max_length=255)
    message: str = Field(..., max_length=1000)
    notification_type: Optional[Literal["task_assigned", "task_completed", "project_update", "agent_published", "system"]] = None
    is_read: bool
    action_url: Optional[str] = None
    created_at: datetime


class NotificationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[NotificationResponse]
    pagination: PaginationMeta
    unread_count: int


# ============== Dashboard ==============
class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    pending_tasks: int
    active_projects: int
    published_agents: int
    recent_chats: int
    tasks_completed_today: Optional[int] = 0
    tasks_completed_week: Optional[int] = 0


# ============== User ==============
class UserProfileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str = Field(..., max_length=255)
    email: str = Field(..., max_length=255)
    title: Optional[str] = Field(default=None, max_length=255)
    avatar_url: Optional[str] = None
    created_at: datetime