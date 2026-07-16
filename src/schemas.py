from datetime import datetime, date
from typing import Optional, List
from pydantic import BaseModel, Field
from enum import Enum


class TaskStatus(str, Enum):
    pending = "pending"
    in_progress = "in_progress"
    completed = "completed"
    input_required = "input_required"
    approval = "approval"


class TaskType(str, Enum):
    review = "review"
    approval = "approval"
    input_required = "input_required"


class ProjectStatus(str, Enum):
    active = "active"
    completed = "completed"
    archived = "archived"


class MarketplaceCategory(str, Enum):
    template = "template"
    accelerator = "accelerator"
    tool = "tool"
    integration = "integration"


class MessageRole(str, Enum):
    user = "user"
    assistant = "assistant"


class ActivityType(str, Enum):
    task_completed = "task_completed"
    task_assigned = "task_assigned"
    project_created = "project_created"
    chat_started = "chat_started"
    status_changed = "status_changed"


class EntityType(str, Enum):
    task = "task"
    project = "project"
    chat = "chat"


class NotificationType(str, Enum):
    task_assigned = "task_assigned"
    task_completed = "task_completed"
    task_overdue = "task_overdue"
    project_update = "project_update"
    chat_mention = "chat_mention"


# Pagination
class PaginationMeta(BaseModel):
    page: int = Field(ge=1)
    page_size: int = Field(ge=1)
    total_items: int = Field(ge=0)
    total_pages: int = Field(ge=0)


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None


# Worklist
class WorklistTaskResponse(BaseModel):
    id: str
    client_id: str
    client_name: str
    project_id: str
    project_name: str
    step_id: str
    step_name: str
    step_phase: Optional[str] = None
    task_name: str
    task_type: TaskType
    status: TaskStatus
    due_date: Optional[date] = None
    created_at: datetime
    updated_at: datetime


class WorklistResponse(BaseModel):
    tasks: List[WorklistTaskResponse]
    pagination: PaginationMeta


class FilterOption(BaseModel):
    id: str
    name: str


class ProjectFilterOption(BaseModel):
    id: str
    name: str
    client_id: str


class WorklistFiltersResponse(BaseModel):
    clients: List[FilterOption]
    projects: List[ProjectFilterOption]
    statuses: List[TaskStatus]
    task_types: List[TaskType]


# Task
class TaskStatusUpdateRequest(BaseModel):
    status: TaskStatus


class TaskResponse(BaseModel):
    id: str
    step_id: str
    assigned_to: str
    name: str
    description: Optional[str] = None
    task_type: TaskType
    status: TaskStatus
    due_date: Optional[date] = None
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class TaskDetailResponse(BaseModel):
    id: str
    step_id: str
    step_name: str
    project_id: str
    project_name: str
    client_id: str
    client_name: str
    assigned_to: str
    assigned_to_name: str
    name: str
    description: Optional[str] = None
    task_type: TaskType
    status: TaskStatus
    due_date: Optional[date] = None
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


# Client
class ClientCreateRequest(BaseModel):
    name: str = Field(min_length=1, max_length=255)


class ClientUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=255)


class ClientResponse(BaseModel):
    id: str
    tenant_id: str
    name: str
    project_count: int = Field(ge=0)
    created_at: datetime
    updated_at: datetime


class ClientListResponse(BaseModel):
    clients: List[ClientResponse]
    pagination: PaginationMeta


# Project
class ProjectCreateRequest(BaseModel):
    client_id: str
    name: str = Field(min_length=1, max_length=255)
    description: Optional[str] = None


class ProjectUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=255)
    description: Optional[str] = None
    status: Optional[ProjectStatus] = None


class ProjectResponse(BaseModel):
    id: str
    client_id: str
    client_name: str
    name: str
    description: Optional[str] = None
    status: ProjectStatus
    task_count: int = Field(ge=0)
    completed_task_count: int = Field(ge=0)
    is_favorite: bool
    created_at: datetime
    updated_at: datetime


class StepSummary(BaseModel):
    id: str
    name: str
    phase: Optional[str] = None
    order: int
    task_count: int = Field(ge=0)


class ProjectDetailResponse(BaseModel):
    id: str
    client_id: str
    client_name: str
    name: str
    description: Optional[str] = None
    status: ProjectStatus
    is_favorite: bool
    steps: List[StepSummary]
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    projects: List[ProjectResponse]
    pagination: PaginationMeta


# Favorite
class FavoriteResponse(BaseModel):
    id: str
    user_id: str
    project_id: str
    project_name: str
    client_name: str
    created_at: datetime


class FavoriteListResponse(BaseModel):
    favorites: List[FavoriteResponse]
    pagination: PaginationMeta


# Chat
class ChatCreateRequest(BaseModel):
    title: Optional[str] = Field(default=None, max_length=255)
    initial_message: Optional[str] = Field(default=None, max_length=5000)


class ChatMessageCreateRequest(BaseModel):
    content: str = Field(min_length=1, max_length=5000)


class ChatResponse(BaseModel):
    id: str
    user_id: str
    title: Optional[str] = None
    archived: bool
    message_count: int = Field(ge=0)
    created_at: datetime
    updated_at: datetime


class ChatSummaryResponse(BaseModel):
    id: str
    title: Optional[str] = None
    last_message_preview: Optional[str] = None
    updated_at: datetime


class ChatMessage(BaseModel):
    id: str
    role: MessageRole
    content: str
    created_at: datetime


class ChatDetailResponse(BaseModel):
    id: str
    user_id: str
    title: Optional[str] = None
    archived: bool
    messages: List[ChatMessage]
    created_at: datetime
    updated_at: datetime


class ChatListResponse(BaseModel):
    chats: List[ChatResponse]
    pagination: PaginationMeta


class ChatMessageResponse(BaseModel):
    user_message: ChatMessage
    assistant_message: ChatMessage


class ArchiveChatRequest(BaseModel):
    archived: bool


# Dashboard
class DashboardStatsResponse(BaseModel):
    total_tasks: int = Field(ge=0)
    pending_tasks: int = Field(ge=0)
    completed_tasks: int = Field(ge=0)
    tasks_requiring_input: int = Field(ge=0)
    tasks_awaiting_approval: int = Field(ge=0)
    active_projects: int = Field(ge=0)
    total_clients: int = Field(ge=0)
    tasks_due_today: int = Field(ge=0)
    tasks_overdue: int = Field(ge=0)


class ActivityItemResponse(BaseModel):
    id: str
    activity_type: ActivityType
    description: str
    entity_type: EntityType
    entity_id: str
    entity_name: str
    created_at: datetime


class ActivityListResponse(BaseModel):
    activities: List[ActivityItemResponse]


# Marketplace
class MarketplaceItemResponse(BaseModel):
    id: str
    name: str
    description: str
    category: MarketplaceCategory
    icon_url: Optional[str] = None
    downloads: int = Field(ge=0)
    rating: Optional[float] = Field(default=None, ge=0, le=5)
    is_installed: bool
    created_at: datetime


class InstalledProject(BaseModel):
    project_id: str
    project_name: str


class MarketplaceItemDetailResponse(BaseModel):
    id: str
    name: str
    description: str
    long_description: Optional[str] = None
    category: MarketplaceCategory
    icon_url: Optional[str] = None
    downloads: int = Field(ge=0)
    rating: Optional[float] = Field(default=None, ge=0, le=5)
    review_count: int = Field(ge=0)
    version: str
    author: str
    is_installed: bool
    installed_projects: List[InstalledProject]
    created_at: datetime
    updated_at: datetime


class MarketplaceListResponse(BaseModel):
    items: List[MarketplaceItemResponse]
    pagination: PaginationMeta


class InstallMarketplaceItemRequest(BaseModel):
    project_id: str


class InstallationResponse(BaseModel):
    id: str
    marketplace_item_id: str
    project_id: str
    installed_at: datetime


# User
class UserProfileResponse(BaseModel):
    id: str
    tenant_id: str
    email: str
    name: str
    role: str
    avatar_url: Optional[str] = None
    unread_notification_count: int = Field(ge=0)
    created_at: datetime
    updated_at: datetime


class UserProfileUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=255)
    avatar_url: Optional[str] = None


# Notification
class NotificationResponse(BaseModel):
    id: str
    user_id: str
    type: NotificationType
    title: str
    message: str
    is_read: bool
    entity_type: Optional[EntityType] = None
    entity_id: Optional[str] = None
    created_at: datetime


class NotificationListResponse(BaseModel):
    notifications: List[NotificationResponse]
    pagination: PaginationMeta
    unread_count: int = Field(ge=0)


class MarkAllReadResponse(BaseModel):
    marked_count: int


# Recent Chats Response
class RecentChatsResponse(BaseModel):
    chats: List[ChatSummaryResponse]
