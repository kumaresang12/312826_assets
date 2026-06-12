from datetime import datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


# Pagination
class PaginationMeta(BaseModel):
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


# Task schemas
class TaskBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    client_id: str
    client_name: str = Field(max_length=255)
    project_id: str
    project_name: str = Field(max_length=255)
    step_id: str
    step_name: str = Field(max_length=255)
    task_type: Literal["Review", "Approval", "Input Required"]
    status: Literal["pending", "completed"] = "pending"


class TaskResponse(TaskBase):
    id: str
    assigned_at: datetime
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class TaskStatusUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Literal["pending", "completed"]


class TaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskResponse]
    pagination: PaginationMeta


# Grouped Task schemas
class GroupedTask(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    step_name: str = Field(max_length=255)
    task_type: Literal["Review", "Approval", "Input Required"]
    status: Literal["pending", "completed"]


class ProjectGroup(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    project_id: str
    project_name: str = Field(max_length=255)
    step_count: int = Field(ge=0)
    task_count: int = Field(ge=0)
    tasks: List[GroupedTask]


class ClientGroup(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    client_id: str
    client_name: str = Field(max_length=255)
    project_count: int = Field(ge=0)
    task_count: int = Field(ge=0)
    projects: List[ProjectGroup]


class GroupedTaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[ClientGroup]
    total_tasks: int = Field(ge=0)
    total_clients: int = Field(ge=0)
    pagination: PaginationMeta


# Task Filter Options
class FilterOption(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str = Field(max_length=255)


class TaskFilterOptions(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[FilterOption]
    projects: List[FilterOption]
    task_types: List[Literal["Review", "Approval", "Input Required"]]


# Client schemas
class ClientBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=1000)
    industry: Optional[str] = Field(default=None, max_length=100)


class ClientCreate(ClientBase):
    pass


class ClientUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=1000)
    industry: Optional[str] = Field(default=None, max_length=100)


class ClientResponse(ClientBase):
    id: str
    project_count: int = Field(ge=0)
    created_at: datetime
    updated_at: datetime


class ClientListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ClientResponse]
    pagination: PaginationMeta


# Project schemas
class ProjectBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    client_id: str
    status: Literal["active", "completed", "on_hold", "archived"] = "active"


class ProjectCreate(ProjectBase):
    pass


class ProjectUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    status: Optional[Literal["active", "completed", "on_hold", "archived"]] = None


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str = Field(max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    client_id: str
    client_name: str = Field(max_length=255)
    status: Literal["active", "completed", "on_hold", "archived"]
    is_favorite: bool = False
    task_count: int = Field(ge=0)
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProjectResponse]
    pagination: PaginationMeta


# Dashboard schemas
class TasksByType(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    review: int = Field(ge=0)
    approval: int = Field(ge=0)
    input_required: int = Field(ge=0)


class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_pending_tasks: int = Field(ge=0)
    tasks_by_type: TasksByType
    total_projects: int = Field(ge=0)
    active_projects: int = Field(ge=0)
    total_clients: int = Field(ge=0)
    tasks_completed_today: int = Field(ge=0)
    tasks_completed_this_week: int = Field(ge=0)


class RecentActivity(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    type: Literal["task_completed", "task_assigned", "project_created", "project_updated"]
    title: str = Field(max_length=255)
    description: str = Field(max_length=500)
    timestamp: datetime


class RecentActivityResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[RecentActivity]


# Marketplace schemas
class MarketplaceItemBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=255)
    description: str = Field(max_length=2000)
    category: Literal["ai_starter", "template", "tool", "accelerator"]
    icon_url: Optional[str] = Field(default=None, max_length=500)
    popularity_score: int = Field(ge=0, default=0)
    tags: List[str] = Field(default_factory=list)


class MarketplaceItemResponse(MarketplaceItemBase):
    id: str
    is_favorite: bool = False
    created_at: datetime
    updated_at: datetime


class MarketplaceItemListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MarketplaceItemResponse]
    pagination: PaginationMeta


class FavoriteToggleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    is_favorite: bool


# Favorite schemas
class FavoriteBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    type: Literal["marketplace_item", "project"]
    item_id: str
    item_name: str = Field(max_length=255)
    item_description: Optional[str] = Field(default=None, max_length=500)


class FavoriteResponse(FavoriteBase):
    id: str
    created_at: datetime


class FavoriteListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[FavoriteResponse]
    pagination: PaginationMeta


# Chat schemas
class ChatBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(default="New Chat", max_length=255)
    project_id: Optional[str] = None
    is_archived: bool = False


class ChatCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default="New Chat", max_length=255)
    project_id: Optional[str] = None


class ChatUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, max_length=255)
    is_archived: Optional[bool] = None


class ChatResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str = Field(max_length=255)
    project_id: Optional[str] = None
    project_name: Optional[str] = Field(default=None, max_length=255)
    is_archived: bool = False
    message_count: int = Field(ge=0)
    last_message_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class ChatListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ChatResponse]
    pagination: PaginationMeta


# Chat Message schemas
class ChatMessageBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    chat_id: str
    role: Literal["user", "assistant"]
    content: str


class ChatMessageCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    content: str = Field(min_length=1, max_length=10000)


class ChatMessageResponse(ChatMessageBase):
    id: str
    created_at: datetime


class ChatWithMessages(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    chat: ChatResponse
    messages: List[ChatMessageResponse]


class ChatMessagePairResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    user_message: ChatMessageResponse
    assistant_message: ChatMessageResponse


# User Profile schema
class UserProfile(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str = Field(max_length=255)
    role: str = Field(max_length=100)
    avatar_url: Optional[str] = Field(default=None, max_length=500)
    email: str = Field(max_length=255)