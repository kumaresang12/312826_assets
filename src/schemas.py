from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict, EmailStr


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Project Schemas
class ProjectBase(BaseModel):
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    status: Literal["active", "completed", "on_hold", "archived"] = "active"
    due_date: Optional[date] = None


class ProjectCreate(ProjectBase):
    pass


class ProjectUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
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
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    items: List[ProjectResponse]
    total: int
    page: int
    page_size: int


# Task Schemas
class TaskBase(BaseModel):
    title: str = Field(..., max_length=300)
    description: Optional[str] = Field(default=None, max_length=5000)
    status: Literal["todo", "in_progress", "in_review", "done"] = "todo"
    priority: Literal["low", "medium", "high", "urgent"] = "medium"
    due_date: Optional[date] = None


class TaskCreate(TaskBase):
    project_id: str
    assignee_id: Optional[str] = None


class TaskUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=300)
    description: Optional[str] = Field(default=None, max_length=5000)
    assignee_id: Optional[str] = None
    status: Optional[Literal["todo", "in_progress", "in_review", "done"]] = None
    priority: Optional[Literal["low", "medium", "high", "urgent"]] = None
    due_date: Optional[date] = None


class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    task_number: str
    title: str
    description: Optional[str] = None
    project_id: str
    project_name: str
    assignee_id: Optional[str] = None
    assignee_name: Optional[str] = None
    status: Literal["todo", "in_progress", "in_review", "done"]
    priority: Literal["low", "medium", "high", "urgent"]
    due_date: Optional[date] = None
    is_overdue: bool = False
    created_at: datetime
    updated_at: datetime


class TaskListResponse(BaseModel):
    items: List[TaskResponse]
    total: int
    page: int
    page_size: int


# TeamMember Schemas
class TeamMemberBase(BaseModel):
    name: str = Field(..., max_length=150)
    email: str = Field(..., max_length=255)
    role: Literal["admin", "manager", "developer", "designer", "qa"]
    avatar_url: Optional[str] = Field(default=None, max_length=500)


class TeamMemberCreate(TeamMemberBase):
    pass


class TeamMemberUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=150)
    email: Optional[str] = Field(default=None, max_length=255)
    role: Optional[Literal["admin", "manager", "developer", "designer", "qa"]] = None
    avatar_url: Optional[str] = Field(default=None, max_length=500)


class TeamMemberResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    name: str
    email: str
    role: Literal["admin", "manager", "developer", "designer", "qa"]
    avatar_url: Optional[str] = None
    assigned_task_count: int = 0
    created_at: datetime
    updated_at: datetime


class TeamMemberListResponse(BaseModel):
    items: List[TeamMemberResponse]
    total: int
    page: int
    page_size: int


# Dashboard Schemas
class TasksByStatus(BaseModel):
    todo: int = 0
    in_progress: int = 0
    in_review: int = 0
    done: int = 0


class DashboardSummary(BaseModel):
    total_projects: int = 0
    active_projects: int = 0
    total_tasks: int = 0
    tasks_by_status: TasksByStatus
    overdue_tasks: int = 0
    total_team_members: int = 0
    recent_tasks: List[TaskResponse] = []