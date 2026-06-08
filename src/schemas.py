from datetime import datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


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
    client_name: str = Field(max_length=255)
    project_id: str
    project_name: str = Field(max_length=255)
    step_name: str = Field(max_length=255)
    task_type: Literal["Review", "Approval", "Input Required"]
    status: Literal["pending", "completed"] = "pending"
    assigned_at: datetime
    completed_at: Optional[datetime] = None


class TaskResponse(TaskBase):
    id: str
    created_at: datetime
    updated_at: datetime


class TaskStatusUpdate(BaseModel):
    status: Literal["pending", "completed"]


class TaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskResponse]
    page: int
    page_size: int
    total_items: int
    total_pages: int


class ProjectGroup(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    project_id: str
    project_name: str
    step_count: int
    task_count: int
    tasks: List[TaskResponse]


class ClientGroup(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    client_id: str
    client_name: str
    project_count: int
    task_count: int
    projects: List[ProjectGroup]


class GroupedTasksResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[ClientGroup]
    total_tasks: int
    total_clients: int
    page: int
    page_size: int
    total_pages: int


# Client Schemas
class ClientBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=1000)


class ClientCreate(ClientBase):
    pass


class ClientUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=1000)


class ClientResponse(ClientBase):
    id: str
    created_at: datetime
    updated_at: datetime


class ClientListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ClientResponse]
    page: int
    page_size: int
    total_items: int
    total_pages: int


# Project Schemas
class ProjectBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(min_length=1, max_length=255)
    client_id: str
    client_name: str = Field(max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    status: Literal["active", "archived"] = "active"
    is_favorite: bool = False


class ProjectCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(min_length=1, max_length=255)
    client_id: str
    description: Optional[str] = Field(default=None, max_length=2000)


class ProjectUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    status: Optional[Literal["active", "archived"]] = None


class ProjectResponse(ProjectBase):
    id: str
    task_count: int = 0
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProjectResponse]
    page: int
    page_size: int
    total_items: int
    total_pages: int


class FavoriteToggle(BaseModel):
    is_favorite: bool


class ArchiveToggle(BaseModel):
    archived: bool


# Marketplace Schemas
class MarketplaceItemBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    category: str = Field(min_length=1, max_length=100)
    tags: List[str] = Field(default_factory=list)
    icon_url: Optional[str] = Field(default=None, max_length=500)
    is_favorite: bool = False


class MarketplaceItemCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    category: str = Field(min_length=1, max_length=100)
    tags: List[str] = Field(default_factory=list)
    icon_url: Optional[str] = Field(default=None, max_length=500)


class MarketplaceItemUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    category: Optional[str] = Field(default=None, min_length=1, max_length=100)
    tags: Optional[List[str]] = None
    icon_url: Optional[str] = Field(default=None, max_length=500)


class MarketplaceItemResponse(MarketplaceItemBase):
    id: str
    created_at: datetime
    updated_at: datetime


class MarketplaceListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MarketplaceItemResponse]
    page: int
    page_size: int
    total_items: int
    total_pages: int


class MarketplaceCategoriesResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    categories: List[str]


# Favorites Schemas
class FavoriteItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    item_type: Literal["project", "marketplace_item"]
    item_id: str
    item_name: str
    item_description: Optional[str] = None
    favorited_at: datetime


class FavoritesListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[FavoriteItem]
    page: int
    page_size: int
    total_items: int
    total_pages: int


# Dashboard Schemas
class TasksByClient(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    client_name: str
    task_count: int


class TasksByType(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    Review: int = 0
    Approval: int = 0
    Input_Required: int = Field(default=0, alias="Input Required")


class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)
    pending_tasks: int
    completed_tasks_today: int
    total_tasks: int
    active_projects: int
    tasks_by_type: dict[str, int]
    tasks_by_client: List[TasksByClient]


# Activity Schemas
class ActivityItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    activity_type: Literal["task_completed", "task_assigned", "project_created", "project_archived"]
    description: str
    entity_type: Literal["task", "project"]
    entity_id: str
    entity_name: str
    timestamp: datetime


class RecentActivityResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ActivityItem]


# Archive Schemas
class ArchivedItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    item_type: Literal["project", "task"]
    name: str
    description: Optional[str] = None
    client_name: Optional[str] = None
    archived_at: datetime


class ArchivesListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ArchivedItem]
    page: int
    page_size: int
    total_items: int
    total_pages: int