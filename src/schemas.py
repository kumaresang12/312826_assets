from datetime import datetime
from typing import Optional, List, Literal, Any, Dict
from pydantic import BaseModel, Field, ConfigDict


# ────────────────────────────────────────────────────────────
# Common
# ────────────────────────────────────────────────────────────
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[Dict[str, Any]] = None


class Pagination(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    page: int
    page_size: int
    total_items: int
    total_pages: int


# ────────────────────────────────────────────────────────────
# Client
# ────────────────────────────────────────────────────────────
class ClientResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    project_count: Optional[int] = 0
    task_count: Optional[int] = 0
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


# ────────────────────────────────────────────────────────────
# Project
# ────────────────────────────────────────────────────────────
class ProjectCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(min_length=1, max_length=200)
    client_id: str


class ProjectUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, min_length=1, max_length=200)
    client_id: Optional[str] = None


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    client_id: str
    client_name: Optional[str] = None
    step_count: Optional[int] = 0
    task_count: Optional[int] = 0
    is_deleted: Optional[bool] = False
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


class PaginatedProjects(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProjectResponse]
    pagination: Pagination


# ────────────────────────────────────────────────────────────
# Step
# ────────────────────────────────────────────────────────────
class StepResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    project_id: str
    journey_id: Optional[str] = None
    is_deleted: Optional[bool] = False
    created_at: Optional[datetime] = None


# ────────────────────────────────────────────────────────────
# WorklistTask
# ────────────────────────────────────────────────────────────
TaskTypeLiteral = Literal["Review", "Approval", "Input Required"]
TaskStatusLiteral = Literal["Pending", "Completed"]


class WorklistTaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    client_id: str
    client_name: str
    project_id: str
    project_name: str
    step_id: str
    step_name: str
    journey_id: Optional[str] = None
    task_type: TaskTypeLiteral
    status: TaskStatusLiteral
    assigned_to_user_id: Optional[str] = None
    assigned_at: datetime
    completed_at: Optional[datetime] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


class PaginatedWorklistTasks(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[WorklistTaskResponse]
    pagination: Pagination


class WorklistTaskStatusUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: TaskStatusLiteral


# ────────────────────────────────────────────────────────────
# Grouped Worklist
# ────────────────────────────────────────────────────────────
class GroupedProject(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    project_id: str
    project_name: str
    step_count: int
    task_count: int
    tasks: List[WorklistTaskResponse]


class GroupedClient(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    client_id: str
    client_name: str
    project_count: int
    task_count: int
    projects: List[GroupedProject]


class GroupedWorklistResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_tasks: int
    total_clients: int
    pagination: Pagination
    clients: List[GroupedClient]


# ────────────────────────────────────────────────────────────
# Filter Options
# ────────────────────────────────────────────────────────────
class FilterClientOption(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    count: int


class FilterProjectOption(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    count: int


class FilterTaskTypeOption(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    value: TaskTypeLiteral
    count: int


class WorklistFilterOptions(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[FilterClientOption]
    projects: List[FilterProjectOption]
    task_types: List[FilterTaskTypeOption]


# ────────────────────────────────────────────────────────────
# Dashboard
# ────────────────────────────────────────────────────────────
class TasksByType(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    Review: int = Field(default=0)
    Approval: int = Field(default=0)
    Input_Required: int = Field(default=0, alias="Input Required")

    model_config = ConfigDict(populate_by_name=True, from_attributes=True)


class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_tasks: int
    pending_tasks: int
    completed_tasks: int
    distinct_clients: int
    distinct_projects: int
    tasks_by_type: Dict[str, int]


# ────────────────────────────────────────────────────────────
# Marketplace
# ────────────────────────────────────────────────────────────
MarketplaceCategoryLiteral = Literal["Agent", "Prompt", "Template", "Dataset"]


class MarketplaceItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    category: MarketplaceCategoryLiteral
    description: str
    publisher: Optional[str] = None
    rating: Optional[float] = 0.0
    usage_count: Optional[int] = 0
    created_at: Optional[datetime] = None


class PaginatedMarketplaceItems(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MarketplaceItemResponse]
    pagination: Pagination


# ────────────────────────────────────────────────────────────
# Favorite
# ────────────────────────────────────────────────────────────
FavoriteTypeLiteral = Literal["project", "marketplace_item", "task"]


class FavoriteCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    type: FavoriteTypeLiteral
    target_id: str


class FavoriteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    type: FavoriteTypeLiteral
    target_id: str
    label: str
    created_at: Optional[datetime] = None


# ────────────────────────────────────────────────────────────
# Notification
# ────────────────────────────────────────────────────────────
NotificationTypeLiteral = Literal["task_assigned", "task_completed", "system"]


class NotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    message: str
    read: bool
    type: Optional[NotificationTypeLiteral] = None
    link_url: Optional[str] = None
    created_at: datetime


class NotificationList(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[NotificationResponse]
    unread_count: int


class NotificationReadUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    read: bool


# ────────────────────────────────────────────────────────────
# Global Search
# ────────────────────────────────────────────────────────────
class GlobalSearchResults(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    query: str
    tasks: List[WorklistTaskResponse]
    projects: List[ProjectResponse]
    clients: List[ClientResponse]


# ────────────────────────────────────────────────────────────
# User Preferences
# ────────────────────────────────────────────────────────────
ThemeLiteral = Literal["light", "dark"]


class UserPreferences(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    theme: ThemeLiteral
    results_per_page: int = Field(ge=5, le=100)


class UserPreferencesUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    theme: Optional[ThemeLiteral] = None
    results_per_page: Optional[int] = Field(default=None, ge=5, le=100)


# ────────────────────────────────────────────────────────────
# Chat
# ────────────────────────────────────────────────────────────
class ChatCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(min_length=1, max_length=200)


class ChatResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    last_message_at: Optional[datetime] = None
    created_at: datetime