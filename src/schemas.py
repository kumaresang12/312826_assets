from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, ConfigDict, Field


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


class PaginationInfo(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    page: int
    page_size: int
    total_items: int
    total_pages: int


# Task schemas
TaskStatus = Literal["Review", "Approval", "Input Required", "Completed"]


class TaskUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Optional[TaskStatus] = None
    description: Optional[str] = Field(default=None, max_length=2000)


class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_name: str
    step_id: str
    step_name: str
    project_id: str
    project_name: str
    client_id: str
    client_name: str
    assigned_user_id: Optional[str] = None
    status: TaskStatus
    description: Optional[str] = None
    due_date: Optional[date] = None
    completed_at: Optional[datetime] = None
    can_complete: bool
    created_at: datetime
    updated_at: datetime


class TaskSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_name: str
    status: TaskStatus
    can_complete: bool
    due_date: Optional[date] = None


class StepWithTasks(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    step_name: str
    phase_description: Optional[str] = None
    task_count: int
    tasks: List[TaskSummary]


class ProjectWithSteps(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    project_name: str
    step_count: int
    task_count: int
    steps: List[StepWithTasks]


class ClientWithProjects(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    client_name: str
    project_count: int
    task_count: int
    projects: List[ProjectWithSteps]


class WorklistResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[ClientWithProjects]
    total_tasks: int
    total_clients: int
    pagination: PaginationInfo


class WorklistFlatItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    task_id: str
    task_name: str
    step_id: str
    step_name: str
    project_id: str
    project_name: str
    client_id: str
    client_name: str
    status: TaskStatus
    can_complete: bool
    due_date: Optional[date] = None


class WorklistFlatResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[WorklistFlatItem]
    total_tasks: int
    pagination: PaginationInfo


# Client schemas
class ClientResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    client_name: str
    description: Optional[str] = None
    project_count: int
    task_count: int
    created_at: datetime
    updated_at: datetime


class ClientSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    client_name: str
    project_count: int
    task_count: int


class ClientListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[ClientSummary]


# Project schemas
ProjectStatus = Literal["Active", "On Hold", "Completed", "Archived"]


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    project_name: str
    client_id: str
    client_name: str
    description: Optional[str] = None
    step_count: int
    task_count: int
    status: Optional[ProjectStatus] = None
    created_at: datetime
    updated_at: datetime


class ProjectSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    project_name: str
    client_id: str
    client_name: str
    step_count: int
    task_count: int
    status: Optional[ProjectStatus] = None


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    projects: List[ProjectSummary]
    pagination: PaginationInfo


class ProjectDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    project_name: str
    client_id: str
    client_name: str
    description: Optional[str] = None
    status: Optional[ProjectStatus] = None
    steps: List[StepWithTasks]
    step_count: int
    task_count: int
    created_at: datetime
    updated_at: datetime


# Filter schemas
class FilterOption(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    count: int


class StatusFilterOption(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: TaskStatus
    count: int


class FilterOptionsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[FilterOption]
    projects: List[FilterOption]
    statuses: List[StatusFilterOption]


# Dashboard schemas
class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_tasks: int
    tasks_by_status: List[StatusFilterOption]
    overdue_tasks: int
    tasks_due_today: int
    tasks_completed_this_week: int
    clients_count: int
    projects_count: int


# Activity schemas
ActivityAction = Literal["completed", "assigned", "updated", "created", "commented"]
ActivityEntityType = Literal["task", "project", "step"]


class ActivityItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    action: ActivityAction
    entity_type: ActivityEntityType
    entity_id: Optional[str] = None
    entity_name: str
    project_name: Optional[str] = None
    client_name: Optional[str] = None
    timestamp: datetime


class ActivityListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    activities: List[ActivityItem]


# Marketplace schemas
MarketplaceCategory = Literal["Templates", "Tools", "Accelerators", "Frameworks", "Documentation"]


class MarketplaceItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    category: MarketplaceCategory
    description: str
    long_description: Optional[str] = None
    downloads: int
    rating: float
    rating_count: Optional[int] = None
    author: Optional[str] = None
    version: Optional[str] = None
    tags: Optional[List[str]] = None
    is_favorited: bool
    created_at: datetime
    updated_at: datetime


class MarketplaceItemSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    category: MarketplaceCategory
    description: str
    downloads: int
    rating: float
    is_favorited: bool


class MarketplaceListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MarketplaceItemSummary]
    pagination: PaginationInfo


# Favorite schemas
FavoriteEntityType = Literal["project", "client", "marketplace_item", "task"]


class FavoriteCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    entity_type: FavoriteEntityType
    entity_id: str


class FavoriteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    entity_type: FavoriteEntityType
    entity_id: str
    entity_name: str
    entity_description: Optional[str] = None
    created_at: datetime


class FavoriteListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    favorites: List[FavoriteResponse]
    pagination: PaginationInfo


# User schemas
class UserProfileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_name: str
    email: str
    role: str
    avatar_url: Optional[str] = None