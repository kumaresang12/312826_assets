from datetime import datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


# ─────────────────────────────────────────────────────────────
# Common
# ─────────────────────────────────────────────────────────────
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


# ─────────────────────────────────────────────────────────────
# Client
# ─────────────────────────────────────────────────────────────
class Client(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str = Field(max_length=200)
    created_at: datetime
    updated_at: datetime


# ─────────────────────────────────────────────────────────────
# Project
# ─────────────────────────────────────────────────────────────
class ProjectBase(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)


class ProjectCreate(ProjectBase):
    client_id: str


class ProjectUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)


class Project(ProjectBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    client_id: str
    client_name: str
    is_deleted: bool = False
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[Project]
    pagination: Pagination


# ─────────────────────────────────────────────────────────────
# Worklist Task
# ─────────────────────────────────────────────────────────────
class WorklistTask(BaseModel):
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
    task_type: Literal["Review", "Approval", "Input Required"]
    status: Literal["Pending", "Completed"]
    assigned_at: datetime
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class WorklistTaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[WorklistTask]
    pagination: Pagination


class WorklistTaskStatusUpdate(BaseModel):
    status: Literal["Pending", "Completed"]


class WorklistGroupedProject(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    project_id: str
    project_name: str
    step_count: int
    task_count: int
    tasks: List[WorklistTask]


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
    pagination: Pagination


# ─────────────────────────────────────────────────────────────
# Dashboard
# ─────────────────────────────────────────────────────────────
class DashboardTasksByType(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    review: int
    approval: int
    input_required: int


class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    open_tasks: int
    completed_today: int
    pending_approvals: int
    active_projects: int
    tasks_by_type: DashboardTasksByType


# ─────────────────────────────────────────────────────────────
# Marketplace
# ─────────────────────────────────────────────────────────────
class MarketplaceItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str = Field(max_length=200)
    category: Literal["Starter", "Agent", "Template", "Prompt"]
    description: str = Field(max_length=2000)
    icon: Optional[str] = Field(default=None, max_length=100)
    popularity: int = 0
    created_at: datetime
    updated_at: datetime


class MarketplaceListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MarketplaceItem]
    pagination: Pagination


# ─────────────────────────────────────────────────────────────
# Favorite
# ─────────────────────────────────────────────────────────────
class FavoriteCreate(BaseModel):
    entity_type: Literal["project", "task", "marketplace_item", "chat"]
    entity_id: str
    label: str = Field(min_length=1, max_length=200)


class Favorite(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    entity_type: Literal["project", "task", "marketplace_item", "chat"]
    entity_id: str
    label: str
    created_at: datetime


class FavoriteListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[Favorite]
    pagination: Pagination


# ─────────────────────────────────────────────────────────────
# Notification
# ─────────────────────────────────────────────────────────────
class Notification(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str = Field(max_length=200)
    message: str = Field(max_length=1000)
    type: Literal["info", "success", "warning", "error"] = "info"
    is_read: bool = False
    link: Optional[str] = Field(default=None, max_length=500)
    created_at: datetime


class NotificationReadUpdate(BaseModel):
    is_read: bool


class NotificationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[Notification]
    unread_count: int
    pagination: Pagination


# ─────────────────────────────────────────────────────────────
# Chat
# ─────────────────────────────────────────────────────────────
class ChatCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    initial_message: Optional[str] = Field(default=None, max_length=4000)


class Chat(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    preview: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ChatListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[Chat]
    pagination: Pagination