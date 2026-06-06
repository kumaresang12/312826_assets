from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime, date

# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# Pagination
class Pagination(BaseModel):
    page: int = Field(ge=1)
    page_size: int = Field(ge=1)
    total_items: int = Field(ge=0)
    total_pages: int = Field(ge=0)

# Task Schemas
class TaskBase(BaseModel):
    client_name: str = Field(max_length=200)
    project_name: str = Field(max_length=200)
    step_name: str = Field(max_length=200)
    task_type: Literal["Review", "Approval", "Input Required"]
    status: Literal["pending", "completed"]
    project_id: str
    step_id: str
    journey_id: Optional[str] = None

class TaskResponse(TaskBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    assigned_at: datetime
    created_at: datetime
    updated_at: datetime

class TaskStatusUpdate(BaseModel):
    status: Literal["pending", "completed"]

class TaskListResponse(BaseModel):
    items: List[TaskResponse]
    pagination: Pagination

# Grouped Task Schemas
class ProjectGroup(BaseModel):
    project_name: str = Field(max_length=200)
    tasks: List[TaskResponse]
    total_tasks: int = Field(ge=0)

class ClientGroup(BaseModel):
    client_name: str = Field(max_length=200)
    projects: List[ProjectGroup]
    total_tasks: int = Field(ge=0)

class GroupedTasksResponse(BaseModel):
    clients: List[ClientGroup]
    total_tasks: int = Field(ge=0)

# Filter Options
class FilterOptions(BaseModel):
    clients: List[str]
    projects: List[str]
    task_types: List[Literal["Review", "Approval", "Input Required"]]

# Project Schemas
class ProjectBase(BaseModel):
    name: str = Field(max_length=200)
    client_name: str = Field(max_length=200)
    description: Optional[str] = Field(None, max_length=1000)
    status: Literal["active", "completed", "on_hold", "archived"]
    start_date: Optional[date] = None
    end_date: Optional[date] = None

class ProjectCreate(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    client_name: str = Field(min_length=1, max_length=200)
    description: Optional[str] = Field(None, max_length=1000)
    status: Literal["active", "completed", "on_hold", "archived"]
    start_date: Optional[date] = None
    end_date: Optional[date] = None

class ProjectUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=200)
    client_name: Optional[str] = Field(None, min_length=1, max_length=200)
    description: Optional[str] = Field(None, max_length=1000)
    status: Optional[Literal["active", "completed", "on_hold", "archived"]] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None

class ProjectResponse(ProjectBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

class ProjectListResponse(BaseModel):
    items: List[ProjectResponse]
    pagination: Pagination

# Dashboard Stats
class DashboardStats(BaseModel):
    total_tasks: int = Field(ge=0)
    pending_tasks: int = Field(ge=0)
    completed_tasks: int = Field(ge=0)
    total_projects: int = Field(ge=0)
    active_projects: int = Field(ge=0)
    tasks_by_type: Optional[dict[str, int]] = None

# Favorite Schemas
class FavoriteBase(BaseModel):
    item_type: Literal["project", "task", "chat"]
    item_id: str
    item_name: str = Field(max_length=200)

class FavoriteCreate(BaseModel):
    item_type: Literal["project", "task", "chat"]
    item_id: str
    item_name: str = Field(min_length=1, max_length=200)

class FavoriteResponse(FavoriteBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime

class FavoriteListResponse(BaseModel):
    items: List[FavoriteResponse]
    pagination: Pagination