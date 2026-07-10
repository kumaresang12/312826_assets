from datetime import datetime
from typing import Optional, List, Any, Literal
from pydantic import BaseModel, ConfigDict, Field


# Enums as Literals
TaskStatus = Literal["REVIEW", "MARK_AS_COMPLETED", "APPROVAL", "COMPLETED", "INPUT_REQUIRED"]
FavoriteType = Literal["project", "client"]
WorklistView = Literal["hierarchical", "flat"]
ChatRole = Literal["user", "assistant"]
ActivityAction = Literal["status_changed", "task_created", "task_assigned", "project_created"]
EntityType = Literal["task", "project", "client"]
MarketplaceCategory = Literal["template", "accelerator", "tool", "integration"]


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


# Task Schemas
class TaskSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    status: TaskStatus


class TaskStatusUpdateRequest(BaseModel):
    status: TaskStatus


class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    status: TaskStatus
    step_id: str
    assigned_user_id: str
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


class TaskDetailStep(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str


class TaskDetailProject(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str


class TaskDetailClient(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str


class TaskDetailUser(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    role: str


class TaskDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    status: TaskStatus
    step: TaskDetailStep
    project: TaskDetailProject
    client: TaskDetailClient
    assigned_user: TaskDetailUser
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


class TaskFlatRow(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    client_id: str
    client_name: str
    project_id: str
    project_name: str
    step_id: str
    step_name: str
    task_name: str
    status: TaskStatus
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


# Step Schemas
class StepWorklist(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    tasks: List[TaskSummary]


class StepWithTasks(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    tasks: List[TaskSummary]


class StepSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    project_id: str


class StepsListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[StepSummary]


# Project Schemas
class ProjectWorklist(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    step_count: int
    task_count: int
    steps: List[StepWorklist]


class ProjectSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    client_id: str
    client_name: str
    step_count: int
    task_count: int


class ProjectCreateRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    client_id: str
    description: Optional[str] = Field(default=None, max_length=1000)


class ProjectUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=1000)


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    client_id: str
    description: Optional[str] = None
    step_count: Optional[int] = 0
    task_count: Optional[int] = 0
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


class ProjectDetailClient(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str


class ProjectDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    client: ProjectDetailClient
    steps: List[StepWithTasks]
    step_count: int
    task_count: int
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


class ProjectsListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProjectSummary]
    pagination: PaginationMeta


# Client Schemas
class ClientWorklist(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    project_count: int
    task_count: int
    projects: List[ProjectWorklist]


class ClientSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    project_count: int
    task_count: int


class ClientDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    project_count: int
    task_count: int
    projects: List[ProjectSummary]
    created_at: Optional[datetime] = None


class ClientsListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ClientSummary]
    pagination: PaginationMeta


# Worklist Schemas
class WorklistSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_tasks: int
    total_clients: int


class WorklistResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[ClientWorklist]
    summary: WorklistSummary
    pagination: PaginationMeta


class WorklistFlatResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskFlatRow]
    summary: WorklistSummary
    pagination: PaginationMeta


# User Schemas
class UserProfileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    role: str
    email: str
    avatar_url: Optional[str] = None


class UserPreferencesResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    default_page_size: int = 10
    default_worklist_view: WorklistView = "hierarchical"
    collapsed_clients: Optional[List[str]] = None


class UserPreferencesUpdateRequest(BaseModel):
    default_page_size: Optional[int] = Field(default=None, ge=5, le=100)
    default_worklist_view: Optional[WorklistView] = None
    collapsed_clients: Optional[List[str]] = None


# Favorite Schemas
class FavoriteItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    type: FavoriteType
    reference_id: str
    name: str
    client_name: Optional[str] = None
    created_at: Optional[datetime] = None


class FavoriteCreateRequest(BaseModel):
    type: FavoriteType
    reference_id: str


class FavoriteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    type: FavoriteType
    reference_id: str
    created_at: Optional[datetime] = None


class FavoritesListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[FavoriteItem]
    pagination: PaginationMeta


# Dashboard Schemas
class TaskCountsByStatus(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    REVIEW: int = 0
    MARK_AS_COMPLETED: int = 0
    APPROVAL: int = 0
    COMPLETED: int = 0
    INPUT_REQUIRED: int = 0


class DashboardSummaryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    task_counts_by_status: TaskCountsByStatus
    total_tasks: int
    total_clients: int
    total_projects: int
    tasks_completed_this_week: Optional[int] = 0
    tasks_due_today: Optional[int] = 0


class ActivityItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    action: ActivityAction
    entity_type: EntityType
    entity_id: Optional[str] = None
    entity_name: str
    old_value: Optional[str] = None
    new_value: Optional[str] = None
    timestamp: datetime


class RecentActivityResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    activities: List[ActivityItem]


# Marketplace Schemas
class MarketplaceItemSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    category: MarketplaceCategory
    description: str
    icon_url: Optional[str] = None
    popularity_score: int = 0


class MarketplaceItemDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    category: MarketplaceCategory
    description: str
    full_description: Optional[str] = None
    icon_url: Optional[str] = None
    documentation_url: Optional[str] = None
    popularity_score: int = 0
    created_at: Optional[datetime] = None


class MarketplaceItemsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MarketplaceItemSummary]
    pagination: PaginationMeta


# Chat Schemas
class ChatMessage(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    role: ChatRole
    content: str
    timestamp: datetime


class ChatSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    is_archived: bool = False
    last_message_at: Optional[datetime] = None
    created_at: Optional[datetime] = None


class ChatCreateRequest(BaseModel):
    title: Optional[str] = Field(default=None, max_length=255)
    project_id: Optional[str] = None


class ChatResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    is_archived: bool
    project_id: Optional[str] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


class ChatDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    is_archived: bool
    project_id: Optional[str] = None
    messages: List[ChatMessage]
    created_at: Optional[datetime] = None


class ChatArchiveRequest(BaseModel):
    is_archived: bool


class ChatsListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ChatSummary]
    pagination: PaginationMeta


# Filter Options
class FilterOptionItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str


class FilterOptionProject(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    client_id: str


class FilterOptionStep(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    project_id: str


class FilterOptionsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[FilterOptionItem]
    projects: List[FilterOptionProject]
    steps: List[FilterOptionStep]
    task_types: List[str]
    statuses: List[TaskStatus]