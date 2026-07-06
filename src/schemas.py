from datetime import datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, ConfigDict, Field


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


class HealthResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: str
    timestamp: Optional[datetime] = None


class PaginationMeta(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    page: int
    page_size: int
    total_items: int
    total_pages: int


# Task schemas
TaskStatus = Literal["review", "completed", "input_required", "approval"]


class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    status: TaskStatus
    step_id: str
    step_name: str
    project_id: str
    project_name: str
    client_id: str
    client_name: str
    assigned_user_id: Optional[str] = None
    can_mark_completed: Optional[bool] = None
    created_at: datetime
    updated_at: datetime


class StepSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    phase_description: Optional[str] = None


class ProjectSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    step_count: Optional[int] = None
    task_count: Optional[int] = None


class ClientSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    project_count: Optional[int] = None
    task_count: Optional[int] = None


class UserSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    role: Optional[str] = None
    avatar_url: Optional[str] = None


class TaskDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    status: TaskStatus
    step: StepSummary
    project: ProjectSummary
    client: ClientSummary
    assigned_user: Optional[UserSummary] = None
    can_mark_completed: Optional[bool] = None
    created_at: datetime
    updated_at: datetime


class TaskStatusUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: TaskStatus


# Step schemas
class StepWithTasks(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    phase_description: Optional[str] = None
    task_count: Optional[int] = None
    tasks: List[TaskResponse]


# Project schemas
class ProjectWithSteps(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    client_id: str
    step_count: Optional[int] = None
    task_count: Optional[int] = None
    steps: List[StepWithTasks]


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    client_id: str
    client_name: Optional[str] = None
    step_count: Optional[int] = None
    task_count: Optional[int] = None
    created_at: datetime
    updated_at: datetime


class ProjectDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    client: ClientSummary
    step_count: Optional[int] = None
    task_count: Optional[int] = None
    steps: List[StepWithTasks]
    created_at: datetime
    updated_at: datetime


class ProjectCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    client_id: str


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    data: List[ProjectResponse]
    pagination: PaginationMeta


# Client schemas
class ClientWithProjects(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    project_count: Optional[int] = None
    task_count: Optional[int] = None
    projects: List[ProjectWithSteps]


class ClientResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    project_count: Optional[int] = None
    task_count: Optional[int] = None
    created_at: datetime
    updated_at: datetime


class ClientDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    project_count: Optional[int] = None
    task_count: Optional[int] = None
    projects: List[ProjectResponse]
    created_at: datetime
    updated_at: datetime


class ClientListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    data: List[ClientResponse]
    pagination: PaginationMeta


# User schemas
class UserProfileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    role: str
    avatar_url: Optional[str] = None
    created_at: datetime


# Worklist schemas
class WorklistSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_tasks: int
    total_clients: int
    tasks_by_status: Optional[dict[str, int]] = None


class WorklistResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    data: List[ClientWithProjects]
    flat_data: Optional[List[TaskResponse]] = None
    summary: WorklistSummary
    pagination: PaginationMeta


class FilterOption(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    count: Optional[int] = None


class StatusFilterOption(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    value: TaskStatus
    label: str
    count: Optional[int] = None


class WorklistFiltersResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[FilterOption]
    projects: List[FilterOption]
    steps: List[FilterOption]
    statuses: List[StatusFilterOption]


class WorklistExportResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    exported_at: Optional[datetime] = None
    total_tasks: Optional[int] = None
    tasks: List[TaskResponse]


# Dashboard schemas
class TasksByClient(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    client_id: Optional[str] = None
    client_name: str
    task_count: int


class TasksByStatus(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    review: Optional[int] = None
    completed: Optional[int] = None
    input_required: Optional[int] = None
    approval: Optional[int] = None


class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_tasks: int
    total_clients: Optional[int] = None
    total_projects: Optional[int] = None
    tasks_by_status: TasksByStatus
    tasks_by_client: List[TasksByClient]
    completion_rate: Optional[float] = None


class ActivityItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    action: Literal["status_changed", "task_completed", "task_created", "task_assigned"]
    entity_type: Literal["task", "project", "step"]
    entity_id: Optional[str] = None
    entity_name: str
    old_value: Optional[str] = None
    new_value: Optional[str] = None
    timestamp: datetime


class RecentActivityResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    activities: List[ActivityItem]


# Marketplace schemas
SolutionCategory = Literal["sap", "analytics", "integration", "automation", "custom"]


class MarketplaceSolutionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    category: SolutionCategory
    icon_url: Optional[str] = None
    is_featured: Optional[bool] = None
    created_at: datetime


class MarketplaceSolutionDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    long_description: Optional[str] = None
    category: SolutionCategory
    icon_url: Optional[str] = None
    is_featured: Optional[bool] = None
    features: Optional[List[str]] = None
    requirements: Optional[List[str]] = None
    created_at: datetime
    updated_at: datetime


class MarketplaceSolutionListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    data: List[MarketplaceSolutionResponse]
    pagination: PaginationMeta


# Favorite schemas
EntityType = Literal["project", "client", "solution"]


class FavoriteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    entity_type: EntityType
    entity_id: str
    entity_name: str
    created_at: datetime


class FavoriteCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    entity_type: EntityType
    entity_id: str


class FavoriteListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    data: List[FavoriteResponse]
    pagination: PaginationMeta