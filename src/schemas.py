from datetime import datetime, date
from typing import Optional, List, Any, Literal
from pydantic import BaseModel, Field, ConfigDict


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Component Schemas
class ComponentBase(BaseModel):
    name: str = Field(..., max_length=150)
    description: Optional[str] = Field(None, max_length=500)
    component_type: Literal["functional", "class-based"]
    state_type: Literal["redux", "context", "local"]
    migration_status: Literal["pending", "in_progress", "completed", "blocked"] = "pending"
    phase: int = Field(..., ge=1, le=8)
    priority: Literal["low", "medium", "high", "critical"]
    typescript_coverage: int = Field(0, ge=0, le=100)
    react_path: str = Field(..., max_length=300)
    angular_path: Optional[str] = Field(None, max_length=300)
    notes: Optional[str] = Field(None, max_length=1000)


class ComponentCreate(BaseModel):
    name: str = Field(..., max_length=150)
    description: Optional[str] = Field(None, max_length=500)
    component_type: Literal["functional", "class-based"]
    state_type: Literal["redux", "context", "local"]
    migration_status: Literal["pending", "in_progress", "completed", "blocked"] = "pending"
    phase: int = Field(..., ge=1, le=8)
    priority: Literal["low", "medium", "high", "critical"]
    typescript_coverage: int = Field(0, ge=0, le=100)
    react_path: str = Field(..., max_length=300)
    angular_path: Optional[str] = Field(None, max_length=300)
    notes: Optional[str] = Field(None, max_length=1000)


class ComponentUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=150)
    description: Optional[str] = Field(None, max_length=500)
    component_type: Optional[Literal["functional", "class-based"]] = None
    state_type: Optional[Literal["redux", "context", "local"]] = None
    migration_status: Optional[Literal["pending", "in_progress", "completed", "blocked"]] = None
    phase: Optional[int] = Field(None, ge=1, le=8)
    priority: Optional[Literal["low", "medium", "high", "critical"]] = None
    typescript_coverage: Optional[int] = Field(None, ge=0, le=100)
    react_path: Optional[str] = Field(None, max_length=300)
    angular_path: Optional[str] = Field(None, max_length=300)
    notes: Optional[str] = Field(None, max_length=1000)


class ComponentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    component_type: Literal["functional", "class-based"]
    state_type: Literal["redux", "context", "local"]
    migration_status: Literal["pending", "in_progress", "completed", "blocked"]
    phase: int
    priority: Literal["low", "medium", "high", "critical"]
    typescript_coverage: int
    react_path: str
    angular_path: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ComponentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ComponentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Task Schemas
class TaskBase(BaseModel):
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(None, max_length=2000)
    status: Literal["todo", "in_progress", "review", "completed"] = "todo"
    priority: Literal["low", "medium", "high", "critical"]
    component_id: Optional[str] = None
    assignee: Optional[str] = Field(None, max_length=100)
    due_date: Optional[date] = None
    estimated_hours: Optional[float] = Field(None, ge=0)
    actual_hours: Optional[float] = Field(None, ge=0)


class TaskCreate(BaseModel):
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(None, max_length=2000)
    status: Literal["todo", "in_progress", "review", "completed"] = "todo"
    priority: Literal["low", "medium", "high", "critical"]
    component_id: Optional[str] = None
    assignee: Optional[str] = Field(None, max_length=100)
    due_date: Optional[date] = None
    estimated_hours: Optional[float] = Field(None, ge=0)


class TaskUpdate(BaseModel):
    title: Optional[str] = Field(None, max_length=200)
    description: Optional[str] = Field(None, max_length=2000)
    status: Optional[Literal["todo", "in_progress", "review", "completed"]] = None
    priority: Optional[Literal["low", "medium", "high", "critical"]] = None
    component_id: Optional[str] = None
    assignee: Optional[str] = Field(None, max_length=100)
    due_date: Optional[date] = None
    estimated_hours: Optional[float] = Field(None, ge=0)
    actual_hours: Optional[float] = Field(None, ge=0)


class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_number: str
    title: str
    description: Optional[str] = None
    status: Literal["todo", "in_progress", "review", "completed"]
    priority: Literal["low", "medium", "high", "critical"]
    component_id: Optional[str] = None
    component_name: Optional[str] = None
    assignee: Optional[str] = None
    due_date: Optional[date] = None
    estimated_hours: Optional[float] = None
    actual_hours: Optional[float] = None
    is_overdue: bool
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
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_components: int
    completed_components: int
    in_progress_components: int
    blocked_components: int
    pending_components: int
    overall_progress_percent: float
    typescript_coverage_percent: float
    total_tasks: int
    completed_tasks: int
    overdue_tasks: int
    current_phase: int
    weeks_elapsed: int
    weeks_remaining: int


class PhaseProgress(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    phase: int
    phase_name: str
    total_components: int
    completed_components: int
    progress_percent: float
    status: Literal["not_started", "in_progress", "completed"]


class ActivityItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    activity_type: Literal["component_created", "component_updated", "component_completed", "task_created", "task_completed"]
    entity_type: Literal["component", "task"]
    entity_id: str
    entity_name: str
    description: str
    timestamp: datetime