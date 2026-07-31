from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Component Schemas
class ComponentBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    phase: Literal["phase_1", "phase_2", "phase_3", "phase_4"]
    complexity: Literal["low", "medium", "high"]
    status: Literal["pending", "in_progress", "completed", "blocked"] = "pending"
    progress: int = Field(default=0, ge=0, le=100)
    priority: int = Field(default=3, ge=1, le=5)
    estimated_hours: Optional[float] = Field(default=None, ge=0)
    angular_path: Optional[str] = Field(default=None, max_length=500)
    react_path: Optional[str] = Field(default=None, max_length=500)
    owner: Optional[str] = Field(default=None, max_length=100)


class ComponentCreate(ComponentBase):
    pass


class ComponentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    phase: Optional[Literal["phase_1", "phase_2", "phase_3", "phase_4"]] = None
    complexity: Optional[Literal["low", "medium", "high"]] = None
    status: Optional[Literal["pending", "in_progress", "completed", "blocked"]] = None
    progress: Optional[int] = Field(default=None, ge=0, le=100)
    priority: Optional[int] = Field(default=None, ge=1, le=5)
    estimated_hours: Optional[float] = Field(default=None, ge=0)
    angular_path: Optional[str] = Field(default=None, max_length=500)
    react_path: Optional[str] = Field(default=None, max_length=500)
    owner: Optional[str] = Field(default=None, max_length=100)


class ComponentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    phase: Literal["phase_1", "phase_2", "phase_3", "phase_4"]
    complexity: Literal["low", "medium", "high"]
    status: Literal["pending", "in_progress", "completed", "blocked"]
    progress: int
    priority: int
    estimated_hours: Optional[float] = None
    angular_path: Optional[str] = None
    react_path: Optional[str] = None
    owner: Optional[str] = None
    task_count: int = 0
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
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(max_length=300)
    description: Optional[str] = Field(default=None, max_length=5000)
    component_id: str
    status: Literal["todo", "in_progress", "review", "done"] = "todo"
    priority: Literal["low", "medium", "high", "critical"] = "medium"
    assignee: Optional[str] = Field(default=None, max_length=100)
    estimated_hours: Optional[float] = Field(default=None, ge=0)
    due_date: Optional[date] = None
    tags: Optional[List[str]] = Field(default=None, max_length=10)


class TaskCreate(TaskBase):
    pass


class TaskUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, max_length=300)
    description: Optional[str] = Field(default=None, max_length=5000)
    component_id: Optional[str] = None
    status: Optional[Literal["todo", "in_progress", "review", "done"]] = None
    priority: Optional[Literal["low", "medium", "high", "critical"]] = None
    assignee: Optional[str] = Field(default=None, max_length=100)
    estimated_hours: Optional[float] = Field(default=None, ge=0)
    due_date: Optional[date] = None
    tags: Optional[List[str]] = Field(default=None, max_length=10)


class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_number: str
    title: str
    description: Optional[str] = None
    component_id: str
    component_name: Optional[str] = None
    status: Literal["todo", "in_progress", "review", "done"]
    priority: Literal["low", "medium", "high", "critical"]
    assignee: Optional[str] = None
    estimated_hours: Optional[float] = None
    due_date: Optional[date] = None
    is_overdue: bool = False
    tags: Optional[List[str]] = None
    created_at: datetime
    updated_at: datetime


class TaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Metric Schemas
class MetricBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    metric_type: Literal["page_load", "bundle_size", "lighthouse", "test_coverage"]
    value: float
    unit: Optional[str] = Field(default=None, max_length=20)
    environment: Literal["development", "staging", "production"]
    target_value: Optional[float] = Field(default=None, ge=0)
    notes: Optional[str] = Field(default=None, max_length=1000)


class MetricCreate(MetricBase):
    pass


class MetricResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    metric_type: Literal["page_load", "bundle_size", "lighthouse", "test_coverage"]
    value: float
    unit: Optional[str] = None
    environment: Literal["development", "staging", "production"]
    target_value: Optional[float] = None
    meets_target: Optional[bool] = None
    notes: Optional[str] = None
    recorded_at: datetime
    created_at: datetime


class MetricListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MetricResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class LatestMetrics(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    page_load: Optional[float] = None
    bundle_size: Optional[float] = None
    lighthouse: Optional[float] = None
    test_coverage: Optional[float] = None


class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_components: int
    components_completed: int
    components_in_progress: int
    components_blocked: int
    total_tasks: int
    tasks_done: int
    tasks_overdue: int
    overall_progress: int
    current_phase: Optional[Literal["phase_1", "phase_2", "phase_3", "phase_4"]] = None
    latest_metrics: LatestMetrics