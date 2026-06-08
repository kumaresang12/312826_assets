from datetime import datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


# Pagination
class Pagination(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    page: int = Field(ge=1)
    page_size: int = Field(ge=1)
    total_items: int = Field(ge=0)
    total_pages: int = Field(ge=0)


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Task Schemas
class TaskBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    client_id: str
    client_name: str = Field(max_length=200)
    project_id: str
    project_name: str = Field(max_length=200)
    step_id: str
    step_name: str = Field(max_length=200)
    task_type: Literal["Review", "Approval", "Input Required"]
    is_completed: bool = False
    assigned_at: datetime
    completed_at: Optional[datetime] = None


class TaskResponse(TaskBase):
    id: str
    created_at: datetime
    updated_at: datetime


class TaskCompleteRequest(BaseModel):
    is_completed: bool


class TaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskResponse]
    pagination: Pagination


class FilterOptionClient(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str = Field(max_length=200)


class FilterOptionProject(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str = Field(max_length=200)
    client_id: str


class TaskFilterOptions(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[FilterOptionClient]
    projects: List[FilterOptionProject]
    task_types: List[Literal["Review", "Approval", "Input Required"]]


# Client Schemas
class ClientBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=200, min_length=1)
    description: Optional[str] = Field(default=None, max_length=1000)


class ClientCreate(ClientBase):
    pass


class ClientUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=200, min_length=1)
    description: Optional[str] = Field(default=None, max_length=1000)


class ClientResponse(ClientBase):
    id: str
    project_count: int = Field(ge=0)
    task_count: int = Field(ge=0)
    created_at: datetime
    updated_at: datetime


class ClientListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ClientResponse]
    pagination: Pagination


# Project Schemas
class ProjectBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    client_id: str
    name: str = Field(max_length=200, min_length=1)
    description: Optional[str] = Field(default=None, max_length=2000)
    status: Literal["Active", "Completed", "On Hold", "Archived"] = "Active"
    is_favorite: bool = False


class ProjectCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    client_id: str
    name: str = Field(max_length=200, min_length=1)
    description: Optional[str] = Field(default=None, max_length=2000)
    status: Literal["Active", "Completed", "On Hold", "Archived"] = "Active"


class ProjectUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=200, min_length=1)
    description: Optional[str] = Field(default=None, max_length=2000)
    status: Optional[Literal["Active", "Completed", "On Hold", "Archived"]] = None


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    client_id: str
    client_name: str = Field(max_length=200)
    name: str = Field(max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    status: Literal["Active", "Completed", "On Hold", "Archived"]
    task_count: int = Field(ge=0)
    is_favorite: bool
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProjectResponse]
    pagination: Pagination


# Marketplace Schemas
class MarketplaceItemBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    category: Literal["AI Tools", "Templates", "Integrations", "Analytics", "Automation"]
    icon_url: Optional[str] = Field(default=None, max_length=500)
    is_favorite: bool = False


class MarketplaceItemResponse(MarketplaceItemBase):
    id: str
    created_at: datetime
    updated_at: datetime


class MarketplaceItemListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MarketplaceItemResponse]
    pagination: Pagination


class FavoriteToggleRequest(BaseModel):
    is_favorite: bool


# Favorite Schemas
class FavoriteBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    item_id: str
    item_type: Literal["marketplace", "project"]
    item_name: str = Field(max_length=200)
    item_description: Optional[str] = Field(default=None, max_length=500)


class FavoriteResponse(FavoriteBase):
    id: str
    created_at: datetime


class FavoriteListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[FavoriteResponse]
    pagination: Pagination


# Dashboard Schemas
class TaskByType(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    task_type: Literal["Review", "Approval", "Input Required"]
    count: int = Field(ge=0)


class TaskByClient(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    client_id: str
    client_name: str = Field(max_length=200)
    count: int = Field(ge=0)


class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_tasks: int = Field(ge=0)
    pending_tasks: int = Field(ge=0)
    completed_tasks: int = Field(ge=0)
    tasks_by_type: List[TaskByType]
    tasks_by_client: List[TaskByClient]
    recent_completions: int = Field(ge=0)
    active_projects: int = Field(ge=0)


# Notification Schemas
class NotificationBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(max_length=200)
    message: str = Field(max_length=1000)
    notification_type: Literal["task_assigned", "task_completed", "project_update", "system"]
    is_read: bool = False
    related_entity_id: Optional[str] = None
    related_entity_type: Optional[Literal["task", "project", "client"]] = None


class NotificationResponse(NotificationBase):
    id: str
    created_at: datetime


class NotificationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[NotificationResponse]
    pagination: Pagination
    unread_count: int = Field(ge=0)


class MarkAllReadResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    updated_count: int = Field(ge=0)