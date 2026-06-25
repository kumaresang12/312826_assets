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


# Module Schemas
class ModuleBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    complexity: Literal["low", "medium", "high"]
    priority: int = Field(..., ge=1, le=10)


class ModuleCreate(ModuleBase):
    estimated_hours: Optional[int] = Field(default=None, ge=1)
    dependencies: Optional[List[str]] = None


class ModuleUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    complexity: Optional[Literal["low", "medium", "high"]] = None
    priority: Optional[int] = Field(default=None, ge=1, le=10)
    status: Optional[Literal["pending", "in_progress", "completed", "blocked"]] = None
    framework: Optional[Literal["angular", "react", "hybrid"]] = None
    progress_percent: Optional[int] = Field(default=None, ge=0, le=100)
    estimated_hours: Optional[int] = Field(default=None, ge=1)
    actual_hours: Optional[int] = Field(default=None, ge=0)
    dependencies: Optional[List[str]] = None


class ModuleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    complexity: Literal["low", "medium", "high"]
    priority: int
    status: Literal["pending", "in_progress", "completed", "blocked"]
    framework: Literal["angular", "react", "hybrid"]
    progress_percent: int
    estimated_hours: Optional[int] = None
    actual_hours: Optional[int] = None
    dependencies: List[str]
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
    description: Optional[str] = Field(default=None, max_length=1000)
    priority: Literal["low", "medium", "high", "critical"]


class TaskCreate(TaskBase):
    module_id: str
    assignee: Optional[str] = Field(default=None, max_length=100)
    due_date: Optional[date] = None


class TaskUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    priority: Optional[Literal["low", "medium", "high", "critical"]] = None
    status: Optional[Literal["todo", "in_progress", "review", "done"]] = None
    assignee: Optional[str] = Field(default=None, max_length=100)
    due_date: Optional[date] = None


class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_number: str
    title: str
    description: Optional[str] = None
    module_id: str
    module_name: str
    priority: Literal["low", "medium", "high", "critical"]
    status: Literal["todo", "in_progress", "review", "done"]
    assignee: Optional[str] = None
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
    total_pages: int


# Quality Check Schemas
class QualityCheckBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    check_type: Literal["unit_test", "integration_test", "e2e_test", "performance", "accessibility"]
    passed: bool


class QualityCheckCreate(QualityCheckBase):
    module_id: str
    coverage_percent: Optional[float] = Field(default=None, ge=0, le=100)
    metric_value: Optional[float] = None
    metric_unit: Optional[str] = Field(default=None, max_length=50)
    notes: Optional[str] = Field(default=None, max_length=500)


class QualityCheckResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    module_id: str
    module_name: str
    check_type: Literal["unit_test", "integration_test", "e2e_test", "performance", "accessibility"]
    passed: bool
    coverage_percent: Optional[float] = None
    metric_value: Optional[float] = None
    metric_unit: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime


class QualityCheckListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[QualityCheckResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Stats Schema
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_modules: int
    modules_completed: int
    modules_in_progress: int
    modules_pending: int
    modules_blocked: int
    overall_progress_percent: float
    total_tasks: int
    tasks_completed: int
    tasks_overdue: int
    average_test_coverage: float
    quality_gates_passed: int
    quality_gates_failed: int