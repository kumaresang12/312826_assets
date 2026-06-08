from datetime import datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


# Pagination
class Pagination(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    page: int = Field(ge=1)
    page_size: int = Field(ge=1)
    total_items: int = Field(ge=0)
    total_pages: int = Field(ge=0)


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Client schemas
class ClientBase(BaseModel):
    name: str = Field(max_length=255)


class ClientResponse(ClientBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime


class ClientListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ClientResponse]
    pagination: Pagination


# Project schemas
class ProjectBase(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    client_id: str


class ProjectCreate(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    client_id: str


class ProjectUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    client_id: str
    client_name: str
    is_archived: bool = False
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProjectResponse]
    pagination: Pagination


class ProjectArchiveRequest(BaseModel):
    is_archived: bool


# Task schemas
class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    client_id: str
    client_name: str
    project_id: str
    project_name: str
    step_id: str
    step_name: str
    task_type: Literal["review", "approval", "input_required"]
    is_completed: bool = False
    assigned_at: datetime
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class TaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskResponse]
    pagination: Pagination


class TaskCompleteRequest(BaseModel):
    is_completed: bool


class TaskGroupedByProject(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    project_id: str
    project_name: str
    step_count: int = Field(ge=0)
    task_count: int = Field(ge=0)
    tasks: List[TaskResponse]


class TaskGroupedByClient(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    client_id: str
    client_name: str
    project_count: int = Field(ge=0)
    task_count: int = Field(ge=0)
    projects: List[TaskGroupedByProject]


class TaskGroupedResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskGroupedByClient]
    total_tasks: int = Field(ge=0)
    total_clients: int = Field(ge=0)


# Marketplace schemas
class MarketplaceItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: str
    category: Literal["ai_starter", "template", "tool", "integration"]
    icon_url: Optional[str] = None
    popularity_score: int = 0
    is_favorited: bool = False
    created_at: datetime
    updated_at: datetime


class MarketplaceListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MarketplaceItemResponse]
    pagination: Pagination


# Favorite schemas
class FavoriteCreate(BaseModel):
    item_type: Literal["marketplace_item", "project"]
    item_id: str


class FavoriteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    item_type: Literal["marketplace_item", "project"]
    item_id: str
    item_name: str
    item_description: Optional[str] = None
    created_at: datetime


class FavoriteListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[FavoriteResponse]
    pagination: Pagination


# Chat schemas
class ChatCreate(BaseModel):
    title: str = Field(default="New Chat", max_length=255)
    project_id: Optional[str] = None


class ChatResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    project_id: Optional[str] = None
    project_name: Optional[str] = None
    is_archived: bool = False
    last_message_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class ChatListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ChatResponse]
    pagination: Pagination


class ChatArchiveRequest(BaseModel):
    is_archived: bool


class ChatMessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    chat_id: str
    role: Literal["user", "assistant"]
    content: str
    created_at: datetime


class ChatDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    project_id: Optional[str] = None
    project_name: Optional[str] = None
    is_archived: bool
    messages: List[ChatMessageResponse]
    created_at: datetime
    updated_at: datetime


class ChatMessageCreate(BaseModel):
    content: str = Field(min_length=1, max_length=10000)
    agent_mode: Literal["auto", "reinvent", "analyze", "create"] = "auto"


class ChatMessagePairResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    user_message: ChatMessageResponse
    assistant_message: ChatMessageResponse


# Dashboard schemas
class TasksByType(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    review: int = 0
    approval: int = 0
    input_required: int = 0


class RecentActivity(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    type: Literal["task_completed", "task_assigned", "project_created"]
    description: str
    timestamp: datetime


class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    pending_tasks_count: int = Field(ge=0)
    completed_tasks_today: int = Field(ge=0)
    active_projects_count: int = Field(ge=0)
    tasks_by_type: TasksByType
    recent_activity: List[RecentActivity]


# Filter Options schemas
class FilterOptionClient(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str


class FilterOptionProject(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    client_id: str


class FilterOptions(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[FilterOptionClient]
    projects: List[FilterOptionProject]
    task_types: List[Literal["review", "approval", "input_required"]]