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
class ClientBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=1000)
    industry: Optional[str] = Field(default=None, max_length=100)
    is_active: bool = True


class ClientCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=1000)
    industry: Optional[str] = Field(default=None, max_length=100)


class ClientUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=1000)
    industry: Optional[str] = Field(default=None, max_length=100)
    is_active: Optional[bool] = None


class ClientResponse(ClientBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime


class ClientsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[ClientResponse]
    pagination: PaginationMeta


# Project schemas
class ProjectBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    client_id: str
    status: Literal["active", "completed", "on_hold", "archived"] = "active"


class ProjectCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    client_id: str
    status: Literal["active", "completed", "on_hold", "archived"] = "active"


class ProjectUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    status: Optional[Literal["active", "completed", "on_hold", "archived"]] = None


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    client_id: str
    client_name: str
    status: Literal["active", "completed", "on_hold", "archived"]
    is_favorite: bool
    created_at: datetime
    updated_at: datetime


class ProjectDetailResponse(ProjectResponse):
    model_config = ConfigDict(from_attributes=True)
    task_count: int
    pending_task_count: int


class ProjectsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    projects: List[ProjectResponse]
    pagination: PaginationMeta


# Worklist Task schemas
class WorklistTaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    client_id: str
    client_name: str
    project_id: str
    project_name: str
    step_id: str
    step_name: str
    task_type: Literal["review", "approval", "input_required"]
    status: Literal["pending", "completed"]
    assigned_at: datetime
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class WorklistTasksResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    tasks: List[WorklistTaskResponse]
    pagination: PaginationMeta


class UpdateTaskStatusRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Literal["pending", "completed"]


# Grouped worklist schemas
class WorklistGroupedProject(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    project_id: str
    project_name: str
    step_count: int
    task_count: int
    tasks: List[WorklistTaskResponse]


class WorklistGroupedClient(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    client_id: str
    client_name: str
    project_count: int
    task_count: int
    projects: List[WorklistGroupedProject]


class WorklistGroupedResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[WorklistGroupedClient]
    total_tasks: int
    total_clients: int


# Filter options schemas
class FilterClient(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str


class FilterProject(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    client_id: str


class WorklistFilterOptions(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[FilterClient]
    projects: List[FilterProject]
    task_types: List[Literal["review", "approval", "input_required"]]


# Favorite schemas
class FavoriteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    project_id: str
    is_favorite: bool


class FavoritesResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    projects: List[ProjectResponse]
    pagination: PaginationMeta


# Dashboard schemas
class TasksByType(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    review: int = 0
    approval: int = 0
    input_required: int = 0


class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_pending_tasks: int
    tasks_by_type: TasksByType
    total_projects: int
    active_projects: int
    total_clients: int


class RecentTasksResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    tasks: List[WorklistTaskResponse]


# Marketplace schemas
class MarketplaceItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: str
    category: Literal["ai_starter", "template", "tool", "integration"]
    icon_url: Optional[str] = None
    popularity_score: int
    created_at: datetime


class MarketplaceItemDetailResponse(MarketplaceItemResponse):
    model_config = ConfigDict(from_attributes=True)
    long_description: Optional[str] = None
    features: List[str]
    updated_at: datetime


class MarketplaceItemsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MarketplaceItemResponse]
    pagination: PaginationMeta


# Chat schemas
class ChatBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(default="New Chat", max_length=255)
    project_id: Optional[str] = None


class ChatCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(default="New Chat", max_length=255)
    project_id: Optional[str] = None


class ChatUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, max_length=255)
    is_archived: Optional[bool] = None


class ChatResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    project_id: Optional[str] = None
    project_name: Optional[str] = None
    is_archived: bool
    last_message_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class ChatMessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    chat_id: str
    role: Literal["user", "assistant"]
    content: str
    created_at: datetime


class ChatDetailResponse(ChatResponse):
    model_config = ConfigDict(from_attributes=True)
    messages: List[ChatMessageResponse]


class ChatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    chats: List[ChatResponse]
    pagination: PaginationMeta


class SendMessageRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    content: str = Field(..., min_length=1, max_length=10000)


class ChatMessagePairResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    user_message: ChatMessageResponse
    assistant_message: ChatMessageResponse


# User schemas
class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    role: Optional[str] = None
    avatar_url: Optional[str] = None
    created_at: datetime