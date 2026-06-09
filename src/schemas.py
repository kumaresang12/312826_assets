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


# Task Schemas
class TaskStatusUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Literal["pending", "completed"]


class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    client_id: str
    client_name: str
    project_id: str
    project_name: str
    step_name: str
    task_type: Literal["Review", "Approval", "Input Required"]
    status: Literal["pending", "completed"]
    assigned_at: datetime
    created_at: datetime
    updated_at: datetime


class TaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskResponse]
    pagination: PaginationMeta


# Grouped Task Schemas
class GroupedTaskItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    task_id: str
    step_name: str
    task_type: Literal["Review", "Approval", "Input Required"]
    status: Literal["pending", "completed"]


class GroupedProject(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    project_id: str
    project_name: str
    step_count: int
    task_count: int
    tasks: List[GroupedTaskItem]


class GroupedClient(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    client_id: str
    client_name: str
    project_count: int
    task_count: int
    projects: List[GroupedProject]


class GroupedTaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[GroupedClient]
    total_tasks: int
    total_clients: int
    pagination: PaginationMeta


# Filter Options
class FilterOption(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str


class FilterOptionsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[FilterOption]
    projects: List[FilterOption]
    task_types: List[Literal["Review", "Approval", "Input Required"]]


# Client Schemas
class ClientCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=255)


class ClientUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, min_length=1, max_length=255)


class ClientResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    project_count: Optional[int] = None
    task_count: Optional[int] = None
    created_at: datetime
    updated_at: datetime


class ClientListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ClientResponse]
    pagination: PaginationMeta


# Project Schemas
class ProjectCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=255)
    client_id: str
    description: Optional[str] = Field(default=None, max_length=2000)


class ProjectUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    client_id: str
    client_name: str
    description: Optional[str] = None
    is_favorite: bool
    task_count: Optional[int] = None
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProjectResponse]
    pagination: PaginationMeta


# Favorite Toggle
class FavoriteToggle(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    is_favorite: bool


# Dashboard Schemas
class TaskByType(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    task_type: Literal["Review", "Approval", "Input Required"]
    count: int


class TaskByClient(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    client_name: str
    count: int


class DashboardSummaryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_tasks: int
    pending_tasks: int
    completed_tasks: int
    tasks_by_type: List[TaskByType]
    tasks_by_client: List[TaskByClient]


# Activity Schemas
class ActivityItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    activity_type: Literal["task_completed", "task_assigned", "project_created", "chat_created"]
    description: str
    entity_type: Optional[Literal["task", "project", "chat"]] = None
    entity_id: Optional[str] = None
    timestamp: datetime


class RecentActivityResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ActivityItem]


# Marketplace Schemas
class MarketplaceItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    category: Literal["AI Agent", "Template", "Solution", "Tool"]
    is_favorite: bool
    created_at: datetime
    updated_at: datetime


class MarketplaceItemListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MarketplaceItemResponse]
    pagination: PaginationMeta


# Favorite Item
class FavoriteItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    item_type: Literal["project", "marketplace_item"]
    item_id: str
    item_name: str
    created_at: datetime


class FavoriteListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[FavoriteItem]
    pagination: PaginationMeta


# Chat Schemas
class ChatCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, max_length=255)


class ChatUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, max_length=255)


class ChatResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    is_archived: bool
    created_at: datetime
    updated_at: datetime


class ChatListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ChatResponse]
    pagination: PaginationMeta


# Archive Toggle
class ArchiveToggle(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    is_archived: bool


# Notification Schemas
class NotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    message: Optional[str] = None
    is_read: bool
    created_at: datetime


class NotificationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[NotificationResponse]
    pagination: PaginationMeta


# Unread Count Response
class UnreadCountResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    count: int


class MarkedCountResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    marked_count: int