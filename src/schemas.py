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
    client_name: str = Field(max_length=255)
    project_name: str = Field(max_length=255)
    step_name: str = Field(max_length=255)
    task_type: Literal["Review", "Approval", "Input Required"]
    status: Literal["pending", "completed"] = "pending"
    assigned_at: datetime


class TaskResponse(TaskBase):
    id: str
    created_at: datetime
    updated_at: datetime


class TaskStatusUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Literal["pending", "completed"]


class TaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskResponse]
    pagination: Pagination


# Grouped Tasks Schemas
class ProjectGroup(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    project_name: str = Field(max_length=255)
    step_count: int = Field(ge=0)
    task_count: int = Field(ge=0)
    tasks: List[TaskResponse]


class ClientGroup(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    client_name: str = Field(max_length=255)
    project_count: int = Field(ge=0)
    task_count: int = Field(ge=0)
    projects: List[ProjectGroup]


class GroupedTasksResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[ClientGroup]
    total_tasks: int = Field(ge=0)
    total_clients: int = Field(ge=0)
    pagination: Pagination


# Client Schemas
class ClientBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=255)


class ClientResponse(ClientBase):
    id: str
    created_at: datetime
    updated_at: datetime


class ClientListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ClientResponse]


# Project Schemas
class ProjectBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=255, min_length=1)
    client_id: str
    description: Optional[str] = None
    status: Literal["active", "completed", "archived"] = "active"


class ProjectCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=255, min_length=1)
    client_id: str
    description: Optional[str] = None
    status: Literal["active", "completed", "archived"] = "active"


class ProjectUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=255, min_length=1)
    description: Optional[str] = None
    status: Optional[Literal["active", "completed", "archived"]] = None


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    client_id: str
    client_name: Optional[str] = None
    description: Optional[str] = None
    status: Literal["active", "completed", "archived"]
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProjectResponse]
    pagination: Pagination


# Dashboard Stats Schemas
class TaskTypeCount(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    task_type: Literal["Review", "Approval", "Input Required"]
    count: int = Field(ge=0)


class ClientTaskCount(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    client_name: str = Field(max_length=255)
    count: int = Field(ge=0)


class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_tasks: int = Field(ge=0)
    pending_tasks: int = Field(ge=0)
    completed_tasks: int = Field(ge=0)
    tasks_by_type: List[TaskTypeCount]
    tasks_by_client: List[ClientTaskCount]
    recent_tasks: Optional[List[TaskResponse]] = None


# Marketplace Schemas
class MarketplaceItemBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=255)
    description: Optional[str] = None
    category: str = Field(max_length=100)
    icon_url: Optional[str] = Field(default=None, max_length=500)
    is_featured: bool = False


class MarketplaceItemResponse(MarketplaceItemBase):
    id: str
    created_at: datetime
    updated_at: datetime


class MarketplaceListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MarketplaceItemResponse]
    pagination: Pagination


# Favorite Schemas
class FavoriteBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    item_type: Literal["project", "marketplace_item"]
    item_id: str


class FavoriteCreate(FavoriteBase):
    pass


class FavoriteResponse(FavoriteBase):
    id: str
    item_name: Optional[str] = None
    created_at: datetime


class FavoriteListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[FavoriteResponse]
    pagination: Pagination


# Filter Options Schema
class FilterOptions(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[str]
    projects: List[str]
    task_types: List[Literal["Review", "Approval", "Input Required"]]