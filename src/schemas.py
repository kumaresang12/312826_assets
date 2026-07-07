from pydantic import BaseModel, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime, date


# Enums
TaskStatusEnum = Literal["review", "completed", "input_required", "approval"]
MarketplaceCategoryEnum = Literal["accelerator", "template", "tool", "integration"]
FavoriteTypeEnum = Literal["project", "client", "marketplace_item"]
ActivityActionEnum = Literal["status_changed", "task_completed", "task_assigned"]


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


# Task Schemas
class TaskStatusUpdateRequest(BaseModel):
    status: TaskStatusEnum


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
    status: TaskStatusEnum
    due_date: Optional[date] = None
    created_at: datetime
    updated_at: datetime


# Step with Tasks
class StepWithTasks(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    step_name: str
    tasks: List[TaskResponse]


# Project with Steps
class ProjectWithSteps(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    project_name: str
    step_count: int
    task_count: int
    steps: List[StepWithTasks]


# Client with Projects
class ClientWithProjects(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    client_name: str
    project_count: int
    task_count: int
    projects: List[ProjectWithSteps]


# Worklist Response
class WorklistResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[ClientWithProjects]
    tasks: List[TaskResponse]
    pagination: PaginationInfo
    total_tasks: int
    total_clients: int


# Worklist Summary
class WorklistSummaryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_tasks: int
    total_clients: int
    tasks_by_status: dict[str, int]


# Client Schemas
class ClientResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    client_name: str
    project_count: int
    task_count: int
    created_at: datetime
    updated_at: datetime


class ClientListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[ClientResponse]


# Project Schemas
class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    project_name: str
    client_id: str
    client_name: str
    step_count: int
    task_count: int
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    projects: List[ProjectResponse]


# Filter Options
class FilterOption(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    count: int


class StatusFilterOption(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    value: TaskStatusEnum
    label: str
    count: int


class FilterOptionsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[FilterOption]
    projects: List[FilterOption]
    statuses: List[StatusFilterOption]


# Dashboard Stats
class WorkloadByClient(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    client_id: str
    client_name: str
    task_count: int


class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_tasks: int
    tasks_pending_review: int
    tasks_input_required: int
    tasks_awaiting_approval: int
    tasks_completed_today: int
    tasks_completed_this_week: int
    workload_by_client: List[WorkloadByClient]


# Activity
class ActivityItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    action: ActivityActionEnum
    task_id: str
    task_name: str
    project_name: str
    client_name: str
    old_status: Optional[str] = None
    new_status: Optional[str] = None
    timestamp: datetime


class RecentActivityResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    activities: List[ActivityItem]


# Marketplace
class MarketplaceItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: str
    category: MarketplaceCategoryEnum
    icon_url: Optional[str] = None
    documentation_url: Optional[str] = None
    is_favorited: bool
    created_at: datetime
    updated_at: datetime


class MarketplaceItemListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MarketplaceItemResponse]
    pagination: PaginationInfo


# Favorites
class FavoriteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    favorite_type: FavoriteTypeEnum
    item_id: str
    item_name: str
    created_at: datetime


class FavoriteListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    favorites: List[FavoriteResponse]


class FavoriteCreateRequest(BaseModel):
    favorite_type: FavoriteTypeEnum
    item_id: str


# User Profile
class UserProfileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    role: str
    avatar_url: Optional[str] = None