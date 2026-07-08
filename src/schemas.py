"""Pydantic schemas for request/response validation."""
from datetime import datetime, date
from typing import Optional, List, Any, Literal
from pydantic import BaseModel, ConfigDict, Field


# Pagination
class PaginationMeta(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    page: int
    page_size: int
    total_items: int
    total_pages: int


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# User schemas
class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    role: str
    department: Optional[str] = None
    avatar_url: Optional[str] = None


# Client schemas
class ClientResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    industry: Optional[str] = None
    contact_email: Optional[str] = None
    contact_phone: Optional[str] = None
    created_at: datetime


class ClientListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ClientResponse]
    pagination: PaginationMeta


# Task schemas
class TaskStatusUpdateRequest(BaseModel):
    status: Literal["review", "approval", "input_required", "completed"]


class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_name: str
    description: Optional[str] = None
    status: Literal["review", "approval", "input_required", "completed"]
    assigned_user_id: str
    project_id: str
    step_id: str
    client_id: str
    due_date: Optional[date] = None
    completed_date: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


# Worklist schemas
class WorklistItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_name: str
    status: Literal["review", "approval", "input_required", "completed"]
    client_id: str
    client_name: str
    project_id: str
    project_name: str
    step_id: str
    step_name: str
    phase_name: Optional[str] = None
    due_date: Optional[date] = None
    created_at: datetime
    can_complete: bool


class WorklistResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[WorklistItem]
    pagination: PaginationMeta


# Step schemas
class StepResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    project_id: str
    phase_name: Optional[str] = None
    sequence_order: int
    status: Optional[Literal["pending", "in_progress", "completed"]] = None


class StepWithTasksResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    project_id: str
    phase_name: Optional[str] = None
    sequence_order: int
    status: Optional[Literal["pending", "in_progress", "completed"]] = None
    tasks: List[TaskResponse]


class StepListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[StepResponse]


# Project schemas
class ProjectCreateRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    client_id: str


class ProjectUpdateRequest(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    status: Optional[Literal["active", "completed", "on_hold", "archived"]] = None


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    client_id: str
    client_name: str
    status: Literal["active", "completed", "on_hold", "archived"]
    created_at: datetime
    updated_at: datetime


class ProjectDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    client_id: str
    client_name: str
    status: Literal["active", "completed", "on_hold", "archived"]
    steps: List[StepWithTasksResponse]
    task_count: int
    completed_task_count: int
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProjectResponse]
    pagination: PaginationMeta


# Chat schemas
class ChatMessage(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    role: Literal["user", "assistant"]
    content: str
    created_at: datetime


class ChatCreateRequest(BaseModel):
    title: Optional[str] = Field(None, max_length=255)
    agent_type: Optional[Literal["auto", "reinvent"]] = "auto"
    project_id: Optional[str] = None
    initial_message: Optional[str] = Field(None, max_length=10000)


class ChatUpdateRequest(BaseModel):
    title: Optional[str] = Field(None, max_length=255)
    is_archived: Optional[bool] = None


class ChatMessageRequest(BaseModel):
    content: str = Field(..., min_length=1, max_length=10000)


class ChatResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    user_id: str
    agent_type: Literal["auto", "reinvent"]
    is_archived: bool
    project_id: Optional[str] = None
    created_at: datetime
    last_activity_at: datetime


class ChatSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    last_activity_at: datetime


class ChatDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    user_id: str
    agent_type: Literal["auto", "reinvent"]
    is_archived: bool
    project_id: Optional[str] = None
    messages: List[ChatMessage]
    created_at: datetime
    last_activity_at: datetime


class ChatMessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    user_message: ChatMessage
    assistant_message: ChatMessage


class ChatListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ChatResponse]
    pagination: PaginationMeta


# Prompt schemas
class PromptResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    content: str
    category: Literal["whats_next", "analysis", "strategy", "implementation", "general"]
    description: Optional[str] = None


class PromptListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[PromptResponse]


# Favorite schemas
class FavoriteCreateRequest(BaseModel):
    item_type: Literal["project", "chat", "prompt"]
    item_id: str


class FavoriteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    item_type: Literal["project", "chat", "prompt"]
    item_id: str
    item_name: Optional[str] = None
    created_at: datetime


class FavoriteListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[FavoriteResponse]
    pagination: PaginationMeta


# Dashboard schemas
class TasksByStatus(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    review: int = 0
    approval: int = 0
    input_required: int = 0
    completed: int = 0


class TasksByClient(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    client_name: str
    task_count: int


class RecentActivity(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    type: Literal["task_completed", "task_assigned", "project_created", "chat_message"]
    description: str
    timestamp: datetime


class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_tasks: int
    tasks_by_status: TasksByStatus
    tasks_by_client: List[TasksByClient]
    active_projects: int
    recent_activity: List[RecentActivity]


# Marketplace schemas
class MarketplaceItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    category: Literal["templates", "agents", "integrations", "workflows"]
    description: str
    long_description: Optional[str] = None
    icon_url: Optional[str] = None
    rating: Optional[float] = None
    download_count: int = 0
    author: Optional[str] = None
    created_at: datetime


class MarketplaceListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MarketplaceItemResponse]
    pagination: PaginationMeta


# Notification schemas
class NotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    type: Literal["task_assigned", "task_completed", "project_update", "chat_mention", "system"]
    title: str
    message: str
    is_read: bool
    link_url: Optional[str] = None
    created_at: datetime


class NotificationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[NotificationResponse]
    pagination: PaginationMeta


class NotificationCountResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    unread_count: int