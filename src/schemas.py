from datetime import datetime
from typing import Optional, List, Any, Literal
from pydantic import BaseModel, Field, ConfigDict


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Pagination
class PaginationMeta(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    page: int
    page_size: int
    total_items: int
    total_pages: int


# Task Status Update
class TaskStatusUpdateRequest(BaseModel):
    status: Literal["pending", "completed"]


# Worklist Task
class WorklistTaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    client_id: str
    client_name: str
    project_id: str
    project_name: str
    journey_id: Optional[str] = None
    journey_name: Optional[str] = None
    step_id: str
    step_name: str
    task_type: Literal["review", "approval", "input_required"]
    status: Literal["pending", "completed"]
    assigned_at: datetime
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class WorklistTaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[WorklistTaskResponse]
    pagination: PaginationMeta


# Grouped Worklist
class WorklistGroupedTaskItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    step_id: str
    step_name: str
    task_type: Literal["review", "approval", "input_required"]
    status: Literal["pending", "completed"]
    assigned_at: datetime


class WorklistGroupedProject(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    project_id: str
    project_name: str
    step_count: int
    task_count: int
    tasks: List[WorklistGroupedTaskItem]


class WorklistGroupedClient(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    client_id: str
    client_name: str
    project_count: int
    task_count: int
    projects: List[WorklistGroupedProject]


class WorklistGroupedResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[WorklistGroupedClient]
    total_tasks: int
    total_clients: int


# Filter Options
class FilterOption(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str


class WorklistFiltersResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[FilterOption]
    projects: List[FilterOption]
    task_types: List[Literal["review", "approval", "input_required"]]


# Client
class ClientCreateRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=1000)
    industry: Optional[str] = Field(None, max_length=100)
    logo_url: Optional[str] = Field(None, max_length=500)


class ClientUpdateRequest(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=1000)
    industry: Optional[str] = Field(None, max_length=100)
    logo_url: Optional[str] = Field(None, max_length=500)


class ClientResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    industry: Optional[str] = None
    logo_url: Optional[str] = None
    project_count: int = 0
    created_at: datetime
    updated_at: datetime


class ClientListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ClientResponse]
    pagination: PaginationMeta


# Project
class ProjectCreateRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    client_id: str
    description: Optional[str] = Field(None, max_length=2000)
    status: Literal["active", "completed", "on_hold", "archived"] = "active"


class ProjectUpdateRequest(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    status: Optional[Literal["active", "completed", "on_hold", "archived"]] = None


class JourneySummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    step_count: int


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    client_id: str
    client_name: str
    description: Optional[str] = None
    status: Literal["active", "completed", "on_hold", "archived"]
    journey_count: int = 0
    task_count: int = 0
    created_at: datetime
    updated_at: datetime


class ProjectDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    client_id: str
    client_name: str
    description: Optional[str] = None
    status: Literal["active", "completed", "on_hold", "archived"]
    journeys: List[JourneySummary]
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProjectResponse]
    pagination: PaginationMeta


# Dashboard
class TasksByType(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    review: int = 0
    approval: int = 0
    input_required: int = 0


class DashboardSummaryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    pending_tasks: int
    completed_tasks_today: int
    completed_tasks_week: int = 0
    active_projects: int
    clients_count: int
    tasks_by_type: Optional[TasksByType] = None


class RecentTasksResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[WorklistTaskResponse]


# Favorites
class FavoriteCreateRequest(BaseModel):
    item_type: Literal["project", "journey", "step"]
    item_id: str


class FavoriteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    item_type: Literal["project", "journey", "step"]
    item_id: str
    item_name: str
    client_name: Optional[str] = None
    project_name: Optional[str] = None
    created_at: datetime


class FavoriteListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[FavoriteResponse]
    pagination: PaginationMeta


# Marketplace
class MarketplaceItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    category: Literal["ai_starter", "template", "accelerator", "integration"]
    short_description: str
    icon_url: Optional[str] = None
    popularity_score: int
    created_at: datetime


class MarketplaceItemDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    category: Literal["ai_starter", "template", "accelerator", "integration"]
    short_description: str
    full_description: str
    icon_url: Optional[str] = None
    documentation_url: Optional[str] = None
    popularity_score: int
    features: List[str] = []
    created_at: datetime
    updated_at: datetime


class MarketplaceItemListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MarketplaceItemResponse]
    pagination: PaginationMeta