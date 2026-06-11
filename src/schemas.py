from datetime import datetime
from typing import Any, List, Literal, Optional

from pydantic import BaseModel, ConfigDict, Field


# ---------- Common ----------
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


# ---------- Client ----------
class Client(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str = Field(max_length=200)
    created_at: Optional[datetime] = None


# ---------- Project ----------
class ProjectBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=200, min_length=1)
    client_id: str
    description: Optional[str] = Field(default=None, max_length=1000)
    status: Literal["Active", "Archived"] = "Active"


class ProjectCreate(ProjectBase):
    pass


class Project(ProjectBase):
    id: str
    client_name: Optional[str] = Field(default=None, max_length=200)
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[Project]
    pagination: Pagination


# ---------- WorklistTask ----------
class WorklistTask(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    client_id: str
    client_name: str = Field(max_length=200)
    project_id: str
    project_name: str = Field(max_length=200)
    step_id: Optional[str] = None
    step_name: str = Field(max_length=200)
    journey_id: Optional[str] = None
    task_type: Literal["Review", "Approval", "Input Required"]
    status: Literal["Pending", "Completed"]
    assigned_at: datetime
    completed_at: Optional[datetime] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


class WorklistTaskStatusUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Literal["Pending", "Completed"]


class WorklistTaskGroupProject(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    project_id: str
    project_name: str
    step_count: int
    task_count: int
    tasks: List[WorklistTask]


class WorklistTaskGroup(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    client_id: str
    client_name: str
    project_count: int
    task_count: int
    projects: List[WorklistTaskGroupProject]


class WorklistTaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    view: Literal["flat", "grouped"]
    items: List[WorklistTask] = []
    groups: Optional[List[WorklistTaskGroup]] = None
    pagination: Pagination


class WorklistSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_tasks: int
    pending_tasks: int
    completed_tasks: int
    clients_count: int


# ---------- MarketplaceItem ----------
class MarketplaceItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str = Field(max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    category: Literal["Agent", "Prompt", "Workflow", "Template"]
    publisher: Optional[str] = Field(default=None, max_length=200)
    rating: Optional[float] = Field(default=None, ge=0, le=5)
    created_at: Optional[datetime] = None


class MarketplaceItemListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MarketplaceItem]
    pagination: Pagination


# ---------- Favorite ----------
class FavoriteCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    target_type: Literal["Project", "MarketplaceItem", "Chat"]
    target_id: str
    label: str = Field(max_length=200, min_length=1)


class Favorite(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    target_type: Literal["Project", "MarketplaceItem", "Chat"]
    target_id: str
    label: str = Field(max_length=200)
    created_at: Optional[datetime] = None


# ---------- Notification ----------
class Notification(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str = Field(max_length=200)
    body: Optional[str] = Field(default=None, max_length=1000)
    is_read: bool = False
    created_at: datetime


class NotificationReadUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    is_read: Optional[bool] = True


# ---------- Chat ----------
class ChatCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(max_length=200, min_length=1)


class Chat(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str = Field(max_length=200)
    created_at: datetime