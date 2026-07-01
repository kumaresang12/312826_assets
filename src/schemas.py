"""Pydantic schemas for request/response validation."""
from datetime import datetime, date
from typing import Optional, Any, Literal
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
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    category: Literal["atom", "molecule", "organism"]
    react_path: str = Field(..., max_length=255)
    angular_path: Optional[str] = Field(default=None, max_length=255)
    migration_status: Literal["pending", "in_progress", "completed", "verified"] = "pending"
    props_count: int = Field(default=0, ge=0)
    has_state: bool = False
    notes: Optional[str] = Field(default=None, max_length=1000)


class ComponentCreate(ComponentBase):
    pass


class ComponentUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    category: Optional[Literal["atom", "molecule", "organism"]] = None
    react_path: Optional[str] = Field(default=None, max_length=255)
    angular_path: Optional[str] = Field(default=None, max_length=255)
    migration_status: Optional[Literal["pending", "in_progress", "completed", "verified"]] = None
    props_count: Optional[int] = Field(default=None, ge=0)
    has_state: Optional[bool] = None
    notes: Optional[str] = Field(default=None, max_length=1000)


class ComponentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    category: Literal["atom", "molecule", "organism"]
    react_path: str
    angular_path: Optional[str] = None
    migration_status: Literal["pending", "in_progress", "completed", "verified"]
    props_count: int
    has_state: bool
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ComponentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[ComponentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Migration Task Schemas
class MigrationTaskBase(BaseModel):
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    component_id: str
    status: Literal["todo", "in_progress", "review", "done"] = "todo"
    priority: Literal["low", "medium", "high", "critical"] = "medium"
    assignee: Optional[str] = Field(default=None, max_length=100)
    due_date: Optional[date] = None
    estimated_hours: Optional[float] = Field(default=None, ge=0)


class MigrationTaskCreate(MigrationTaskBase):
    pass


class MigrationTaskUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    component_id: Optional[str] = None
    status: Optional[Literal["todo", "in_progress", "review", "done"]] = None
    priority: Optional[Literal["low", "medium", "high", "critical"]] = None
    assignee: Optional[str] = Field(default=None, max_length=100)
    due_date: Optional[date] = None
    estimated_hours: Optional[float] = Field(default=None, ge=0)


class MigrationTaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_number: str
    title: str
    description: Optional[str] = None
    component_id: str
    component_name: str
    status: Literal["todo", "in_progress", "review", "done"]
    priority: Literal["low", "medium", "high", "critical"]
    assignee: Optional[str] = None
    due_date: Optional[date] = None
    estimated_hours: Optional[float] = None
    is_overdue: bool
    created_at: datetime
    updated_at: datetime


class MigrationTaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[MigrationTaskResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Test Result Schemas
class TestResultBase(BaseModel):
    component_id: str
    test_suite_name: str = Field(..., max_length=200)
    status: Literal["passed", "failed", "skipped"]
    tests_total: int = Field(..., ge=0)
    tests_passed: int = Field(..., ge=0)
    tests_failed: int = Field(default=0, ge=0)
    tests_skipped: int = Field(default=0, ge=0)
    coverage_percent: float = Field(..., ge=0, le=100)
    duration_ms: Optional[int] = Field(default=None, ge=0)
    error_log: Optional[str] = Field(default=None, max_length=5000)


class TestResultCreate(TestResultBase):
    pass


class TestResultResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    component_id: str
    component_name: str
    test_suite_name: str
    status: Literal["passed", "failed", "skipped"]
    tests_total: int
    tests_passed: int
    tests_failed: int
    tests_skipped: int
    coverage_percent: float
    meets_threshold: bool
    duration_ms: Optional[int] = None
    error_log: Optional[str] = None
    run_date: datetime
    created_at: datetime


class TestResultListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[TestResultResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class ComponentsByStatus(BaseModel):
    pending: int = 0
    in_progress: int = 0
    completed: int = 0
    verified: int = 0


class ComponentsByCategory(BaseModel):
    atom: int = 0
    molecule: int = 0
    organism: int = 0


class TasksByStatus(BaseModel):
    todo: int = 0
    in_progress: int = 0
    review: int = 0
    done: int = 0


class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_components: int
    components_by_status: ComponentsByStatus
    components_by_category: ComponentsByCategory
    total_tasks: int
    tasks_by_status: TasksByStatus
    overdue_tasks_count: int
    average_coverage_percent: float
    components_meeting_coverage_threshold: int