from pydantic import BaseModel, Field, EmailStr
from typing import Optional, List
from datetime import datetime
from enum import Enum


# Enums
class TaskStatus(str, Enum):
    PENDING = "PENDING"
    COMPLETED = "COMPLETED"
    INPUT_REQUIRED = "INPUT_REQUIRED"
    APPROVAL = "APPROVAL"


class TaskType(str, Enum):
    REVIEW = "Review"
    APPROVAL = "Approval"
    INPUT_REQUIRED = "Input Required"


class ProjectStatus(str, Enum):
    ACTIVE = "ACTIVE"
    ON_HOLD = "ON_HOLD"
    COMPLETED = "COMPLETED"
    ARCHIVED = "ARCHIVED"


class ChatMessageRole(str, Enum):
    USER = "user"
    ASSISTANT = "assistant"


class FavoriteItemType(str, Enum):
    PROJECT = "project"
    CHAT = "chat"
    MARKETPLACE_ITEM = "marketplace_item"


class MarketplaceCategory(str, Enum):
    AI_STARTERS = "AI_STARTERS"
    TEMPLATES = "TEMPLATES"
    TOOLS = "TOOLS"
    INTEGRATIONS = "INTEGRATIONS"


class NotificationType(str, Enum):
    TASK_ASSIGNED = "TASK_ASSIGNED"
    TASK_DUE = "TASK_DUE"
    PROJECT_UPDATE = "PROJECT_UPDATE"
    SYSTEM = "SYSTEM"


class ActivityType(str, Enum):
    TASK_COMPLETED = "TASK_COMPLETED"
    TASK_ASSIGNED = "TASK_ASSIGNED"
    PROJECT_CREATED = "PROJECT_CREATED"
    CHAT_MESSAGE = "CHAT_MESSAGE"
    STATUS_CHANGED = "STATUS_CHANGED"


class EntityType(str, Enum):
    TASK = "task"
    PROJECT = "project"
    CHAT = "chat"


class SortOrder(str, Enum):
    ASC = "asc"
    DESC = "desc"


class TaskSortBy(str, Enum):
    CLIENT_NAME = "client_name"
    PROJECT_NAME = "project_name"
    STEP_NAME = "step_name"
    TASK_NAME = "task_name"
    STATUS = "status"
    ASSIGNED_AT = "assigned_at"
    DUE_DATE = "due_date"


class ProjectSortBy(str, Enum):
    NAME = "name"
    CLIENT_NAME = "client_name"
    STATUS = "status"
    CREATED_AT = "created_at"


class ExportFormat(str, Enum):
    CSV = "csv"
    JSON = "json"


# Summary Models
class ClientSummary(BaseModel):
    id: str
    name: str


class ProjectSummary(BaseModel):
    id: str
    name: str


class StepSummary(BaseModel):
    id: str
    name: str
    phase: Optional[str] = None


class UserSummary(BaseModel):
    id: str
    name: str
    role: str


class ChatSummary(BaseModel):
    id: str
    title: str
    last_activity: datetime
    project_id: Optional[str] = None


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


# Health
class HealthResponse(BaseModel):
    status: str
    timestamp: datetime


# Task Models
class TaskItem(BaseModel):
    id: str
    client: ClientSummary
    project: ProjectSummary
    step: StepSummary
    task_name: str
    task_type: TaskType
    status: TaskStatus
    assigned_at: datetime
    due_date: Optional[datetime] = None
    completed_at: Optional[datetime] = None


class TaskListResponse(BaseModel):
    data: List[TaskItem]
    pagination: PaginationMeta


class TaskResponse(BaseModel):
    id: str
    client: ClientSummary
    project: ProjectSummary
    step: StepSummary
    task_name: str
    task_type: TaskType
    description: Optional[str] = None
    status: TaskStatus
    assignee: UserSummary
    assigned_at: datetime
    due_date: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class TaskStatusUpdateRequest(BaseModel):
    status: TaskStatus


class TaskStatusUpdateResponse(BaseModel):
    task_id: str
    previous_status: TaskStatus
    new_status: TaskStatus
    updated_at: datetime
    updated_by: str


class TaskExportItem(BaseModel):
    client_name: str
    project_name: str
    step_name: str
    task_name: str
    status: str
    assigned_at: datetime
    due_date: Optional[datetime] = None
    completed_at: Optional[datetime] = None


# Filter Options
class StatusOption(BaseModel):
    value: TaskStatus
    label: str


class TaskTypeOption(BaseModel):
    value: str
    label: str


class FilterOptionsResponse(BaseModel):
    clients: List[ClientSummary]
    projects: List[ProjectSummary]
    statuses: List[StatusOption]
    task_types: List[TaskTypeOption]


# Navigation
class NavigationResponse(BaseModel):
    user: UserSummary
    recent_chats: List[ChatSummary]
    recent_projects: List[ProjectSummary]
    favorites_count: int
    unread_notifications_count: int


# User Models
class UserResponse(BaseModel):
    id: str
    email: str
    name: str
    role: str
    tenant_id: str
    avatar_url: Optional[str] = None
    is_active: bool
    created_at: datetime
    updated_at: datetime


# Client Models
class ClientResponse(BaseModel):
    id: str
    name: str
    tenant_id: str
    is_active: bool
    project_count: int
    created_at: datetime
    updated_at: datetime


class ClientListResponse(BaseModel):
    data: List[ClientResponse]
    pagination: PaginationMeta


class ClientCreateRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)


class ClientUpdateRequest(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    is_active: Optional[bool] = None


# Project Models
class ProjectResponse(BaseModel):
    id: str
    name: str
    description: Optional[str] = None
    client: ClientSummary
    status: ProjectStatus
    task_count: int
    created_at: datetime
    updated_at: datetime


class StepResponse(BaseModel):
    id: str
    name: str
    phase: Optional[str] = None
    order_index: int
    task_count: int


class ProjectDetailResponse(BaseModel):
    id: str
    name: str
    description: Optional[str] = None
    client: ClientSummary
    status: ProjectStatus
    steps: List[StepResponse]
    task_count: int
    completed_task_count: int
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    data: List[ProjectResponse]
    pagination: PaginationMeta


class ProjectCreateRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    client_id: str


class ProjectUpdateRequest(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    status: Optional[ProjectStatus] = None


# Chat Models
class ChatMessage(BaseModel):
    id: str
    role: ChatMessageRole
    content: str
    created_at: datetime


class ChatResponse(BaseModel):
    id: str
    title: str
    project_id: Optional[str] = None
    project_name: Optional[str] = None
    is_archived: bool
    message_count: int
    last_activity: datetime
    created_at: datetime
    updated_at: datetime


class ChatDetailResponse(BaseModel):
    id: str
    title: str
    project_id: Optional[str] = None
    project_name: Optional[str] = None
    is_archived: bool
    messages: List[ChatMessage]
    created_at: datetime
    updated_at: datetime


class ChatListResponse(BaseModel):
    data: List[ChatResponse]
    pagination: PaginationMeta


class ChatCreateRequest(BaseModel):
    title: Optional[str] = Field(None, min_length=1, max_length=255)
    project_id: Optional[str] = None
    initial_message: Optional[str] = Field(None, min_length=1, max_length=10000)


class ChatArchiveRequest(BaseModel):
    is_archived: bool


class ChatMessageRequest(BaseModel):
    content: str = Field(..., min_length=1, max_length=10000)


class ChatMessageResponse(BaseModel):
    user_message: ChatMessage
    assistant_message: ChatMessage


# Favorite Models
class FavoriteResponse(BaseModel):
    id: str
    item_type: FavoriteItemType
    item_id: str
    item_name: str
    created_at: datetime


class FavoriteListResponse(BaseModel):
    data: List[FavoriteResponse]


class FavoriteCreateRequest(BaseModel):
    item_type: FavoriteItemType
    item_id: str


# Marketplace Models
class MarketplaceItemSummary(BaseModel):
    id: str
    name: str
    description: str
    category: MarketplaceCategory
    icon_url: Optional[str] = None
    is_featured: bool
    usage_count: int


class MarketplaceItemResponse(BaseModel):
    id: str
    name: str
    description: str
    long_description: Optional[str] = None
    category: MarketplaceCategory
    icon_url: Optional[str] = None
    is_featured: bool
    usage_count: int
    configuration_schema: Optional[dict] = None
    created_at: datetime
    updated_at: datetime


class MarketplaceListResponse(BaseModel):
    data: List[MarketplaceItemSummary]
    pagination: PaginationMeta


# Dashboard Models
class DashboardStatsResponse(BaseModel):
    total_tasks: int
    pending_tasks: int
    completed_tasks: int
    overdue_tasks: int
    active_projects: int
    total_clients: int
    tasks_completed_this_week: int
    completion_rate: float


class ActivityItem(BaseModel):
    id: str
    activity_type: ActivityType
    description: str
    entity_type: EntityType
    entity_id: str
    entity_name: str
    created_at: datetime


class RecentActivityResponse(BaseModel):
    data: List[ActivityItem]


# Notification Models
class NotificationResponse(BaseModel):
    id: str
    title: str
    message: str
    notification_type: NotificationType
    is_read: bool
    entity_type: Optional[EntityType] = None
    entity_id: Optional[str] = None
    created_at: datetime


class NotificationListResponse(BaseModel):
    data: List[NotificationResponse]
    pagination: PaginationMeta
    unread_count: int


class MarkAllReadResponse(BaseModel):
    updated_count: int
