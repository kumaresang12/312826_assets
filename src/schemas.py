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


# Error
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Task
class TaskBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    client_id: str
    client_name: str
    project_id: str
    project_name: str
    step_id: str
    step_name: str
    task_type: Literal["Review", "Approval", "Input Required"]
    status: Literal["pending", "completed"]
    completed_at: Optional[datetime] = None


class TaskResponse(TaskBase):
    id: str
    assigned_at: datetime
    created_at: datetime
    updated_at: datetime


class TaskStatusUpdate(BaseModel):
    status: Literal["pending", "completed"]


class TaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskResponse]
    pagination: PaginationMeta


# Grouped Tasks
class ProjectTaskGroup(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    project_id: str
    project_name: str
    step_count: int = Field(ge=0)
    task_count: int = Field(ge=0)
    tasks: List[TaskResponse]


class ClientTaskGroup(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    client_id: str
    client_name: str
    project_count: int = Field(ge=0)
    task_count: int = Field(ge=0)
    projects: List[ProjectTaskGroup]


class GroupedTasksResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[ClientTaskGroup]
    total_tasks: int = Field(ge=0)
    total_clients: int = Field(ge=0)
    pagination: PaginationMeta


# Task Filters
class FilterClient(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str


class FilterProject(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    client_id: str


class TaskFiltersResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[FilterClient]
    projects: List[FilterProject]
    task_types: List[Literal["Review", "Approval", "Input Required"]]


# Client
class ClientBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=255, min_length=1)
    description: Optional[str] = Field(default=None, max_length=1000)
    industry: Optional[str] = Field(default=None, max_length=100)


class ClientCreate(ClientBase):
    pass


class ClientUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=255, min_length=1)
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


# Project
class ProjectBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=255, min_length=1)
    description: Optional[str] = Field(default=None, max_length=2000)
    client_id: str
    status: Literal["active", "completed", "on_hold", "archived"] = "active"


class ProjectCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=255, min_length=1)
    description: Optional[str] = Field(default=None, max_length=2000)
    client_id: str
    status: Optional[Literal["active", "completed", "on_hold", "archived"]] = "active"


class ProjectUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=255, min_length=1)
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
    task_count: int = Field(ge=0)
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProjectResponse]
    pagination: PaginationMeta


# Dashboard
class TasksByType(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    Review: int = Field(ge=0, default=0)
    Approval: int = Field(ge=0, default=0)
    Input_Required: int = Field(ge=0, default=0, alias="Input Required")


class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)
    pending_tasks: int = Field(ge=0)
    completed_tasks_today: int = Field(ge=0)
    active_projects: int = Field(ge=0)
    total_clients: int = Field(ge=0)
    tasks_by_type: dict[str, int]


# Recent Activity
class RecentActivity(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    activity_type: Literal["task_completed", "task_assigned", "project_created", "chat_started"]
    description: str = Field(max_length=500)
    related_entity_type: Literal["task", "project", "chat"]
    related_entity_id: str
    created_at: datetime


class RecentActivityResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[RecentActivity]


# Marketplace
class MarketplaceItemBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=255)
    description: str = Field(max_length=2000)
    category: Literal["ai_starter", "template", "tool", "integration"]
    icon_url: Optional[str] = Field(default=None, max_length=500)
    popularity_score: int = Field(ge=0, default=0)
    is_featured: bool = False
    tags: List[str] = []


class MarketplaceItemResponse(MarketplaceItemBase):
    id: str
    created_at: datetime


class MarketplaceItemListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MarketplaceItemResponse]
    pagination: PaginationMeta


# Favorite
class FavoriteBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    item_type: Literal["project", "marketplace_item", "chat"]
    item_id: str


class FavoriteCreate(FavoriteBase):
    pass


class FavoriteResponse(FavoriteBase):
    id: str
    item_name: str = Field(max_length=255)
    created_at: datetime


class FavoriteListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[FavoriteResponse]
    pagination: PaginationMeta


# Chat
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
    title: str
    project_id: Optional[str] = None
    project_name: Optional[str] = None
    is_archived: bool
    message_count: int = Field(ge=0)
    last_message_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class ChatListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ChatResponse]
    pagination: PaginationMeta


# Chat Message
class ChatMessageBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    chat_id: str
    role: Literal["user", "assistant"]
    content: str = Field(max_length=10000)


class ChatMessageCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    content: str = Field(min_length=1, max_length=10000)


class ChatMessageResponse(ChatMessageBase):
    id: str
    created_at: datetime


class ChatMessagePairResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    user_message: ChatMessageResponse
    assistant_message: ChatMessageResponse


class ChatWithMessages(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    project_id: Optional[str] = None
    project_name: Optional[str] = None
    is_archived: bool
    messages: List[ChatMessageResponse]
    created_at: datetime
    updated_at: datetime


# Archive request
class ArchiveRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    is_archived: bool


# User
class UserProfile(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str = Field(max_length=255)
    email: str = Field(max_length=255)
    role: str = Field(max_length=100)
    avatar_url: Optional[str] = Field(default=None, max_length=500)