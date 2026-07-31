from datetime import datetime, date
from typing import Optional, Any, List
from pydantic import BaseModel, Field, ConfigDict
from typing import Literal


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Application Schemas
class ApplicationBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=150)
    description: str = Field(..., max_length=1000)
    status: Literal["not_started", "in_progress", "completed", "on_hold"] = "not_started"
    target_completion_date: Optional[date] = None
    tech_lead: Optional[str] = Field(default=None, max_length=100)


class ApplicationCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=150)
    description: str = Field(..., max_length=1000)
    status: Literal["not_started", "in_progress", "completed", "on_hold"] = "not_started"
    target_completion_date: Optional[date] = None
    tech_lead: Optional[str] = Field(default=None, max_length=100)


class ApplicationUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=150)
    description: Optional[str] = Field(default=None, max_length=1000)
    status: Optional[Literal["not_started", "in_progress", "completed", "on_hold"]] = None
    target_completion_date: Optional[date] = None
    tech_lead: Optional[str] = Field(default=None, max_length=100)


class ApplicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: str
    status: Literal["not_started", "in_progress", "completed", "on_hold"]
    progress_percent: int = Field(..., ge=0, le=100)
    target_completion_date: Optional[date] = None
    tech_lead: Optional[str] = None
    total_waves: int = Field(..., ge=0)
    completed_waves: int = Field(..., ge=0)
    created_at: datetime
    updated_at: datetime


class ApplicationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ApplicationResponse]
    total: int
    page: int
    page_size: int


# Wave Schemas
class WaveBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=150)
    wave_number: int = Field(..., ge=1, le=10)
    description: Optional[str] = Field(default=None, max_length=1000)
    status: Literal["planned", "in_progress", "completed", "blocked"] = "planned"
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    rollout_percentage: int = Field(default=0, ge=0, le=100)


class WaveCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    application_id: str
    name: str = Field(..., max_length=150)
    wave_number: int = Field(..., ge=1, le=10)
    description: Optional[str] = Field(default=None, max_length=1000)
    status: Literal["planned", "in_progress", "completed", "blocked"] = "planned"
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    rollout_percentage: int = Field(default=0, ge=0, le=100)


class WaveUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=150)
    wave_number: Optional[int] = Field(default=None, ge=1, le=10)
    description: Optional[str] = Field(default=None, max_length=1000)
    status: Optional[Literal["planned", "in_progress", "completed", "blocked"]] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    rollout_percentage: Optional[int] = Field(default=None, ge=0, le=100)


class WaveResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_id: str
    application_name: str
    name: str
    wave_number: int
    description: Optional[str] = None
    status: Literal["planned", "in_progress", "completed", "blocked"]
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    rollout_percentage: int
    total_tasks: int = Field(..., ge=0)
    completed_tasks: int = Field(..., ge=0)
    created_at: datetime
    updated_at: datetime


class WaveListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[WaveResponse]
    total: int
    page: int
    page_size: int


# Task Schemas
class TaskBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    status: Literal["todo", "in_progress", "in_review", "completed", "blocked"] = "todo"
    priority: Literal["low", "medium", "high", "critical"] = "medium"
    assignee: Optional[str] = Field(default=None, max_length=100)
    due_date: Optional[date] = None
    estimated_hours: Optional[float] = Field(default=None, ge=0)


class TaskCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    wave_id: str
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    status: Literal["todo", "in_progress", "in_review", "completed", "blocked"] = "todo"
    priority: Literal["low", "medium", "high", "critical"] = "medium"
    assignee: Optional[str] = Field(default=None, max_length=100)
    due_date: Optional[date] = None
    estimated_hours: Optional[float] = Field(default=None, ge=0)


class TaskUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    status: Optional[Literal["todo", "in_progress", "in_review", "completed", "blocked"]] = None
    priority: Optional[Literal["low", "medium", "high", "critical"]] = None
    assignee: Optional[str] = Field(default=None, max_length=100)
    due_date: Optional[date] = None
    estimated_hours: Optional[float] = Field(default=None, ge=0)


class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    wave_id: str
    wave_name: str
    application_name: str
    title: str
    description: Optional[str] = None
    status: Literal["todo", "in_progress", "in_review", "completed", "blocked"]
    priority: Literal["low", "medium", "high", "critical"]
    assignee: Optional[str] = None
    due_date: Optional[date] = None
    estimated_hours: Optional[float] = None
    is_overdue: bool
    created_at: datetime
    updated_at: datetime


class TaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskResponse]
    total: int
    page: int
    page_size: int


# Dashboard Schemas
class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_applications: int = Field(..., ge=0)
    applications_in_progress: int = Field(..., ge=0)
    applications_completed: int = Field(..., ge=0)
    total_waves: int = Field(..., ge=0)
    waves_in_progress: int = Field(..., ge=0)
    waves_completed: int = Field(..., ge=0)
    total_tasks: int = Field(..., ge=0)
    tasks_completed: int = Field(..., ge=0)
    tasks_blocked: int = Field(..., ge=0)
    tasks_overdue: int = Field(..., ge=0)
    overall_progress_percent: int = Field(..., ge=0, le=100)