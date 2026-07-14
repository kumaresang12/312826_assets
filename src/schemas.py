from pydantic import BaseModel, Field, EmailStr
from typing import Optional, List, Dict, Any
from datetime import datetime
from enum import Enum


# Enums
class TaskStatus(str, Enum):
    PENDING = "PENDING"
    INPUT_REQUIRED = "INPUT_REQUIRED"
    IN_REVIEW = "IN_REVIEW"
    APPROVAL = "APPROVAL"
    COMPLETED = "COMPLETED"


class ProjectStatus(str, Enum):
    ACTIVE = "ACTIVE"
    COMPLETED = "COMPLETED"
    ARCHIVED = "ARCHIVED"


class MarketplaceCategory(str, Enum):
    TEMPLATE = "TEMPLATE"
    SOLUTION = "SOLUTION"
    ACCELERATOR = "ACCELERATOR"
    TOOL = "TOOL"


class MessageRole(str, Enum):
    USER = "USER"
    ASSISTANT = "ASSISTANT"


class ActivityAction(str, Enum):
    TASK_COMPLETED = "TASK_COMPLETED"
    TASK_ASSIGNED = "TASK_ASSIGNED"
    PROJECT_CREATED = "PROJECT_CREATED"
    CHAT_STARTED = "CHAT_STARTED"
    STATUS_CHANGED = "STATUS_CHANGED"


class EntityType(str, Enum):
    TASK = "TASK"
    PROJECT = "PROJECT"
    CHAT = "CHAT"
    CLIENT = "CLIENT"


# Base schemas
class PaginationMeta(BaseModel):
    page: int = Field(ge=1)
    page_size: int = Field(ge=1)
    total_items: int = Field(ge=0)
    total_pages: int = Field(ge=0)


class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[Dict[str, Any]] = None


# Worklist schemas
class WorklistClientInfo(BaseModel):
    id: str
    name: str


class WorklistProjectInfo(BaseModel):
    id: str
    name: str


class WorklistStepInfo(BaseModel):
    id: str
    name: str
    phase: Optional[str] = None


class WorklistTaskInfo(BaseModel):
    id: str
    name: str


class WorklistItemResponse(BaseModel):
    id: str
    client: WorklistClientInfo
    project: WorklistProjectInfo
    step: WorklistStepInfo
    task: WorklistTaskInfo
    status: TaskStatus
    due_date: Optional[datetime] = None
    assigned_at: datetime
    created_at: datetime


class WorklistPaginatedResponse(BaseModel):
    data: List[WorklistItemResponse]
    pagination: PaginationMeta


class TaskStatusUpdateRequest(BaseModel):
    status: TaskStatus


class TaskStatusUpdateResponse(BaseModel):
    id: str
    status: TaskStatus
    completed_at: Optional[datetime] = None
    completed_by: Optional[str] = None


# Client schemas
class ClientCreateRequest(BaseModel):
    name: str = Field(min_length=1, max_length=255)


class ClientUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=255)


class ClientResponse(BaseModel):
    id: str
    name: str
    project_count: int = Field(ge=0)
    created_at: datetime
    updated_at: datetime


class ClientPaginatedResponse(BaseModel):
    data: List[ClientResponse]
    pagination: PaginationMeta


# Project schemas
class ProjectCreateRequest(BaseModel):
    client_id: str
    name: str = Field(min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)


class ProjectUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    status: Optional[ProjectStatus] = None


class ProjectResponse(BaseModel):
    id: str
    client_id: str
    client_name: str
    name: str
    description: Optional[str] = None
    status: ProjectStatus
    is_favorite: bool
    task_count: int = Field(ge=0)
    completed_task_count: int = Field(ge=0)
    created_at: datetime
    updated_at: datetime


class StepResponse(BaseModel):
    id: str
    project_id: str
    name: str
    phase: Optional[str] = None
    sequence_order: int = Field(ge=0)
    task_count: int = Field(ge=0)
    completed_task_count: int = Field(ge=0)
    created_at: datetime


class ProjectDetailResponse(BaseModel):
    id: str
    client_id: str
    client_name: str
    name: str
    description: Optional[str] = None
    status: ProjectStatus
    is_favorite: bool
    steps: List[StepResponse]
    task_count: int = Field(ge=0)
    completed_task_count: int = Field(ge=0)
    created_at: datetime
    updated_at: datetime


class ProjectPaginatedResponse(BaseModel):
    data: List[ProjectResponse]
    pagination: PaginationMeta


# Task schemas
class TaskCreateRequest(BaseModel):
    step_id: str
    assignee_id: Optional[str] = None
    name: str = Field(min_length=1, max_length=255)
    due_date: Optional[datetime] = None


class TaskUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=255)
    assignee_id: Optional[str] = None
    status: Optional[TaskStatus] = None
    due_date: Optional[datetime] = None


class TaskResponse(BaseModel):
    id: str
    step_id: str
    assignee_id: Optional[str] = None
    assignee_name: Optional[str] = None
    name: str
    status: TaskStatus
    due_date: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    completed_by: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class TaskPaginatedResponse(BaseModel):
    data: List[TaskResponse]
    pagination: PaginationMeta


# Chat schemas
class ChatCreateRequest(BaseModel):
    title: str = Field(min_length=1, max_length=255)
    project_id: Optional[str] = None


class ChatUpdateRequest(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=255)
    is_archived: Optional[bool] = None


class ChatResponse(BaseModel):
    id: str
    title: str
    project_id: Optional[str] = None
    project_name: Optional[str] = None
    is_archived: bool
    last_message_at: Optional[datetime] = None
    created_at: datetime


class MessageResponse(BaseModel):
    id: str
    chat_id: str
    content: str
    role: MessageRole
    created_at: datetime


class ChatDetailResponse(BaseModel):
    id: str
    title: str
    project_id: Optional[str] = None
    project_name: Optional[str] = None
    is_archived: bool
    messages: List[MessageResponse]
    last_message_at: Optional[datetime] = None
    created_at: datetime


class ChatPaginatedResponse(BaseModel):
    data: List[ChatResponse]
    pagination: PaginationMeta


class MessageCreateRequest(BaseModel):
    content: str = Field(min_length=1, max_length=10000)
    role: MessageRole


class MessagePaginatedResponse(BaseModel):
    data: List[MessageResponse]
    pagination: PaginationMeta


class ArchiveChatRequest(BaseModel):
    is_archived: bool


# Dashboard schemas
class DashboardStatsResponse(BaseModel):
    total_tasks: int = Field(ge=0)
    pending_tasks: int = Field(ge=0)
    completed_tasks: int = Field(ge=0)
    overdue_tasks: int = Field(ge=0)
    active_projects: int = Field(ge=0)
    total_clients: int = Field(ge=0)
    tasks_by_status: Dict[str, int]


class ActivityResponse(BaseModel):
    id: str
    action: ActivityAction
    entity_type: EntityType
    entity_id: str
    entity_name: str
    description: str
    created_at: datetime


class RecentActivityResponse(BaseModel):
    data: List[ActivityResponse]


# Favorite schemas
class FavoriteResponse(BaseModel):
    id: str
    project_id: str
    project: ProjectResponse
    created_at: datetime


class FavoritePaginatedResponse(BaseModel):
    data: List[FavoriteResponse]
    pagination: PaginationMeta


# Marketplace schemas
class MarketplaceItemResponse(BaseModel):
    id: str
    name: str
    description: str
    category: MarketplaceCategory
    rating: float = Field(ge=0, le=5)
    review_count: int = Field(ge=0)
    thumbnail_url: Optional[str] = None
    created_at: datetime


class MarketplaceItemDetailResponse(BaseModel):
    id: str
    name: str
    description: str
    long_description: str
    category: MarketplaceCategory
    rating: float = Field(ge=0, le=5)
    review_count: int = Field(ge=0)
    thumbnail_url: Optional[str] = None
    features: List[str]
    created_at: datetime
    updated_at: datetime


class MarketplaceItemPaginatedResponse(BaseModel):
    data: List[MarketplaceItemResponse]
    pagination: PaginationMeta


# User schemas
class UserResponse(BaseModel):
    id: str
    email: str
    display_name: str
    role: str
    avatar_url: Optional[str] = None
    created_at: datetime


# Navigation schemas
class RecentProjectInfo(BaseModel):
    id: str
    name: str


class NavigationDataResponse(BaseModel):
    user: UserResponse
    recent_projects: List[RecentProjectInfo]
    recent_chats: List[ChatResponse]


class RecentChatsResponse(BaseModel):
    data: List[ChatResponse]


class HealthResponse(BaseModel):
    status: str
