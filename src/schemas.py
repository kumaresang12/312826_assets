from datetime import datetime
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
    page: int
    page_size: int
    total_items: int
    total_pages: int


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
    status: Literal["Pending", "Completed"]


class TaskResponse(TaskBase):
    id: str
    assigned_at: datetime
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class TaskStatusUpdate(BaseModel):
    status: Literal["Pending", "Completed"]


class TaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskResponse]
    pagination: PaginationMeta


# Grouped Tasks
class ProjectTaskGroup(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    project_id: str
    project_name: str = Field(max_length=255)
    step_count: int
    task_count: int
    tasks: List[TaskResponse]


class ClientTaskGroup(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    client_id: str
    client_name: str = Field(max_length=255)
    project_count: int
    task_count: int
    projects: List[ProjectTaskGroup]


class GroupedTasksResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[ClientTaskGroup]
    total_tasks: int
    total_clients: int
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
    project_count: int
    created_at: datetime
    updated_at: datetime


class ClientListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ClientResponse]
    pagination: PaginationMeta


# Project schemas
class ProjectBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=255, min_length=1)
    description: Optional[str] = Field(default=None, max_length=2000)
    client_id: str
    status: Literal["Active", "Completed", "On Hold", "Archived"] = "Active"


class ProjectCreate(ProjectBase):
    pass


class ProjectUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=255, min_length=1)
    description: Optional[str] = Field(default=None, max_length=2000)
    client_id: Optional[str] = None
    status: Optional[Literal["Active", "Completed", "On Hold", "Archived"]] = None


class ProjectResponse(ProjectBase):
    id: str
    client_name: str = Field(max_length=255)
    task_count: int
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProjectResponse]
    pagination: PaginationMeta


# Marketplace schemas
class MarketplaceItemBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=255)
    description: str = Field(max_length=2000)
    category: Literal["AI Starter", "Template", "Tool", "Integration"]
    icon_url: Optional[str] = Field(default=None, max_length=500)
    popularity: int = Field(default=0, ge=0)


class MarketplaceItemResponse(MarketplaceItemBase):
    id: str
    is_favorited: bool
    created_at: datetime
    updated_at: datetime


class MarketplaceListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MarketplaceItemResponse]
    pagination: PaginationMeta


# Favorite schemas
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


# Dashboard schemas
class TasksByType(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    Review: int = 0
    Approval: int = 0
    Input_Required: int = Field(default=0, alias="Input Required")


class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)
    pending_tasks: int
    completed_tasks_today: int
    active_projects: int
    total_clients: int
    tasks_by_type: dict[str, int]


# Activity schemas
class ActivityBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    activity_type: Literal["task_completed", "task_assigned", "project_created", "chat_started"]
    description: str = Field(max_length=500)
    entity_type: str = Field(max_length=50)
    entity_id: str


class ActivityResponse(ActivityBase):
    id: str
    created_at: datetime


class ActivityListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ActivityResponse]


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


class ChatResponse(ChatBase):
    id: str
    project_name: Optional[str] = Field(default=None, max_length=255)
    message_count: int
    created_at: datetime
    updated_at: datetime


class ChatMessageBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    chat_id: str
    role: Literal["user", "assistant"]
    content: str


class ChatMessageResponse(ChatMessageBase):
    id: str
    created_at: datetime


class ChatMessageCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    content: str = Field(min_length=1, max_length=10000)


class ChatMessagePairResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    user_message: ChatMessageResponse
    assistant_message: ChatMessageResponse


class ChatWithMessages(ChatBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    project_name: Optional[str] = Field(default=None, max_length=255)
    messages: List[ChatMessageResponse]
    created_at: datetime
    updated_at: datetime


class ChatListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ChatResponse]
    pagination: PaginationMeta


# User schemas
class UserProfile(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str = Field(max_length=255)
    email: str = Field(max_length=255)
    role: str = Field(max_length=100)
    avatar_url: Optional[str] = Field(default=None, max_length=500)


# Notification schemas
class NotificationBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(max_length=255)
    message: str = Field(max_length=1000)
    notification_type: Literal["task_assigned", "task_completed", "project_update", "system"]
    is_read: bool = False
    entity_type: Optional[str] = Field(default=None, max_length=50)
    entity_id: Optional[str] = None


class NotificationResponse(NotificationBase):
    id: str
    created_at: datetime


class NotificationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[NotificationResponse]
    unread_count: int
    pagination: PaginationMeta


class MarkAllReadResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    updated_count: int