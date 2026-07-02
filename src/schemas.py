from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Project Schemas
class ProjectBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    status: Literal["active", "completed", "on_hold", "archived"] = "active"
    due_date: Optional[date] = None


class ProjectCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    status: Literal["active", "completed", "on_hold", "archived"] = "active"
    due_date: Optional[date] = None


class ProjectUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, min_length=1, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    status: Optional[Literal["active", "completed", "on_hold", "archived"]] = None
    due_date: Optional[date] = None


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    status: Literal["active", "completed", "on_hold", "archived"]
    due_date: Optional[date] = None
    task_count: int = 0
    completed_task_count: int = 0
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProjectResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Task Schemas
class TaskBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(..., min_length=1, max_length=300)
    description: Optional[str] = Field(default=None, max_length=5000)
    status: Literal["todo", "in_progress", "completed", "cancelled"] = "todo"
    priority: Literal["low", "medium", "high", "urgent"] = "medium"
    project_id: Optional[str] = None
    due_date: Optional[date] = None


class TaskCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(..., min_length=1, max_length=300)
    description: Optional[str] = Field(default=None, max_length=5000)
    status: Literal["todo", "in_progress", "completed", "cancelled"] = "todo"
    priority: Literal["low", "medium", "high", "urgent"] = "medium"
    project_id: Optional[str] = None
    due_date: Optional[date] = None


class TaskUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, min_length=1, max_length=300)
    description: Optional[str] = Field(default=None, max_length=5000)
    status: Optional[Literal["todo", "in_progress", "completed", "cancelled"]] = None
    priority: Optional[Literal["low", "medium", "high", "urgent"]] = None
    project_id: Optional[str] = None
    due_date: Optional[date] = None


class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    description: Optional[str] = None
    status: Literal["todo", "in_progress", "completed", "cancelled"]
    priority: Literal["low", "medium", "high", "urgent"]
    project_id: Optional[str] = None
    project_name: Optional[str] = None
    due_date: Optional[date] = None
    is_overdue: bool = False
    created_at: datetime
    updated_at: datetime


class TaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class TasksByStatus(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    todo: int = 0
    in_progress: int = 0
    completed: int = 0
    cancelled: int = 0


class TasksByPriority(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    low: int = 0
    medium: int = 0
    high: int = 0
    urgent: int = 0


class ProjectsByStatus(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    active: int = 0
    completed: int = 0
    on_hold: int = 0
    archived: int = 0


class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_tasks: int
    tasks_by_status: TasksByStatus
    tasks_by_priority: TasksByPriority
    total_projects: int
    projects_by_status: ProjectsByStatus
    overdue_tasks: int