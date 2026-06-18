"""Pydantic schemas for request/response validation."""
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


# User Schemas
class UserBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=100)
    email: str = Field(..., max_length=255)
    role: Literal["admin", "manager", "member"]
    status: Literal["active", "inactive", "pending"] = "pending"
    department: Optional[str] = Field(None, max_length=100)
    avatar_url: Optional[str] = Field(None, max_length=500)


class UserCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=100)
    email: str = Field(..., max_length=255)
    role: Literal["admin", "manager", "member"]
    status: Optional[Literal["active", "inactive", "pending"]] = "pending"
    department: Optional[str] = Field(None, max_length=100)
    avatar_url: Optional[str] = Field(None, max_length=500)


class UserUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(None, min_length=1, max_length=100)
    email: Optional[str] = Field(None, max_length=255)
    role: Optional[Literal["admin", "manager", "member"]] = None
    status: Optional[Literal["active", "inactive", "pending"]] = None
    department: Optional[str] = Field(None, max_length=100)
    avatar_url: Optional[str] = Field(None, max_length=500)


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    role: Literal["admin", "manager", "member"]
    status: Literal["active", "inactive", "pending"]
    department: Optional[str] = None
    avatar_url: Optional[str] = None
    created_at: datetime
    updated_at: datetime


# Project Schemas
class ProjectBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=150)
    description: Optional[str] = Field(None, max_length=2000)
    status: Literal["planning", "active", "on_hold", "completed", "cancelled"] = "planning"
    owner_id: str
    start_date: Optional[date] = None
    end_date: Optional[date] = None


class ProjectCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=150)
    description: Optional[str] = Field(None, max_length=2000)
    status: Optional[Literal["planning", "active", "on_hold", "completed", "cancelled"]] = "planning"
    owner_id: str
    start_date: Optional[date] = None
    end_date: Optional[date] = None


class ProjectUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(None, min_length=1, max_length=150)
    description: Optional[str] = Field(None, max_length=2000)
    status: Optional[Literal["planning", "active", "on_hold", "completed", "cancelled"]] = None
    owner_id: Optional[str] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    status: Literal["planning", "active", "on_hold", "completed", "cancelled"]
    owner_id: str
    owner_name: str
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    task_count: int
    created_at: datetime
    updated_at: datetime


# Task Schemas
class TaskBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = Field(None, max_length=5000)
    project_id: str
    assignee_id: Optional[str] = None
    status: Literal["todo", "in_progress", "review", "done"] = "todo"
    priority: Literal["low", "medium", "high", "urgent"] = "medium"
    due_date: Optional[date] = None


class TaskCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = Field(None, max_length=5000)
    project_id: str
    assignee_id: Optional[str] = None
    status: Optional[Literal["todo", "in_progress", "review", "done"]] = "todo"
    priority: Optional[Literal["low", "medium", "high", "urgent"]] = "medium"
    due_date: Optional[date] = None


class TaskUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(None, min_length=1, max_length=200)
    description: Optional[str] = Field(None, max_length=5000)
    project_id: Optional[str] = None
    assignee_id: Optional[str] = None
    status: Optional[Literal["todo", "in_progress", "review", "done"]] = None
    priority: Optional[Literal["low", "medium", "high", "urgent"]] = None
    due_date: Optional[date] = None


class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    description: Optional[str] = None
    project_id: str
    project_name: str
    assignee_id: Optional[str] = None
    assignee_name: Optional[str] = None
    status: Literal["todo", "in_progress", "review", "done"]
    priority: Literal["low", "medium", "high", "urgent"]
    due_date: Optional[date] = None
    is_overdue: bool
    created_at: datetime
    updated_at: datetime


# Pagination Schemas
class UserListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[UserResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProjectResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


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
    review: int = 0
    done: int = 0


class TasksByPriority(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    low: int = 0
    medium: int = 0
    high: int = 0
    urgent: int = 0


class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_users: int
    total_projects: int
    total_tasks: int
    active_projects: int
    overdue_tasks: int
    tasks_by_status: TasksByStatus
    tasks_by_priority: TasksByPriority