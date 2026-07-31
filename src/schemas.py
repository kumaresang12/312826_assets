from datetime import datetime, date
from typing import Optional, Literal, Any
from pydantic import BaseModel, ConfigDict, Field, field_validator
import re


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
    priority: Literal["P0", "P1", "P2", "P3"]
    phase: int = Field(..., ge=1, le=4)
    estimated_weeks: int = Field(..., ge=1, le=52)
    angular_loc: Optional[int] = Field(default=None, ge=0)
    test_coverage_target: Optional[float] = Field(default=80.0, ge=0, le=100)


class ModuleCreate(ModuleBase):
    pass


class ModuleUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    priority: Optional[Literal["P0", "P1", "P2", "P3"]] = None
    phase: Optional[int] = Field(default=None, ge=1, le=4)
    status: Optional[Literal["not_started", "in_progress", "testing", "completed", "blocked"]] = None
    progress: Optional[int] = Field(default=None, ge=0, le=100)
    estimated_weeks: Optional[int] = Field(default=None, ge=1, le=52)
    angular_loc: Optional[int] = Field(default=None, ge=0)
    react_loc: Optional[int] = Field(default=None, ge=0)
    test_coverage_actual: Optional[float] = Field(default=None, ge=0, le=100)
    test_coverage_target: Optional[float] = Field(default=None, ge=0, le=100)


class ModuleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    priority: Literal["P0", "P1", "P2", "P3"]
    phase: int
    status: Literal["not_started", "in_progress", "testing", "completed", "blocked"]
    progress: int
    estimated_weeks: int
    angular_loc: Optional[int] = None
    react_loc: Optional[int] = None
    test_coverage_actual: Optional[float] = None
    test_coverage_target: float
    created_at: datetime
    updated_at: datetime


class ModuleListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[ModuleResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class ModuleStatsByPriority(BaseModel):
    P0: int = 0
    P1: int = 0
    P2: int = 0
    P3: int = 0


class ModuleStatsByStatus(BaseModel):
    not_started: int = 0
    in_progress: int = 0
    testing: int = 0
    completed: int = 0
    blocked: int = 0


class ModuleStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_modules: int
    completed_modules: int
    in_progress_modules: int
    blocked_modules: int
    average_progress: float
    by_priority: ModuleStatsByPriority
    by_status: ModuleStatsByStatus


# Task Schemas
class TaskBase(BaseModel):
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    module_id: str
    assignee_id: Optional[str] = None
    task_type: Literal["migration", "testing", "documentation", "bug_fix", "optimization"]
    story_points: int = Field(..., ge=1, le=21)
    due_date: Optional[date] = None


class TaskCreate(TaskBase):
    pass


class TaskUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    assignee_id: Optional[str] = None
    task_type: Optional[Literal["migration", "testing", "documentation", "bug_fix", "optimization"]] = None
    status: Optional[Literal["todo", "in_progress", "review", "done", "blocked"]] = None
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
    task_type: Literal["migration", "testing", "documentation", "bug_fix", "optimization"]
    status: Literal["todo", "in_progress", "review", "done", "blocked"]
    story_points: int
    due_date: Optional[date] = None
    is_overdue: bool
    created_at: datetime
    updated_at: datetime


class TaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[TaskResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Team Member Schemas
class TeamMemberBase(BaseModel):
    name: str = Field(..., max_length=100)
    email: str = Field(..., max_length=255)
    role: Literal["architect", "senior_dev", "fullstack_dev", "qa", "devops"]
    avatar_url: Optional[str] = Field(default=None, max_length=500)
    capacity_hours: int = Field(default=40, ge=1, le=40)

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: str) -> str:
        email_pattern = r"^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$"
        if not re.match(email_pattern, v):
            raise ValueError("Invalid email format")
        return v


class TeamMemberCreate(TeamMemberBase):
    pass


class TeamMemberUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    email: Optional[str] = Field(default=None, max_length=255)
    role: Optional[Literal["architect", "senior_dev", "fullstack_dev", "qa", "devops"]] = None
    avatar_url: Optional[str] = Field(default=None, max_length=500)
    capacity_hours: Optional[int] = Field(default=None, ge=1, le=40)

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return v
        email_pattern = r"^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$"
        if not re.match(email_pattern, v):
            raise ValueError("Invalid email format")
        return v


class TeamMemberResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    role: Literal["architect", "senior_dev", "fullstack_dev", "qa", "devops"]
    avatar_url: Optional[str] = None
    capacity_hours: int
    assigned_tasks_count: int
    created_at: datetime
    updated_at: datetime


class TeamMemberListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[TeamMemberResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_modules: int
    completed_modules: int
    overall_progress: float
    total_tasks: int
    tasks_done: int
    tasks_in_progress: int
    tasks_blocked: int
    overdue_tasks: int
    total_story_points: int
    completed_story_points: int
    team_size: int
    react_angular_ratio: float