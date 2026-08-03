from datetime import datetime, date
from typing import Optional, Literal
from pydantic import BaseModel, ConfigDict, Field, EmailStr


# Task Schemas
class TaskBase(BaseModel):
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    phase: Literal["core_migration", "feature_completion", "cutover", "stabilization"]
    priority: Literal["P0", "P1", "P2", "P3"]
    status: Literal["not_started", "in_progress", "blocked", "completed"] = "not_started"
    assignee_id: Optional[str] = None
    due_date: Optional[date] = None
    estimated_hours: Optional[float] = Field(default=None, ge=0)
    actual_hours: Optional[float] = Field(default=None, ge=0)
    component_name: Optional[str] = Field(default=None, max_length=100)


class TaskCreate(BaseModel):
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    phase: Literal["core_migration", "feature_completion", "cutover", "stabilization"]
    priority: Literal["P0", "P1", "P2", "P3"]
    status: Optional[Literal["not_started", "in_progress", "blocked", "completed"]] = "not_started"
    assignee_id: Optional[str] = None
    due_date: Optional[date] = None
    estimated_hours: Optional[float] = Field(default=None, ge=0)
    actual_hours: Optional[float] = Field(default=None, ge=0)
    component_name: Optional[str] = Field(default=None, max_length=100)


class TaskUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    phase: Optional[Literal["core_migration", "feature_completion", "cutover", "stabilization"]] = None
    priority: Optional[Literal["P0", "P1", "P2", "P3"]] = None
    status: Optional[Literal["not_started", "in_progress", "blocked", "completed"]] = None
    assignee_id: Optional[str] = None
    due_date: Optional[date] = None
    estimated_hours: Optional[float] = Field(default=None, ge=0)
    actual_hours: Optional[float] = Field(default=None, ge=0)
    component_name: Optional[str] = Field(default=None, max_length=100)


class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    task_number: str
    title: str
    description: Optional[str] = None
    phase: Literal["core_migration", "feature_completion", "cutover", "stabilization"]
    priority: Literal["P0", "P1", "P2", "P3"]
    status: Literal["not_started", "in_progress", "blocked", "completed"]
    assignee_id: Optional[str] = None
    assignee_name: Optional[str] = None
    due_date: Optional[date] = None
    estimated_hours: Optional[float] = None
    actual_hours: Optional[float] = None
    component_name: Optional[str] = None
    is_overdue: bool = False
    created_at: datetime
    updated_at: datetime


class TaskListResponse(BaseModel):
    items: list[TaskResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# TeamMember Schemas
class TeamMemberBase(BaseModel):
    name: str = Field(..., max_length=100)
    email: str = Field(..., max_length=255)
    role: Literal["react_champion", "senior_dev", "mid_dev", "learner"]
    skills: Optional[str] = Field(default=None, max_length=500)
    is_active: bool = True


class TeamMemberCreate(BaseModel):
    name: str = Field(..., max_length=100)
    email: str = Field(..., max_length=255)
    role: Literal["react_champion", "senior_dev", "mid_dev", "learner"]
    skills: Optional[str] = Field(default=None, max_length=500)
    is_active: Optional[bool] = True


class TeamMemberUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    email: Optional[str] = Field(default=None, max_length=255)
    role: Optional[Literal["react_champion", "senior_dev", "mid_dev", "learner"]] = None
    skills: Optional[str] = Field(default=None, max_length=500)
    is_active: Optional[bool] = None


class TeamMemberResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    name: str
    email: str
    role: Literal["react_champion", "senior_dev", "mid_dev", "learner"]
    skills: Optional[str] = None
    is_active: bool
    assigned_tasks_count: int = 0
    created_at: datetime
    updated_at: datetime


class TeamMemberListResponse(BaseModel):
    items: list[TeamMemberResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Issue Schemas
class IssueBase(BaseModel):
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    severity: Literal["low", "medium", "high", "critical"]
    status: Literal["open", "investigating", "resolved", "closed"] = "open"
    task_id: Optional[str] = None
    resolution_notes: Optional[str] = Field(default=None, max_length=2000)


class IssueCreate(BaseModel):
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    severity: Literal["low", "medium", "high", "critical"]
    status: Optional[Literal["open", "investigating", "resolved", "closed"]] = "open"
    task_id: Optional[str] = None
    resolution_notes: Optional[str] = Field(default=None, max_length=2000)


class IssueUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    severity: Optional[Literal["low", "medium", "high", "critical"]] = None
    status: Optional[Literal["open", "investigating", "resolved", "closed"]] = None
    task_id: Optional[str] = None
    resolution_notes: Optional[str] = Field(default=None, max_length=2000)


class IssueResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    issue_number: str
    title: str
    description: Optional[str] = None
    severity: Literal["low", "medium", "high", "critical"]
    status: Literal["open", "investigating", "resolved", "closed"]
    task_id: Optional[str] = None
    task_title: Optional[str] = None
    resolution_notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class IssueListResponse(BaseModel):
    items: list[IssueResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class TasksByStatus(BaseModel):
    not_started: int = 0
    in_progress: int = 0
    blocked: int = 0
    completed: int = 0


class TasksByPhase(BaseModel):
    core_migration: int = 0
    feature_completion: int = 0
    cutover: int = 0
    stabilization: int = 0


class DashboardStats(BaseModel):
    total_tasks: int
    tasks_by_status: TasksByStatus
    tasks_by_phase: TasksByPhase
    open_issues_count: int
    critical_issues_count: int
    overdue_tasks_count: int
    completion_percentage: float
    active_team_members: int


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None