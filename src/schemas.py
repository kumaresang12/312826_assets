"""Pydantic schemas for request/response validation."""
from datetime import datetime, date
from typing import Optional, List, Any, Literal
from pydantic import BaseModel, ConfigDict, Field


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Pagination
class PaginationMeta(BaseModel):
    page: int
    page_size: int
    total_items: int
    total_pages: int


# User
class User(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    role: str
    avatar_url: Optional[str] = None
    created_at: datetime


# Client
class ClientBase(BaseModel):
    name: str = Field(max_length=255)
    description: Optional[str] = Field(default=None, max_length=1000)
    industry: Optional[str] = Field(default=None, max_length=100)


class ClientCreate(ClientBase):
    pass


class ClientUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=255)
    description: Optional[str] = Field(default=None, max_length=1000)
    industry: Optional[str] = Field(default=None, max_length=100)


class Client(ClientBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    project_count: int = 0
    created_at: datetime
    updated_at: datetime


class ClientListResponse(BaseModel):
    items: List[Client]
    pagination: PaginationMeta


# Project
class ProjectBase(BaseModel):
    name: str = Field(max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    client_id: str
    status: Literal["active", "completed", "on_hold", "archived"] = "active"
    start_date: Optional[date] = None
    end_date: Optional[date] = None


class ProjectCreate(BaseModel):
    name: str = Field(max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    client_id: str
    status: Optional[Literal["active", "completed", "on_hold", "archived"]] = "active"
    start_date: Optional[date] = None
    end_date: Optional[date] = None


class ProjectUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    status: Optional[Literal["active", "completed", "on_hold", "archived"]] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None


class Project(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    client_id: str
    client_name: Optional[str] = None
    status: Literal["active", "completed", "on_hold", "archived"]
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    items: List[Project]
    pagination: PaginationMeta


# Worklist Task
class WorklistTask(BaseModel):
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
    assigned_to_user_id: str
    assigned_at: datetime
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class WorklistTaskListResponse(BaseModel):
    items: List[WorklistTask]
    pagination: PaginationMeta


class TaskStatusUpdateRequest(BaseModel):
    status: Literal["pending", "completed"]


# Grouped Worklist
class WorklistGroupedProject(BaseModel):
    project_id: str
    project_name: str
    step_count: int
    task_count: int
    tasks: List[WorklistTask]


class WorklistGroupedClient(BaseModel):
    client_id: str
    client_name: str
    project_count: int
    task_count: int
    projects: List[WorklistGroupedProject]


class WorklistGroupedResponse(BaseModel):
    clients: List[WorklistGroupedClient]
    total_tasks: int
    total_clients: int


# Filter Options
class FilterClient(BaseModel):
    id: str
    name: str


class FilterProject(BaseModel):
    id: str
    name: str
    client_id: str


class WorklistFilterOptions(BaseModel):
    clients: List[FilterClient]
    projects: List[FilterProject]
    task_types: List[Literal["review", "approval", "input_required"]]


# Dashboard
class TasksByType(BaseModel):
    review: int = 0
    approval: int = 0
    input_required: int = 0


class DashboardStats(BaseModel):
    pending_tasks: int
    completed_tasks_today: int
    active_projects: int
    total_clients: int
    tasks_by_type: TasksByType


# Activity
class ActivityItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    activity_type: Literal["task_completed", "task_assigned", "project_created", "chat_started"]
    description: str
    entity_type: Optional[str] = None
    entity_id: Optional[str] = None
    created_at: datetime


class RecentActivityResponse(BaseModel):
    items: List[ActivityItem]


# Marketplace
class MarketplaceItemBase(BaseModel):
    name: str = Field(max_length=255)
    description: str = Field(max_length=2000)
    category: Literal["template", "accelerator", "tool", "framework"]
    icon_url: Optional[str] = None
    tags: List[str] = []
    author: str
    downloads: int = 0
    rating: Optional[float] = None


class MarketplaceItem(MarketplaceItemBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime


class MarketplaceItemListResponse(BaseModel):
    items: List[MarketplaceItem]
    pagination: PaginationMeta


# Favorite
class FavoriteBase(BaseModel):
    entity_type: Literal["project", "marketplace_item", "client"]
    entity_id: str


class FavoriteCreate(FavoriteBase):
    pass


class Favorite(FavoriteBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    entity_name: Optional[str] = None
    created_at: datetime


class FavoriteListResponse(BaseModel):
    items: List[Favorite]
    pagination: PaginationMeta


# Chat
class ChatBase(BaseModel):
    title: Optional[str] = Field(default=None, max_length=255)
    project_id: Optional[str] = None


class ChatCreate(ChatBase):
    pass


class Chat(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: Optional[str] = None
    project_id: Optional[str] = None
    is_archived: bool = False
    message_count: int = 0
    last_message_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class ChatMessage(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    chat_id: str
    role: Literal["user", "assistant"]
    content: str
    created_at: datetime


class ChatDetail(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: Optional[str] = None
    project_id: Optional[str] = None
    is_archived: bool
    messages: List[ChatMessage]
    created_at: datetime
    updated_at: datetime


class ChatListResponse(BaseModel):
    items: List[Chat]
    pagination: PaginationMeta


# Notification
class Notification(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    title: str
    message: str
    notification_type: Literal["task_assigned", "task_completed", "project_update", "system"]
    is_read: bool = False
    entity_type: Optional[str] = None
    entity_id: Optional[str] = None
    created_at: datetime


class NotificationListResponse(BaseModel):
    items: List[Notification]
    unread_count: int
    pagination: PaginationMeta


class MarkAllReadResponse(BaseModel):
    marked_count: int