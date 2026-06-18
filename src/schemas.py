from datetime import datetime, date
from typing import Optional, List, Literal, Any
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
    name: str = Field(max_length=150)
    description: Optional[str] = Field(default=None, max_length=500)
    component_type: Literal["functional", "class-based"]
    state_management: Literal["redux", "context", "local"]
    react_path: Optional[str] = Field(default=None, max_length=300)
    angular_path: Optional[str] = Field(default=None, max_length=300)
    migration_phase: int = Field(ge=1, le=8)
    priority: Literal["low", "medium", "high", "critical"] = "medium"
    typescript_coverage: float = Field(default=0, ge=0, le=100)
    notes: Optional[str] = Field(default=None, max_length=1000)


class ComponentCreate(BaseModel):
    name: str = Field(max_length=150)
    description: Optional[str] = Field(default=None, max_length=500)
    component_type: Literal["functional", "class-based"]
    state_management: Literal["redux", "context", "local"]
    react_path: Optional[str] = Field(default=None, max_length=300)
    angular_path: Optional[str] = Field(default=None, max_length=300)
    migration_phase: int = Field(ge=1, le=8)
    priority: Literal["low", "medium", "high", "critical"] = "medium"
    typescript_coverage: float = Field(default=0, ge=0, le=100)
    notes: Optional[str] = Field(default=None, max_length=1000)


class ComponentUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=150)
    description: Optional[str] = Field(default=None, max_length=500)
    angular_path: Optional[str] = Field(default=None, max_length=300)
    migration_status: Optional[Literal["pending", "in_progress", "completed", "blocked"]] = None
    priority: Optional[Literal["low", "medium", "high", "critical"]] = None
    typescript_coverage: Optional[float] = Field(default=None, ge=0, le=100)
    notes: Optional[str] = Field(default=None, max_length=1000)


class ComponentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    component_type: Literal["functional", "class-based"]
    state_management: Literal["redux", "context", "local"]
    react_path: Optional[str] = None
    angular_path: Optional[str] = None
    migration_phase: int
    migration_status: Literal["pending", "in_progress", "completed", "blocked"]
    priority: Literal["low", "medium", "high", "critical"]
    typescript_coverage: float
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
class TaskCreate(BaseModel):
    title: str = Field(max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    component_id: str
    priority: Literal["low", "medium", "high", "critical"] = "medium"
    assignee: Optional[str] = Field(default=None, max_length=100)
    due_date: Optional[date] = None
    estimated_hours: Optional[float] = Field(default=None, ge=0)


class TaskUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    status: Optional[Literal["todo", "in_progress", "review", "completed"]] = None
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
    component_id: str
    component_name: str
    status: Literal["todo", "in_progress", "review", "completed"]
    priority: Literal["low", "medium", "high", "critical"]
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


# Phase Schemas
class PhaseUpdateRequest(BaseModel):
    status: Optional[Literal["not_started", "in_progress", "completed"]] = None
    notes: Optional[str] = Field(default=None, max_length=1000)


class PhaseResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    phase_number: int
    name: str
    description: str
    start_week: int
    end_week: int
    status: Literal["not_started", "in_progress", "completed"]
    total_components: int
    completed_components: int
    progress_percentage: float
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


# Dashboard Schemas
class ComponentsByStatus(BaseModel):
    pending: int = 0
    in_progress: int = 0
    completed: int = 0
    blocked: int = 0


class ComponentsByType(BaseModel):
    functional: int = 0
    class_based: int = 0


class ComponentsByStateManagement(BaseModel):
    redux: int = 0
    context: int = 0
    local: int = 0


class TasksByStatus(BaseModel):
    todo: int = 0
    in_progress: int = 0
    review: int = 0
    completed: int = 0


class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_components: int
    components_by_status: ComponentsByStatus
    components_by_type: ComponentsByType
    components_by_state_management: ComponentsByStateManagement
    average_typescript_coverage: float
    total_tasks: int
    tasks_by_status: TasksByStatus
    overdue_tasks: int
    current_phase: int
    overall_progress: float