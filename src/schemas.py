from datetime import datetime, date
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


# User schemas
class UserSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    avatar_url: Optional[str] = None
    role: Optional[str] = None


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    avatar_url: Optional[str] = None
    role: str
    created_at: datetime


class UserListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[UserSummary]
    pagination: PaginationMeta


# Client schemas
class ClientCreateRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=1000)


class ClientResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    project_count: int
    created_at: datetime
    updated_at: datetime


class ClientListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ClientResponse]
    pagination: PaginationMeta


# Project schemas
class ProjectCreateRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    client_id: str


class ProjectUpdateRequest(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    client_id: str
    client_name: str
    owner_id: str
    task_count: int
    member_count: int
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProjectResponse]
    pagination: PaginationMeta


# Task schemas
class TaskCreateRequest(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    project_id: str
    step_name: str = Field(..., max_length=255)
    task_type: Literal["Review", "Approval", "Input Required"]
    priority: Literal["low", "medium", "high"] = "medium"
    due_date: Optional[date] = None
    assignee_ids: Optional[List[str]] = None


class TaskUpdateRequest(BaseModel):
    title: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    step_name: Optional[str] = Field(None, max_length=255)
    task_type: Optional[Literal["Review", "Approval", "Input Required"]] = None
    priority: Optional[Literal["low", "medium", "high"]] = None
    due_date: Optional[date] = None
    status: Optional[Literal["pending", "completed"]] = None


class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    description: Optional[str] = None
    project_id: str
    project_name: str
    client_id: str
    client_name: str
    step_name: str
    task_type: Literal["Review", "Approval", "Input Required"]
    priority: Literal["low", "medium", "high"]
    status: Literal["pending", "completed"]
    due_date: Optional[date] = None
    created_by: str
    completed_at: Optional[datetime] = None
    assignees: List[UserSummary]
    created_at: datetime
    updated_at: datetime


class GroupedProjectTasks(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    project_id: str
    project_name: str
    step_count: int
    task_count: int
    tasks: List[TaskResponse]


class GroupedClientTasks(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    client_id: str
    client_name: str
    project_count: int
    task_count: int
    projects: List[GroupedProjectTasks]


class GroupedTasksResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[GroupedClientTasks]


class TaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskResponse]
    pagination: PaginationMeta
    grouped: Optional[GroupedTasksResponse] = None


class BulkAssignRequest(BaseModel):
    task_ids: List[str] = Field(..., min_length=1)
    user_ids: List[str] = Field(..., min_length=1)


class BulkAssignResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    assigned_count: int
    tasks: List[TaskResponse]


# Marketplace schemas
class MarketplaceItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: str
    category: Literal["ai_starter", "template", "tool", "integration"]
    icon_url: Optional[str] = None
    is_featured: bool
    usage_count: int
    created_at: datetime


class MarketplaceListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MarketplaceItemResponse]
    pagination: PaginationMeta


# Favorite schemas
class FavoriteCreateRequest(BaseModel):
    item_type: Literal["project", "chat", "marketplace_item"]
    item_id: str


class FavoriteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    item_type: Literal["project", "chat", "marketplace_item"]
    item_id: str
    item_name: str
    created_at: datetime


class FavoriteListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[FavoriteResponse]
    pagination: PaginationMeta


# Chat schemas
class ChatCreateRequest(BaseModel):
    title: Optional[str] = Field(None, max_length=255)
    project_id: Optional[str] = None
    initial_message: Optional[str] = Field(None, max_length=4000)


class ChatResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    project_id: Optional[str] = None
    project_name: Optional[str] = None
    archived: bool
    message_count: int
    last_message_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class ChatMessageItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    role: Literal["user", "assistant"]
    content: str
    created_at: datetime


class ChatDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    project_id: Optional[str] = None
    project_name: Optional[str] = None
    archived: bool
    messages: List[ChatMessageItem]
    created_at: datetime


class ChatListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ChatResponse]
    pagination: PaginationMeta


class ChatMessageRequest(BaseModel):
    content: str = Field(..., min_length=1, max_length=4000)
    agent_type: Literal["auto", "reinvent", "analyze", "create"] = "auto"


class ChatMessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    user_message: ChatMessageItem
    assistant_message: ChatMessageItem


class ArchiveChatRequest(BaseModel):
    archived: bool


# Notification schemas
class NotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    type: Literal["task_assigned", "task_completed", "mention", "project_update", "system"]
    title: str
    message: str
    is_read: bool
    link_url: Optional[str] = None
    created_at: datetime


class NotificationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[NotificationResponse]
    unread_count: int
    pagination: PaginationMeta


# Dashboard schemas
class TasksByType(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    Review: int = 0
    Approval: int = 0
    Input_Required: int = Field(0, alias="Input Required")


class RecentActivity(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    type: str
    description: str
    timestamp: datetime


class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    pending_tasks: int
    completed_tasks_today: int
    total_projects: int
    tasks_by_type: dict[str, int]
    recent_activity: List[RecentActivity]