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


# Filter Option
class FilterOption(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str


# Task Schemas
class TaskBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    client_id: str
    client_name: str
    project_id: str
    project_name: str
    step_id: str
    step_name: str
    task_type: Literal["Review", "Approval", "Input Required"]
    status: Literal["pending", "completed"]


class TaskResponse(TaskBase):
    id: str
    assigned_at: datetime
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class TaskStatusUpdate(BaseModel):
    status: Literal["pending", "completed"]


class TaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskResponse]
    pagination: Pagination


class ProjectTaskGroup(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    project_id: str
    project_name: str
    step_count: int = Field(ge=0)
    task_count: int = Field(ge=0)
    tasks: List[TaskResponse]


class ClientTaskGroup(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    client_id: str
    client_name: str
    project_count: int = Field(ge=0)
    task_count: int = Field(ge=0)
    projects: List[ProjectTaskGroup]


class GroupedTasksResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[ClientTaskGroup]
    total_tasks: int = Field(ge=0)
    total_clients: int = Field(ge=0)
    pagination: Pagination


class TaskFilterOptions(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[FilterOption]
    projects: List[FilterOption]
    task_types: List[Literal["Review", "Approval", "Input Required"]]


# Client Schemas
class ClientBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=255)
    description: Optional[str] = Field(default=None, max_length=1000)


class ClientResponse(ClientBase):
    id: str
    project_count: int = Field(ge=0, default=0)
    created_at: datetime
    updated_at: datetime


class ClientListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ClientResponse]
    pagination: Pagination


# Project Schemas
class ProjectBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)


class ProjectCreate(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    client_id: str


class ProjectUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    status: Optional[Literal["active", "completed", "on_hold", "archived"]] = None


class ProjectResponse(ProjectBase):
    id: str
    client_id: str
    client_name: str
    status: Literal["active", "completed", "on_hold", "archived"]
    is_favorite: bool
    task_count: int = Field(ge=0, default=0)
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProjectResponse]
    pagination: Pagination


# Dashboard Schemas
class TasksByType(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    Review: int = Field(ge=0, default=0)
    Approval: int = Field(ge=0, default=0)
    Input_Required: int = Field(ge=0, default=0, alias="Input Required")


class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)
    pending_tasks: int = Field(ge=0)
    completed_tasks_today: int = Field(ge=0)
    active_projects: int = Field(ge=0)
    total_clients: int = Field(ge=0)
    tasks_by_type: Optional[dict[str, int]] = None


# Activity Schemas
class ActivityBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    activity_type: Literal["task_completed", "task_assigned", "project_created", "chat_started"]
    description: str = Field(max_length=500)
    entity_type: Optional[Literal["task", "project", "chat"]] = None
    entity_id: Optional[str] = None


class ActivityResponse(ActivityBase):
    id: str
    timestamp: datetime


class ActivityListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ActivityResponse]


# Marketplace Schemas
class MarketplaceItemBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=255)
    category: Literal["ai_starter", "template", "tool", "accelerator"]
    description: str = Field(max_length=2000)
    short_description: Optional[str] = Field(default=None, max_length=255)
    icon_url: Optional[str] = Field(default=None, max_length=500)
    popularity_score: int = Field(ge=0, default=0)


class MarketplaceItemResponse(MarketplaceItemBase):
    id: str
    is_favorite: bool = False
    created_at: datetime
    updated_at: datetime


class MarketplaceItemListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MarketplaceItemResponse]
    pagination: Pagination


# Favorite Schemas
class FavoriteBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    item_type: Literal["project", "marketplace_item"]
    item_id: str
    item_name: str


class FavoriteResponse(FavoriteBase):
    id: str
    created_at: datetime


class FavoriteListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[FavoriteResponse]
    pagination: Pagination


# Chat Schemas
class ChatBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(max_length=255)
    project_id: Optional[str] = None
    project_name: Optional[str] = None
    is_archived: bool = False


class ChatCreate(BaseModel):
    title: str = Field(min_length=1, max_length=255)
    project_id: Optional[str] = None


class ChatResponse(ChatBase):
    id: str
    message_count: int = Field(ge=0, default=0)
    last_message_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class ChatListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ChatResponse]
    pagination: Pagination


# User Schemas
class UserProfile(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str = Field(max_length=255)
    email: Optional[str] = Field(default=None, max_length=255)
    role: str = Field(max_length=100)
    avatar_url: Optional[str] = Field(default=None, max_length=500)