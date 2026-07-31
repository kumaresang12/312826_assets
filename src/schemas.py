"""Pydantic schemas for request/response validation."""
from datetime import datetime, date
from typing import Optional, List, Any
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import Literal


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Module Schemas
class ModuleBase(BaseModel):
    name: str = Field(..., max_length=100)
    epic: Literal["M1", "M2", "M3", "M4"]
    description: str = Field(..., max_length=1000)


class ModuleCreate(ModuleBase):
    target_date: Optional[date] = None
    rollout_percentage: int = Field(default=0, ge=0, le=100)


class ModuleUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    epic: Optional[Literal["M1", "M2", "M3", "M4"]] = None
    description: Optional[str] = Field(default=None, max_length=1000)
    status: Optional[Literal["not_started", "in_progress", "testing", "deployed", "rolled_back"]] = None
    progress_percent: Optional[int] = Field(default=None, ge=0, le=100)
    target_date: Optional[date] = None
    rollout_percentage: Optional[int] = Field(default=None, ge=0, le=100)
    lighthouse_score: Optional[int] = Field(default=None, ge=0, le=100)
    code_coverage: Optional[float] = Field(default=None, ge=0, le=100)


class ModuleResponse(ModuleBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal["not_started", "in_progress", "testing", "deployed", "rolled_back"]
    progress_percent: int
    target_date: Optional[date] = None
    rollout_percentage: int
    lighthouse_score: Optional[int] = None
    code_coverage: Optional[float] = None
    created_at: datetime
    updated_at: datetime


class ModuleListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ModuleResponse]
    total: int
    page: int
    page_size: int


# Task Schemas
class TaskBase(BaseModel):
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    priority: Literal["low", "medium", "high", "critical"]


class TaskCreate(TaskBase):
    module_id: str
    assignee_id: Optional[str] = None
    story_points: Optional[int] = Field(default=None, ge=1, le=21)
    due_date: Optional[date] = None


class TaskUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    module_id: Optional[str] = None
    assignee_id: Optional[str] = None
    status: Optional[Literal["todo", "in_progress", "in_review", "completed", "blocked"]] = None
    priority: Optional[Literal["low", "medium", "high", "critical"]] = None
    story_points: Optional[int] = Field(default=None, ge=1, le=21)
    due_date: Optional[date] = None


class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_number: str
    title: str
    description: Optional[str] = None
    module_id: str
    module_name: str
    assignee_id: Optional[str] = None
    assignee_name: Optional[str] = None
    status: Literal["todo", "in_progress", "in_review", "completed", "blocked"]
    priority: Literal["low", "medium", "high", "critical"]
    story_points: Optional[int] = None
    due_date: Optional[date] = None
    is_overdue: bool
    created_at: datetime
    updated_at: datetime


class TaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskResponse]
    total: int
    page: int
    page_size: int


# TeamMember Schemas
class TeamMemberBase(BaseModel):
    name: str = Field(..., max_length=100)
    email: str = Field(..., max_length=150)
    role: Literal["developer", "tech_lead", "qa_engineer", "project_manager", "architect"]
    team: Literal["migration", "bau"]


class TeamMemberCreate(TeamMemberBase):
    skills: Optional[str] = Field(default=None, max_length=500)


class TeamMemberUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    email: Optional[str] = Field(default=None, max_length=150)
    role: Optional[Literal["developer", "tech_lead", "qa_engineer", "project_manager", "architect"]] = None
    team: Optional[Literal["migration", "bau"]] = None
    skills: Optional[str] = Field(default=None, max_length=500)
    is_active: Optional[bool] = None


class TeamMemberResponse(TeamMemberBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    skills: Optional[str] = None
    is_active: bool
    tasks_assigned: int
    tasks_completed: int
    created_at: datetime
    updated_at: datetime


class TeamMemberListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TeamMemberResponse]
    total: int
    page: int
    page_size: int


# Dashboard Stats Schema
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_modules: int
    modules_deployed: int
    modules_in_progress: int
    overall_progress_percent: int
    total_tasks: int
    tasks_completed: int
    tasks_blocked: int
    overdue_tasks: int
    average_lighthouse_score: Optional[float] = None
    average_code_coverage: Optional[float] = None
    team_velocity: int
    migration_team_count: int
    bau_team_count: int