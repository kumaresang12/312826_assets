from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime
from enum import Enum


class TaskStatus(str, Enum):
    REVIEW = "Review"
    APPROVAL = "Approval"
    COMPLETED = "Completed"
    INPUT_REQUIRED = "Input Required"


class ProjectStatus(str, Enum):
    ACTIVE = "Active"
    COMPLETED = "Completed"
    ON_HOLD = "On Hold"


class ClientStatus(str, Enum):
    ACTIVE = "Active"
    INACTIVE = "Inactive"


class MessageRole(str, Enum):
    USER = "user"
    ASSISTANT = "assistant"


class EntityType(str, Enum):
    PROJECT = "project"
    CHAT = "chat"


class ActivityType(str, Enum):
    TASK_COMPLETED = "task_completed"
    TASK_ASSIGNED = "task_assigned"
    PROJECT_CREATED = "project_created"
    CHAT_STARTED = "chat_started"
    TASK_UPDATED = "task_updated"


class ActivityEntityType(str, Enum):
    TASK = "task"
    PROJECT = "project"
    CHAT = "chat"


class MarketplaceCategory(str, Enum):
    TEMPLATES = "templates"
    INTEGRATIONS = "integrations"
    AI_STARTERS = "ai_starters"


class NotificationType(str, Enum):
    TASK_ASSIGNED = "task_assigned"
    TASK_COMPLETED = "task_completed"
    PROJECT_UPDATE = "project_update"
    CHAT_MESSAGE = "chat_message"
    SYSTEM = "system"


class FavoriteType(str, Enum):
    PROJECT = "project"
    CHAT = "chat"
    ALL = "all"


# Pagination
class PaginationMeta(BaseModel):
    page: int
    page_size: int
    total_items: int
    total_pages: int


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None


# Task Schemas
class TaskResponse(BaseModel):
    id: str
    project_id: str
    assignee_id: str
    client_id: str
    title: str
    step: str
    status: TaskStatus
    client_name: str
    project_name: str
    assignee_name: str
    created_at: datetime
    updated_at: datetime
    completed_at: Optional[datetime] = None


class TaskCreateRequest(BaseModel):
    project_id: str
    assignee_id: str
    title: str = Field(..., max_length=255)
    step: str = Field(..., max_length=255)
    status: TaskStatus = TaskStatus.REVIEW


class TaskUpdateRequest(BaseModel):
    assignee_id: Optional[str] = None
    title: Optional[str] = Field(None, max_length=255)
    step: Optional[str] = Field(None, max_length=255)
    status: Optional[TaskStatus] = None


class CompleteTaskRequest(BaseModel):
    completed_at: Optional[datetime] = None


class WorklistPaginatedResponse(BaseModel):
    items: List[TaskResponse]
    pagination: PaginationMeta


class TaskPaginatedResponse(BaseModel):
    items: List[TaskResponse]
    pagination: PaginationMeta


# Project Schemas
class ProjectResponse(BaseModel):
    id: str
    client_id: str
    name: str
    description: Optional[str] = None
    type: str
    phase: str
    status: ProjectStatus
    client_name: str
    is_favorite: bool
    task_count: int
    created_at: datetime
    updated_at: datetime


class ProjectCreateRequest(BaseModel):
    client_id: str
    name: str = Field(..., max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    type: str = Field(..., max_length=100)
    phase: str = Field(..., max_length=100)
    status: ProjectStatus = ProjectStatus.ACTIVE


class ProjectUpdateRequest(BaseModel):
    name: Optional[str] = Field(None, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    type: Optional[str] = Field(None, max_length=100)
    phase: Optional[str] = Field(None, max_length=100)
    status: Optional[ProjectStatus] = None


class ProjectPaginatedResponse(BaseModel):
    items: List[ProjectResponse]
    pagination: PaginationMeta


# Client Schemas
class ClientResponse(BaseModel):
    id: str
    tenant_id: str
    name: str
    status: ClientStatus
    project_count: int
    created_at: datetime
    updated_at: datetime


class ClientCreateRequest(BaseModel):
    name: str = Field(..., max_length=255)
    status: ClientStatus = ClientStatus.ACTIVE


class ClientUpdateRequest(BaseModel):
    name: Optional[str] = Field(None, max_length=255)
    status: Optional[ClientStatus] = None


class ClientPaginatedResponse(BaseModel):
    items: List[ClientResponse]
    pagination: PaginationMeta


# Chat Schemas
class ChatMessageItem(BaseModel):
    id: str
    role: MessageRole
    content: str
    created_at: datetime


class ChatResponse(BaseModel):
    id: str
    user_id: str
    project_id: Optional[str] = None
    title: str
    archived: bool
    project_name: Optional[str] = None
    message_count: int
    last_message_at: Optional[datetime] = None
    created_at: datetime


class ChatDetailResponse(BaseModel):
    id: str
    user_id: str
    project_id: Optional[str] = None
    title: str
    archived: bool
    messages: List[ChatMessageItem]
    created_at: datetime


class ChatCreateRequest(BaseModel):
    project_id: Optional[str] = None
    title: Optional[str] = Field(None, max_length=255)


class ArchiveChatRequest(BaseModel):
    archived: bool


class ChatMessageRequest(BaseModel):
    content: str = Field(..., min_length=1, max_length=10000)


class ChatMessageResponse(BaseModel):
    user_message: ChatMessageItem
    assistant_message: ChatMessageItem


class ChatListResponse(BaseModel):
    items: List[ChatResponse]
    total_count: int


# User Schemas
class UserProfileResponse(BaseModel):
    id: str
    tenant_id: str
    name: str
    email: str
    role: str
    avatar_url: Optional[str] = None
    created_at: datetime


class UserProfileUpdateRequest(BaseModel):
    name: Optional[str] = Field(None, max_length=255)
    avatar_url: Optional[str] = None


# Dashboard Schemas
class DashboardStatsResponse(BaseModel):
    total_tasks: int
    tasks_pending_review: int
    tasks_pending_approval: int
    tasks_completed: int
    tasks_input_required: int
    active_projects: int
    total_clients: int
    recent_chats: int


class ActivityItem(BaseModel):
    id: str
    type: ActivityType
    description: str
    entity_type: ActivityEntityType
    entity_id: str
    entity_name: str
    created_at: datetime


class ActivityListResponse(BaseModel):
    items: List[ActivityItem]


# Favorites Schemas
class FavoriteResponse(BaseModel):
    id: str
    user_id: str
    entity_type: EntityType
    entity_id: str
    entity_name: str
    created_at: datetime


class FavoriteListResponse(BaseModel):
    items: List[FavoriteResponse]


# Marketplace Schemas
class MarketplaceItemResponse(BaseModel):
    id: str
    name: str
    description: str
    category: MarketplaceCategory
    icon_url: Optional[str] = None
    install_count: int
    rating: Optional[float] = None
    is_installed: bool
    created_at: datetime


class MarketplaceItemDetailResponse(BaseModel):
    id: str
    name: str
    description: str
    long_description: Optional[str] = None
    category: MarketplaceCategory
    icon_url: Optional[str] = None
    screenshots: List[str] = []
    install_count: int
    rating: Optional[float] = None
    is_installed: bool
    version: Optional[str] = None
    publisher: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class MarketplacePaginatedResponse(BaseModel):
    items: List[MarketplaceItemResponse]
    pagination: PaginationMeta


class InstallMarketplaceItemRequest(BaseModel):
    project_id: Optional[str] = None


class InstallationResponse(BaseModel):
    id: str
    marketplace_item_id: str
    user_id: str
    project_id: Optional[str] = None
    installed_at: datetime


# Notification Schemas
class NotificationResponse(BaseModel):
    id: str
    user_id: str
    type: NotificationType
    title: str
    message: str
    is_read: bool
    entity_type: Optional[str] = None
    entity_id: Optional[str] = None
    created_at: datetime


class NotificationListResponse(BaseModel):
    items: List[NotificationResponse]
    unread_count: int


class MarkAllReadResponse(BaseModel):
    updated_count: int
