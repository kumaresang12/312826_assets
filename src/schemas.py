from datetime import datetime
from typing import Any, List, Literal, Optional

from pydantic import BaseModel, ConfigDict, Field


# ---------------------------------------------------------------------------
# Common
# ---------------------------------------------------------------------------
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


class Pagination(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    page: int
    page_size: int
    total_items: int
    total_pages: int


# ---------------------------------------------------------------------------
# Client
# ---------------------------------------------------------------------------
class ClientResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    project_count: int = 0
    task_count: int = 0
    created_at: datetime


# ---------------------------------------------------------------------------
# Project
# ---------------------------------------------------------------------------
class ProjectBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(min_length=1, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)


class ProjectCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(min_length=1, max_length=200)
    client_id: str
    description: Optional[str] = Field(default=None, max_length=1000)


class ProjectUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, min_length=1, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    client_id: str
    client_name: Optional[str] = None
    description: Optional[str] = None
    step_count: int = 0
    task_count: int = 0
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProjectResponse]
    pagination: Pagination


# ---------------------------------------------------------------------------
# Step
# ---------------------------------------------------------------------------
class StepResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    project_id: str
    project_name: Optional[str] = None
    is_deleted: bool = False


# ---------------------------------------------------------------------------
# Worklist Task
# ---------------------------------------------------------------------------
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
    task_type: TaskTypeLiteral
    status: TaskStatusLiteral
    assigned_to_user_id: Optional[str] = None
    assigned_at: datetime
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class WorklistTaskStatusUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: TaskStatusLiteral


class WorklistGroupProject(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    project_id: str
    project_name: str
    step_count: int
    task_count: int
    task_ids: List[str]


class WorklistGroup(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    client_id: str
    client_name: str
    project_count: int
    task_count: int
    projects: List[WorklistGroupProject]


class WorklistTaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[WorklistTaskResponse]
    pagination: Pagination
    groups: Optional[List[WorklistGroup]] = None


# ---------------------------------------------------------------------------
# Dashboard
# ---------------------------------------------------------------------------
class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    pending_tasks: int
    completed_tasks: int
    active_projects: int
    active_clients: int
    tasks_by_type: Optional[dict[str, int]] = None


# ---------------------------------------------------------------------------
# Marketplace
# ---------------------------------------------------------------------------
MarketplaceCategoryLiteral = Literal["Agent", "Starter", "Template", "Tool"]


class MarketplaceItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    category: MarketplaceCategoryLiteral
    icon: Optional[str] = None
    created_at: datetime


class MarketplaceListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MarketplaceItemResponse]
    pagination: Pagination


# ---------------------------------------------------------------------------
# Favorite
# ---------------------------------------------------------------------------
FavoriteEntityTypeLiteral = Literal["project", "task", "marketplace_item", "chat"]


class FavoriteCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    entity_type: FavoriteEntityTypeLiteral
    entity_id: str
    label: str = Field(min_length=1, max_length=200)


class FavoriteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    entity_type: FavoriteEntityTypeLiteral
    entity_id: str
    label: str
    created_at: datetime


class FavoriteListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[FavoriteResponse]
    pagination: Pagination


# ---------------------------------------------------------------------------
# Chat
# ---------------------------------------------------------------------------
class ChatCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(min_length=1, max_length=200)


class ChatUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, min_length=1, max_length=200)
    archived: Optional[bool] = None


class ChatResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    archived: bool
    last_message_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class ChatListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ChatResponse]
    pagination: Pagination


# ---------------------------------------------------------------------------
# Notification
# ---------------------------------------------------------------------------
class NotificationReadRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    read: bool


class NotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    message: str
    read: bool
    created_at: datetime


class NotificationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[NotificationResponse]
    pagination: Pagination
    unread_count: int


# ---------------------------------------------------------------------------
# Health
# ---------------------------------------------------------------------------
class HealthResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: str