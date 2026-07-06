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


# Worklist Item
class WorklistItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    task_id: str
    task_name: str
    status: Literal["review", "approval", "input_required", "completed"]
    step_id: str
    step_name: str
    project_id: str
    project_name: str
    client_id: str
    client_name: str
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


class WorklistSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_tasks: int
    total_clients: int


class WorklistResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[WorklistItem]
    pagination: PaginationInfo
    summary: WorklistSummary


# Hierarchical Worklist
class HierarchicalTask(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    task_id: str
    task_name: str
    status: Literal["review", "approval", "input_required", "completed"]


class HierarchicalStep(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    step_id: str
    step_name: str
    tasks: List[HierarchicalTask]


class HierarchicalProject(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    project_id: str
    project_name: str
    step_count: int
    task_count: int
    steps: List[HierarchicalStep]


class HierarchicalClient(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    client_id: str
    client_name: str
    project_count: int
    task_count: int
    projects: List[HierarchicalProject]


class HierarchicalWorklistSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_tasks: int
    total_clients: int


class HierarchicalWorklistResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[HierarchicalClient]
    summary: HierarchicalWorklistSummary


# Filter Options
class FilterClient(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str


class FilterProject(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    client_id: str


class FilterStatus(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    value: Literal["review", "approval", "input_required", "completed"]
    label: str


class FilterOptions(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[FilterClient]
    projects: List[FilterProject]
    statuses: List[FilterStatus]


# Task
class TaskDetail(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_name: str
    status: Literal["review", "approval", "input_required", "completed"]
    step_id: str
    step_name: str
    phase_description: Optional[str] = None
    project_id: str
    project_name: str
    client_id: str
    client_name: str
    assigned_user_id: str
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


# Client
class ClientSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    client_name: str
    project_count: int
    task_count: int


class ClientListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ClientSummary]
    pagination: PaginationInfo


class ProjectSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    project_name: str
    client_id: str
    client_name: str
    step_count: int
    task_count: int


class ClientDetail(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    client_name: str
    project_count: int
    task_count: int
    projects: List[ProjectSummary]
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


# Project
class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProjectSummary]
    pagination: PaginationInfo


class ProjectStep(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    step_name: str
    phase_description: Optional[str] = None
    task_count: int


class ProjectDetail(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    project_name: str
    client_id: str
    client_name: str
    step_count: int
    task_count: int
    steps: List[ProjectStep]
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


# User
class UserProfile(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_name: str
    role: str
    avatar_url: Optional[str] = None
    email: Optional[str] = None


# Dashboard
class TasksByClient(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    client_id: str
    client_name: str
    task_count: int


class TasksByStatus(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    review: int = 0
    approval: int = 0
    input_required: int = 0
    completed: int = 0


class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_tasks: int
    tasks_by_status: TasksByStatus
    tasks_by_client: List[TasksByClient]
    completion_rate: float
    overdue_tasks: Optional[int] = None


# Activity
class ActivityItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    activity_type: Literal["completed", "status_changed", "assigned"]
    task_id: str
    task_name: str
    project_name: Optional[str] = None
    client_name: Optional[str] = None
    previous_status: Optional[str] = None
    new_status: Optional[str] = None
    timestamp: datetime


class RecentActivityResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    activities: List[ActivityItem]


# Favorite
class Favorite(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    item_type: Literal["project", "task", "client"]
    item_id: str
    item_name: str
    client_name: Optional[str] = None
    created_at: Optional[datetime] = None


class FavoritesListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[Favorite]
    pagination: PaginationInfo


class AddFavoriteRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    item_type: Literal["project", "task", "client"]
    item_id: str


# Marketplace
class MarketplaceItemSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    category: Literal["template", "accelerator", "tool", "connector"]
    description: str
    icon_url: Optional[str] = None
    popularity_score: Optional[int] = None


class MarketplaceItemsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MarketplaceItemSummary]
    pagination: PaginationInfo


class MarketplaceItemDetail(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    category: Literal["template", "accelerator", "tool", "connector"]
    description: str
    detailed_description: Optional[str] = None
    icon_url: Optional[str] = None
    popularity_score: Optional[int] = None
    version: Optional[str] = None
    author: Optional[str] = None
    tags: Optional[List[str]] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None