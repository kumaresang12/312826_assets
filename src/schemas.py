from datetime import datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, ConfigDict, Field


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Pagination
class PaginationInfo(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    page: int
    page_size: int
    total_items: int
    total_pages: int


# Task Status
TaskStatus = Literal["Review", "Completed", "Input Required", "Approval"]
ProjectStatus = Literal["Active", "Completed", "On Hold", "Archived"]
MarketplaceCategory = Literal["Template", "Tool", "Accelerator", "Framework", "Documentation"]
EntityType = Literal["project", "client", "marketplace_item"]
ActivityType = Literal["task_completed", "task_assigned", "project_created", "status_changed"]
ActivityEntityType = Literal["task", "project", "client"]


# Worklist Schemas
class WorklistTask(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_name: str
    step_name: str
    phase_name: str
    status: TaskStatus
    can_complete: Optional[bool] = None


class WorklistProject(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    project_name: str
    step_count: int
    task_count: int
    tasks: List[WorklistTask]


class WorklistClient(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    client_name: str
    project_count: int
    task_count: int
    projects: List[WorklistProject]


class WorklistResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[WorklistClient]
    total_tasks: int
    total_clients: int
    pagination: PaginationInfo


# Task Schemas
class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_name: str
    status: TaskStatus
    step_id: str
    assigned_user_id: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class StepInfo(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    step_name: str
    phase_name: str


class ProjectInfo(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    project_name: str


class ClientInfo(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    client_name: str


class UserInfo(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_name: str


class TaskDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_name: str
    description: Optional[str] = None
    status: TaskStatus
    step: StepInfo
    project: ProjectInfo
    client: ClientInfo
    assigned_user: Optional[UserInfo] = None
    created_at: datetime
    updated_at: datetime


# Client Schemas
class ClientSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    client_name: str
    project_count: int
    task_count: int
    created_at: datetime


class ClientListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[ClientSummary]
    pagination: PaginationInfo


class ProjectSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    project_name: str
    client_id: str
    client_name: Optional[str] = None
    status: ProjectStatus
    step_count: Optional[int] = None
    task_count: Optional[int] = None
    created_at: datetime


class ClientDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    client_name: str
    description: Optional[str] = None
    project_count: Optional[int] = None
    task_count: Optional[int] = None
    projects: List[ProjectSummary]
    created_at: datetime
    updated_at: datetime


# Project Schemas
class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    projects: List[ProjectSummary]
    pagination: PaginationInfo


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    project_name: str
    description: Optional[str] = None
    client_id: str
    status: ProjectStatus
    created_at: datetime
    updated_at: datetime


class StepWithTasks(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    step_name: str
    phase_name: str
    order_index: Optional[int] = None
    tasks: List[TaskResponse]


class ProjectDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    project_name: str
    description: Optional[str] = None
    client: ClientInfo
    status: ProjectStatus
    step_count: Optional[int] = None
    task_count: Optional[int] = None
    steps: List[StepWithTasks]
    created_at: datetime
    updated_at: datetime


class ProjectCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    project_name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    client_id: str
    status: Optional[ProjectStatus] = "Active"


class ProjectUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    project_name: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    status: Optional[ProjectStatus] = None


# Dashboard Schemas
class TasksByStatus(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    review: int = 0
    completed: int = 0
    input_required: int = 0
    approval: int = 0


class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_tasks: int
    tasks_by_status: TasksByStatus
    total_clients: int
    total_projects: int
    tasks_completed_this_week: Optional[int] = None
    tasks_due_today: Optional[int] = None


class ActivityItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    activity_type: ActivityType
    description: str
    entity_type: Optional[ActivityEntityType] = None
    entity_id: Optional[str] = None
    timestamp: datetime


class RecentActivityResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    activities: List[ActivityItem]


# Marketplace Schemas
class MarketplaceItemSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    short_description: Optional[str] = None
    category: MarketplaceCategory
    downloads: int
    rating: Optional[float] = None
    thumbnail_url: Optional[str] = None
    created_at: datetime


class MarketplaceItemListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MarketplaceItemSummary]
    pagination: PaginationInfo


class MarketplaceItemDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    category: MarketplaceCategory
    downloads: int
    rating: Optional[float] = None
    author: Optional[str] = None
    version: Optional[str] = None
    tags: Optional[List[str]] = None
    thumbnail_url: Optional[str] = None
    download_url: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class DownloadResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    download_url: str
    item_id: str
    filename: Optional[str] = None


# Favorites Schemas
class FavoriteItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    entity_type: EntityType
    entity_id: str
    entity_name: str
    entity_description: Optional[str] = None
    created_at: datetime


class FavoriteListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    favorites: List[FavoriteItem]
    pagination: PaginationInfo


class FavoriteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    entity_type: EntityType
    entity_id: str
    user_id: str
    created_at: datetime


class FavoriteCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    entity_type: EntityType
    entity_id: str


# User Schemas
class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_name: str
    email: str
    role: str
    avatar_url: Optional[str] = None
    created_at: datetime


# Chat Schemas
class ChatSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    is_archived: bool
    last_message_at: Optional[datetime] = None
    created_at: datetime


class ChatListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    chats: List[ChatSummary]


class ChatResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    user_id: str
    is_archived: bool
    created_at: datetime
    updated_at: datetime


class ChatCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field("New Chat", max_length=255)