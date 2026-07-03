from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict, EmailStr


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Project Schemas
class ProjectBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = Field(default=None, max_length=1000)
    status: Literal["active", "archived", "on_hold"] = "active"
    color: str = Field(default="#3B82F6", max_length=7, pattern=r"^#[0-9A-Fa-f]{6}$")


class ProjectCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = Field(default=None, max_length=1000)
    status: Literal["active", "archived", "on_hold"] = "active"
    color: str = Field(default="#3B82F6", max_length=7, pattern=r"^#[0-9A-Fa-f]{6}$")


class ProjectUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    description: Optional[str] = Field(default=None, max_length=1000)
    status: Optional[Literal["active", "archived", "on_hold"]] = None
    color: Optional[str] = Field(default=None, max_length=7, pattern=r"^#[0-9A-Fa-f]{6}$")


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    status: Literal["active", "archived", "on_hold"]
    color: str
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
    title: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = Field(default=None, max_length=5000)
    status: Literal["todo", "in_progress", "in_review", "done"] = "todo"
    priority: Literal["low", "medium", "high", "urgent"] = "medium"
    due_date: Optional[date] = None
    project_id: str
    assignee_id: Optional[str] = None


class TaskCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = Field(default=None, max_length=5000)
    status: Literal["todo", "in_progress", "in_review", "done"] = "todo"
    priority: Literal["low", "medium", "high", "urgent"] = "medium"
    due_date: Optional[date] = None
    project_id: str
    assignee_id: Optional[str] = None


class TaskUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, min_length=1, max_length=200)
    description: Optional[str] = Field(default=None, max_length=5000)
    status: Optional[Literal["todo", "in_progress", "in_review", "done"]] = None
    priority: Optional[Literal["low", "medium", "high", "urgent"]] = None
    due_date: Optional[date] = None
    project_id: Optional[str] = None
    assignee_id: Optional[str] = None


class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_number: str
    title: str
    description: Optional[str] = None
    status: Literal["todo", "in_progress", "in_review", "done"]
    priority: Literal["low", "medium", "high", "urgent"]
    due_date: Optional[date] = None
    is_overdue: bool = False
    project_id: str
    project_name: str
    assignee_id: Optional[str] = None
    assignee_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class TaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Team Member Schemas
class TeamMemberBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=100)
    email: EmailStr = Field(..., max_length=255)
    role: Literal["admin", "manager", "developer", "designer", "viewer"]
    avatar_url: Optional[str] = Field(default=None, max_length=500)
    is_active: bool = True


class TeamMemberCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=100)
    email: EmailStr = Field(..., max_length=255)
    role: Literal["admin", "manager", "developer", "designer", "viewer"]
    avatar_url: Optional[str] = Field(default=None, max_length=500)
    is_active: bool = True


class TeamMemberUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    email: Optional[EmailStr] = Field(default=None, max_length=255)
    role: Optional[Literal["admin", "manager", "developer", "designer", "viewer"]] = None
    avatar_url: Optional[str] = Field(default=None, max_length=500)
    is_active: Optional[bool] = None


class TeamMemberResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    role: Literal["admin", "manager", "developer", "designer", "viewer"]
    avatar_url: Optional[str] = None
    is_active: bool
    assigned_task_count: int = 0
    created_at: datetime
    updated_at: datetime


class TeamMemberListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TeamMemberResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Stats Schema
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_projects: int
    active_projects: int
    total_tasks: int
    tasks_todo: int
    tasks_in_progress: int
    tasks_in_review: int
    tasks_done: int
    overdue_tasks: int
    total_team_members: int
    active_team_members: int