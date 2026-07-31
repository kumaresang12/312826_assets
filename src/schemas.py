from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict, EmailStr


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Module Schemas
class ModuleBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    phase: Literal["phase_1", "phase_2", "phase_3"]
    status: Literal["not_started", "in_progress", "testing", "completed", "rolled_back"] = "not_started"
    progress_percent: int = Field(default=0, ge=0, le=100)
    target_date: Optional[date] = None
    test_coverage_percent: Optional[float] = Field(default=None, ge=0, le=100)
    notes: Optional[str] = Field(default=None, max_length=1000)


class ModuleCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    phase: Literal["phase_1", "phase_2", "phase_3"]
    status: Optional[Literal["not_started", "in_progress", "testing", "completed", "rolled_back"]] = "not_started"
    progress_percent: Optional[int] = Field(default=0, ge=0, le=100)
    target_date: Optional[date] = None
    test_coverage_percent: Optional[float] = Field(default=None, ge=0, le=100)
    notes: Optional[str] = Field(default=None, max_length=1000)


class ModuleUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    phase: Optional[Literal["phase_1", "phase_2", "phase_3"]] = None
    status: Optional[Literal["not_started", "in_progress", "testing", "completed", "rolled_back"]] = None
    progress_percent: Optional[int] = Field(default=None, ge=0, le=100)
    target_date: Optional[date] = None
    test_coverage_percent: Optional[float] = Field(default=None, ge=0, le=100)
    notes: Optional[str] = Field(default=None, max_length=1000)


class ModuleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    phase: Literal["phase_1", "phase_2", "phase_3"]
    status: Literal["not_started", "in_progress", "testing", "completed", "rolled_back"]
    progress_percent: int
    target_date: Optional[date] = None
    test_coverage_percent: Optional[float] = None
    notes: Optional[str] = None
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
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    module_id: str
    status: Literal["todo", "in_progress", "review", "done", "blocked"] = "todo"
    priority: Literal["low", "medium", "high", "critical"] = "medium"
    assignee: Optional[str] = Field(default=None, max_length=100)
    due_date: Optional[date] = None
    estimated_hours: Optional[float] = Field(default=None, ge=0)
    actual_hours: Optional[float] = Field(default=None, ge=0)


class TaskCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    module_id: str
    status: Optional[Literal["todo", "in_progress", "review", "done", "blocked"]] = "todo"
    priority: Optional[Literal["low", "medium", "high", "critical"]] = "medium"
    assignee: Optional[str] = Field(default=None, max_length=100)
    due_date: Optional[date] = None
    estimated_hours: Optional[float] = Field(default=None, ge=0)
    actual_hours: Optional[float] = Field(default=None, ge=0)


class TaskUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    module_id: Optional[str] = None
    status: Optional[Literal["todo", "in_progress", "review", "done", "blocked"]] = None
    priority: Optional[Literal["low", "medium", "high", "critical"]] = None
    assignee: Optional[str] = Field(default=None, max_length=100)
    due_date: Optional[date] = None
    estimated_hours: Optional[float] = Field(default=None, ge=0)
    actual_hours: Optional[float] = Field(default=None, ge=0)


class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_number: str
    title: str
    description: Optional[str] = None
    module_id: str
    module_name: Optional[str] = None
    status: Literal["todo", "in_progress", "review", "done", "blocked"]
    priority: Literal["low", "medium", "high", "critical"]
    assignee: Optional[str] = None
    due_date: Optional[date] = None
    is_overdue: bool = False
    estimated_hours: Optional[float] = None
    actual_hours: Optional[float] = None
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
    name: str = Field(..., max_length=100)
    email: str = Field(..., max_length=150)
    role: Literal["tech_lead", "senior_engineer", "engineer", "qa_engineer", "devops", "consultant"]
    training_completed: bool = False
    training_week: Optional[int] = Field(default=None, ge=0, le=12)
    is_active: bool = True
    notes: Optional[str] = Field(default=None, max_length=500)


class TeamMemberCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    email: str = Field(..., max_length=150)
    role: Literal["tech_lead", "senior_engineer", "engineer", "qa_engineer", "devops", "consultant"]
    training_completed: Optional[bool] = False
    training_week: Optional[int] = Field(default=None, ge=0, le=12)
    is_active: Optional[bool] = True
    notes: Optional[str] = Field(default=None, max_length=500)


class TeamMemberUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    email: Optional[str] = Field(default=None, max_length=150)
    role: Optional[Literal["tech_lead", "senior_engineer", "engineer", "qa_engineer", "devops", "consultant"]] = None
    training_completed: Optional[bool] = None
    training_week: Optional[int] = Field(default=None, ge=0, le=12)
    is_active: Optional[bool] = None
    notes: Optional[str] = Field(default=None, max_length=500)


class TeamMemberResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    role: Literal["tech_lead", "senior_engineer", "engineer", "qa_engineer", "devops", "consultant"]
    training_completed: bool
    training_week: Optional[int] = None
    is_active: bool
    notes: Optional[str] = None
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
    modules_completed: int = 0
    modules_in_progress: int = 0
    overall_progress_percent: float = 0.0
    total_tasks: int = 0
    tasks_done: int = 0
    tasks_blocked: int = 0
    tasks_overdue: int = 0
    team_members_active: int = 0
    team_members_trained: int = 0
    average_test_coverage: float = 0.0


class HealthResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: str