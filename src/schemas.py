from datetime import datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, ConfigDict, Field


# Pagination
class PaginationInfo(BaseModel):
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


# User Schemas
class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    role: Literal["solution_architect", "project_manager", "consultant", "developer", "admin"]
    avatar_url: Optional[str] = None
    created_at: datetime


class UserListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    data: List[UserResponse]
    pagination: PaginationInfo


# Client Schemas
class ClientBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)


class ClientCreateRequest(ClientBase):
    pass


class ClientUpdateRequest(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)


class ClientResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    project_count: int = 0
    task_count: int = 0
    created_at: datetime
    updated_at: datetime


class ClientListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    data: List[ClientResponse]
    pagination: PaginationInfo


# Project Schemas
class ProjectBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)


class ProjectCreateRequest(ProjectBase):
    client_id: str
    status: Optional[Literal["active", "completed", "on_hold", "archived"]] = "active"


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
    client_name: Optional[str] = None
    status: Literal["active", "completed", "on_hold", "archived"]
    is_favorite: bool = False
    step_count: int = 0
    task_count: int = 0
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    data: List[ProjectResponse]
    pagination: PaginationInfo


# Task Response (forward declaration for StepWithTasksResponse)
class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    status: Literal["review", "approval", "input_required", "completed"]
    step_id: str
    step_name: Optional[str] = None
    project_id: Optional[str] = None
    project_name: Optional[str] = None
    client_id: Optional[str] = None
    client_name: Optional[str] = None
    assigned_user_id: Optional[str] = None
    assigned_user_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime


# Step Schemas
class StepBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)


class StepCreateRequest(StepBase):
    project_id: str
    order: Optional[int] = Field(0, ge=0)


class StepUpdateRequest(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    order: Optional[int] = Field(None, ge=0)


class StepResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    project_id: str
    project_name: Optional[str] = None
    order: int
    task_count: int = 0
    created_at: datetime
    updated_at: datetime


class StepWithTasksResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    project_id: str
    order: int
    task_count: int = 0
    tasks: List[TaskResponse]
    created_at: datetime
    updated_at: datetime


class StepListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    data: List[StepResponse]
    pagination: PaginationInfo


# Project Detail Response
class ProjectDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    client_id: str
    client_name: Optional[str] = None
    status: Literal["active", "completed", "on_hold", "archived"]
    is_favorite: bool = False
    step_count: int = 0
    task_count: int = 0
    steps: List[StepWithTasksResponse]
    created_at: datetime
    updated_at: datetime


# Task Schemas
class TaskCreateRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    status: Optional[Literal["review", "approval", "input_required", "completed"]] = "input_required"
    step_id: str
    assigned_user_id: Optional[str] = None


class TaskStatusUpdateRequest(BaseModel):
    status: Literal["review", "approval", "input_required", "completed"]


class TaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    data: List[TaskResponse]
    pagination: PaginationInfo


class TaskExportItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    task_name: str
    status: str
    step_name: str
    project_name: str
    client_name: str


# Worklist Schemas
class WorklistTaskItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    task_id: str
    task_name: str
    status: Literal["review", "approval", "input_required", "completed"]
    step_name: str
    client_name: Optional[str] = None
    project_name: Optional[str] = None


class WorklistStepItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    step_id: str
    step_name: str
    tasks: List[WorklistTaskItem]


class WorklistProjectItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    project_id: str
    project_name: str
    step_count: int
    task_count: int
    steps: List[WorklistStepItem]


class WorklistClientItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    client_id: str
    client_name: str
    project_count: int
    task_count: int
    projects: List[WorklistProjectItem]


class WorklistSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_tasks: int
    total_clients: int


class WorklistResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    data: List[WorklistClientItem]
    pagination: PaginationInfo
    summary: WorklistSummary


class FilterOption(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    count: Optional[int] = None


class WorklistFilterOptions(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[FilterOption]
    projects: List[FilterOption]
    steps: List[FilterOption]
    statuses: List[FilterOption]


# Dashboard Schemas
class StatusCount(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Literal["review", "approval", "input_required", "completed"]
    count: int


class ClientTaskCount(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    client_id: str
    client_name: str
    task_count: int


class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_tasks: int
    tasks_by_status: List[StatusCount]
    tasks_by_client: List[ClientTaskCount]
    completion_rate: float
    tasks_due_soon: Optional[int] = None


class ActivityItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    type: Literal["task_completed", "task_assigned", "project_created", "status_changed"]
    description: str
    entity_type: Optional[Literal["task", "project", "client"]] = None
    entity_id: Optional[str] = None
    entity_name: Optional[str] = None
    timestamp: datetime


class RecentActivityResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    activities: List[ActivityItem]


# Marketplace Schemas
class MarketplaceItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    category: Literal["template", "accelerator", "component", "integration"]
    description: str
    long_description: Optional[str] = None
    icon_url: Optional[str] = None
    popularity_score: int = 0
    tags: List[str] = []
    created_at: datetime


class MarketplaceListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    data: List[MarketplaceItemResponse]
    pagination: PaginationInfo