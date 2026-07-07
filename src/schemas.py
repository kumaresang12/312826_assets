from datetime import datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, ConfigDict, Field


# Enums
TaskStatusEnum = Literal["Review", "Completed", "Input Required", "Approval"]
MarketplaceCategoryEnum = Literal["Template", "Tool", "Accelerator", "Integration"]
FavoriteTypeEnum = Literal["project", "client", "marketplace_item"]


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


# User Schemas
class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    role: str
    avatar_url: Optional[str] = None
    email: Optional[str] = None


# Client Schemas
class ClientResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    project_count: int
    task_count: int
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


class ClientDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    project_count: int
    task_count: int
    projects: List["ProjectResponse"]
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


# Project Schemas
class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    client_id: str
    client_name: str
    step_count: int
    task_count: int
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


class ProjectDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    client_id: str
    client_name: str
    step_count: int
    task_count: int
    steps: List["StepWithTasksResponse"]
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


# Step Schemas
class StepResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    phase_description: Optional[str] = None
    project_id: str
    project_name: str
    task_count: int
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


class StepWithTasksResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    phase_description: Optional[str] = None
    project_id: str
    task_count: int
    tasks: List["TaskResponse"]


# Task Schemas
class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    step_id: str
    step_name: str
    project_id: str
    project_name: str
    client_id: str
    client_name: str
    status: TaskStatusEnum
    assigned_user_id: str
    can_complete: Optional[bool] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


class TaskDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    step_id: str
    step_name: str
    project_id: str
    project_name: str
    client_id: str
    client_name: str
    status: TaskStatusEnum
    assigned_user_id: str
    assigned_user: UserResponse
    can_complete: Optional[bool] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


class TaskStatusUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: TaskStatusEnum


class TaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskResponse]
    pagination: PaginationInfo


class TaskExportItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    task_name: str
    step_name: str
    project_name: str
    client_name: str
    status: str


# Worklist Schemas
class WorklistSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_tasks: int
    total_clients: int
    total_projects: Optional[int] = None
    tasks_by_status: dict[str, int]


class WorklistProjectItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    project: ProjectResponse
    steps: List[StepWithTasksResponse]
    is_expanded: bool = False


class WorklistClientItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    client: ClientResponse
    projects: List[WorklistProjectItem]
    is_expanded: bool = False


class WorklistResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[WorklistClientItem]
    flat_items: Optional[List[TaskResponse]] = None
    pagination: PaginationInfo
    summary: WorklistSummary


# Filter Options
class FilterOptionClient(BaseModel):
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
    clients: List[FilterOptionClient]
    projects: List[FilterOptionProject]
    steps: List[FilterOptionStep]
    statuses: List[TaskStatusEnum]


# Dashboard Schemas
class TaskByClient(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    client_name: str
    task_count: int


class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_tasks: int
    total_clients: int
    total_projects: int
    tasks_by_status: dict[str, int]
    tasks_by_client: List[TaskByClient]
    completion_rate: Optional[float] = None


# Marketplace Schemas
class MarketplaceItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    category: MarketplaceCategoryEnum
    description: str
    icon_url: Optional[str] = None
    is_favorited: bool = False
    created_at: Optional[datetime] = None


class MarketplaceItemDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    category: MarketplaceCategoryEnum
    description: str
    long_description: Optional[str] = None
    icon_url: Optional[str] = None
    documentation_url: Optional[str] = None
    is_favorited: bool = False
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


class MarketplaceListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MarketplaceItemResponse]
    pagination: PaginationInfo


# Favorite Schemas
class FavoriteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    item_type: FavoriteTypeEnum
    item_id: str
    item_name: str
    created_at: Optional[datetime] = None


class FavoriteCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    item_type: FavoriteTypeEnum
    item_id: str


# Update forward references
ClientDetailResponse.model_rebuild()
ProjectDetailResponse.model_rebuild()
StepWithTasksResponse.model_rebuild()
WorklistProjectItem.model_rebuild()
WorklistClientItem.model_rebuild()