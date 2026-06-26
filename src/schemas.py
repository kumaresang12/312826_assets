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
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    angular_path: str = Field(..., max_length=255)
    react_path: Optional[str] = Field(default=None, max_length=255)
    priority: int = Field(..., ge=1, le=5)
    status: Literal["pending", "in_progress", "testing", "completed"] = "pending"
    estimated_hours: Optional[float] = Field(default=None, ge=0)
    target_week: Optional[int] = Field(default=None, ge=1, le=8)


class ComponentCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    angular_path: str = Field(..., max_length=255)
    react_path: Optional[str] = Field(default=None, max_length=255)
    priority: int = Field(..., ge=1, le=5)
    status: Literal["pending", "in_progress", "testing", "completed"] = "pending"
    estimated_hours: Optional[float] = Field(default=None, ge=0)
    target_week: Optional[int] = Field(default=None, ge=1, le=8)


class ComponentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    angular_path: Optional[str] = Field(default=None, max_length=255)
    react_path: Optional[str] = Field(default=None, max_length=255)
    priority: Optional[int] = Field(default=None, ge=1, le=5)
    status: Optional[Literal["pending", "in_progress", "testing", "completed"]] = None
    estimated_hours: Optional[float] = Field(default=None, ge=0)
    actual_hours: Optional[float] = Field(default=None, ge=0)
    target_week: Optional[int] = Field(default=None, ge=1, le=8)


class ComponentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    angular_path: str
    react_path: Optional[str] = None
    priority: int
    status: Literal["pending", "in_progress", "testing", "completed"]
    estimated_hours: Optional[float] = None
    actual_hours: Optional[float] = None
    target_week: Optional[int] = None
    task_count: int = 0
    completed_task_count: int = 0
    created_at: datetime
    updated_at: datetime


class ComponentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ComponentResponse]
    total: int
    page: int
    page_size: int


# Task Schemas
class TaskCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    component_id: str
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    task_type: Literal["development", "testing", "review", "documentation", "deployment"]
    status: Literal["todo", "in_progress", "review", "done"] = "todo"
    priority: Optional[int] = Field(default=None, ge=1, le=5)
    assignee: Optional[str] = Field(default=None, max_length=100)
    due_date: Optional[date] = None


class TaskUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    task_type: Optional[Literal["development", "testing", "review", "documentation", "deployment"]] = None
    status: Optional[Literal["todo", "in_progress", "review", "done"]] = None
    priority: Optional[int] = Field(default=None, ge=1, le=5)
    assignee: Optional[str] = Field(default=None, max_length=100)
    due_date: Optional[date] = None


class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    component_id: str
    component_name: Optional[str] = None
    title: str
    description: Optional[str] = None
    task_type: Literal["development", "testing", "review", "documentation", "deployment"]
    status: Literal["todo", "in_progress", "review", "done"]
    priority: Optional[int] = None
    assignee: Optional[str] = None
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


# Metric Schemas
class MetricCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    component_id: str
    metric_type: Literal["lcp", "fid", "cls", "tti", "bundle_size", "test_coverage"]
    value: float
    target_value: Optional[float] = None
    unit: Optional[str] = Field(default=None, max_length=20)
    notes: Optional[str] = Field(default=None, max_length=500)


class MetricResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    component_id: str
    component_name: Optional[str] = None
    metric_type: Literal["lcp", "fid", "cls", "tti", "bundle_size", "test_coverage"]
    value: float
    target_value: Optional[float] = None
    unit: Optional[str] = None
    meets_target: Optional[bool] = None
    notes: Optional[str] = None
    recorded_at: datetime


class MetricListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MetricResponse]
    total: int
    page: int
    page_size: int


# Dashboard Schemas
class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_components: int
    completed_components: int
    in_progress_components: int
    total_tasks: int
    completed_tasks: int
    overdue_tasks: int
    avg_test_coverage: Optional[float] = None
    metrics_meeting_targets: int
    total_metrics: int