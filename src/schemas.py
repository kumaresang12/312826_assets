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
class Pagination(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    page: int
    page_size: int
    total_items: int
    total_pages: int


# User schemas
class UserProfile(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_name: str
    email: str
    role: str
    avatar_url: Optional[str] = None


# Client schemas
class ClientBase(BaseModel):
    client_name: str


class ClientCreate(ClientBase):
    pass


class ClientResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    client_name: str
    project_count: int = 0
    task_count: int = 0
    created_at: datetime
    updated_at: datetime


# Project schemas
class ProjectBase(BaseModel):
    project_name: str
    client_id: str


class ProjectCreate(ProjectBase):
    pass


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    project_name: str
    client_id: str
    client_name: str = ""
    step_count: int = 0
    task_count: int = 0
    created_at: datetime
    updated_at: datetime


class StepResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    step_name: str
    phase_name: str
    project_id: str
    task_count: int = 0
    created_at: datetime
    updated_at: datetime


class ProjectDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    project_name: str
    client_id: str
    client_name: str = ""
    step_count: int = 0
    task_count: int = 0
    steps: List[StepResponse] = []
    created_at: datetime
    updated_at: datetime


# Task schemas
TaskStatus = Literal["Review", "Approval", "Completed", "Input Required"]


class TaskBase(BaseModel):
    task_name: str
    status: TaskStatus
    step_id: str
    assigned_user_id: str


class TaskCreate(TaskBase):
    pass


class TaskStatusUpdate(BaseModel):
    status: TaskStatus


class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_name: str
    status: TaskStatus
    step_id: str
    step_name: str = ""
    phase_name: str = ""
    project_id: str = ""
    project_name: str = ""
    client_id: str = ""
    client_name: str = ""
    assigned_user_id: str
    created_at: datetime
    updated_at: datetime


class TaskRow(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    task_id: str
    task_name: str
    status: TaskStatus
    step_name: str = ""
    phase_name: str = ""
    step_display: str = ""
    project_id: str = ""
    project_name: str = ""
    client_id: str = ""
    client_name: str = ""
    created_at: datetime
    updated_at: datetime


# Worklist schemas
class ProjectWorklist(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    project_id: str
    project_name: str
    step_count: int = 0
    task_count: int = 0
    tasks: List[TaskRow] = []


class ClientWorklist(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    client_id: str
    client_name: str
    project_count: int = 0
    task_count: int = 0
    projects: List[ProjectWorklist] = []


class WorklistSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_tasks: int = 0
    total_clients: int = 0
    tasks_by_status: dict[str, int] = {}


class WorklistResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ClientWorklist] = []
    flat_items: List[TaskRow] = []
    pagination: Pagination
    summary: WorklistSummary


# Filter options
class FilterOptionClient(BaseModel):
    id: str
    name: str


class FilterOptionProject(BaseModel):
    id: str
    name: str
    client_id: str


class FilterOptions(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[FilterOptionClient] = []
    projects: List[FilterOptionProject] = []
    statuses: List[str] = []


# Dashboard schemas
class TaskByClient(BaseModel):
    client_name: str
    task_count: int


class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_tasks: int = 0
    tasks_pending_review: int = 0
    tasks_pending_approval: int = 0
    tasks_input_required: int = 0
    tasks_completed: int = 0
    total_clients: int = 0
    total_projects: int = 0
    tasks_by_client: List[TaskByClient] = []
    recent_completions: int = 0


# Marketplace schemas
MarketplaceCategory = Literal["Templates", "Accelerators", "Components", "Integrations"]


class MarketplaceItemBase(BaseModel):
    name: str
    description: Optional[str] = None
    category: MarketplaceCategory
    tags: List[str] = []
    rating: Optional[float] = None
    download_count: int = 0
    thumbnail_url: Optional[str] = None


class MarketplaceItemCreate(MarketplaceItemBase):
    pass


class MarketplaceItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    category: MarketplaceCategory
    tags: List[str] = []
    rating: Optional[float] = None
    download_count: int = 0
    thumbnail_url: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class MarketplaceItemsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MarketplaceItemResponse] = []
    pagination: Pagination


# Favorite schemas
FavoriteEntityType = Literal["project", "client", "task", "marketplace_item"]


class FavoriteCreate(BaseModel):
    entity_type: FavoriteEntityType
    entity_id: str


class FavoriteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    entity_type: FavoriteEntityType
    entity_id: str
    entity_name: str = ""
    created_at: datetime


class FavoritesResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[FavoriteResponse] = []


# List responses
class ClientsListResponse(BaseModel):
    items: List[ClientResponse] = []


class ProjectsListResponse(BaseModel):
    items: List[ProjectResponse] = []


class StepsListResponse(BaseModel):
    items: List[StepResponse] = []


class RecentTasksResponse(BaseModel):
    items: List[TaskResponse] = []