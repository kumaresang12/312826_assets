"""Pydantic schemas for request/response validation."""
from datetime import datetime, date
from typing import Optional, List, Any, Literal
from pydantic import BaseModel, Field, ConfigDict, EmailStr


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
    description: Optional[str] = Field(default=None, max_length=500)
    phase: int = Field(..., ge=0, le=4)
    priority: Literal["low", "medium", "high", "critical"]
    status: Literal["not_started", "in_progress", "testing", "completed", "blocked"] = "not_started"
    progress: int = Field(default=0, ge=0, le=100)
    angular_loc: Optional[int] = Field(default=None, ge=0)
    react_loc: Optional[int] = Field(default=None, ge=0)
    test_coverage: Optional[float] = Field(default=None, ge=0, le=100)
    due_date: Optional[date] = None


class ModuleCreate(ModuleBase):
    pass


class ModuleUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    phase: Optional[int] = Field(default=None, ge=0, le=4)
    priority: Optional[Literal["low", "medium", "high", "critical"]] = None
    status: Optional[Literal["not_started", "in_progress", "testing", "completed", "blocked"]] = None
    progress: Optional[int] = Field(default=None, ge=0, le=100)
    angular_loc: Optional[int] = Field(default=None, ge=0)
    react_loc: Optional[int] = Field(default=None, ge=0)
    test_coverage: Optional[float] = Field(default=None, ge=0, le=100)
    due_date: Optional[date] = None


class ModuleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    phase: int
    priority: Literal["low", "medium", "high", "critical"]
    status: Literal["not_started", "in_progress", "testing", "completed", "blocked"]
    progress: int
    angular_loc: Optional[int] = None
    react_loc: Optional[int] = None
    test_coverage: Optional[float] = None
    due_date: Optional[date] = None
    task_count: int = 0
    created_at: datetime
    updated_at: datetime


class ModuleListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ModuleResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Task Schemas
class TaskBase(BaseModel):
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    module_id: str
    assignee_id: Optional[str] = None
    status: Literal["todo", "in_progress", "review", "done", "blocked"] = "todo"
    estimated_hours: Optional[float] = Field(default=None, ge=0)
    actual_hours: Optional[float] = Field(default=None, ge=0)
    due_date: Optional[date] = None


class TaskCreate(TaskBase):
    pass


class TaskUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    module_id: Optional[str] = None
    assignee_id: Optional[str] = None
    status: Optional[Literal["todo", "in_progress", "review", "done", "blocked"]] = None
    estimated_hours: Optional[float] = Field(default=None, ge=0)
    actual_hours: Optional[float] = Field(default=None, ge=0)
    due_date: Optional[date] = None


class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_number: str
    title: str
    description: Optional[str] = None
    module_id: str
    module_name: Optional[str] = None
    assignee_id: Optional[str] = None
    assignee_name: Optional[str] = None
    status: Literal["todo", "in_progress", "review", "done", "blocked"]
    estimated_hours: Optional[float] = None
    actual_hours: Optional[float] = None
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


# TeamMember Schemas
class TeamMemberBase(BaseModel):
    name: str = Field(..., max_length=100)
    email: str = Field(..., max_length=150)
    role: Literal["frontend_engineer", "design_system_specialist", "tech_lead", "qa_engineer"]
    avatar_url: Optional[str] = Field(default=None, max_length=500)
    is_active: bool = True


class TeamMemberCreate(TeamMemberBase):
    pass


class TeamMemberUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    email: Optional[str] = Field(default=None, max_length=150)
    role: Optional[Literal["frontend_engineer", "design_system_specialist", "tech_lead", "qa_engineer"]] = None
    avatar_url: Optional[str] = Field(default=None, max_length=500)
    is_active: Optional[bool] = None


class TeamMemberResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    role: Literal["frontend_engineer", "design_system_specialist", "tech_lead", "qa_engineer"]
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


# Dashboard Summary Schema
class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_modules: int = 0
    completed_modules: int = 0
    in_progress_modules: int = 0
    blocked_modules: int = 0
    total_tasks: int = 0
    tasks_done: int = 0
    tasks_in_progress: int = 0
    tasks_overdue: int = 0
    overall_progress: int = 0
    avg_test_coverage: float = 0.0
    current_phase: int = 0
    team_members_active: int = 0