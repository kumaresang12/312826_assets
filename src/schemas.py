from datetime import datetime
from typing import Optional, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Component Schemas
class ComponentBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    component_type: Literal["atom", "molecule", "organism", "page"]
    angular_path: str = Field(..., max_length=255)
    react_path: Optional[str] = Field(default=None, max_length=255)
    description: Optional[str] = Field(default=None, max_length=500)
    priority: Literal["low", "medium", "high", "critical"] = "medium"
    migration_status: Literal["pending", "in_progress", "review", "completed"] = "pending"
    has_rxjs: bool = False
    has_ngrx: bool = False
    complexity_score: int = Field(default=5, ge=1, le=10)


class ComponentCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    component_type: Literal["atom", "molecule", "organism", "page"]
    angular_path: str = Field(..., max_length=255)
    react_path: Optional[str] = Field(default=None, max_length=255)
    description: Optional[str] = Field(default=None, max_length=500)
    priority: Literal["low", "medium", "high", "critical"] = "medium"
    migration_status: Literal["pending", "in_progress", "review", "completed"] = "pending"
    has_rxjs: bool = False
    has_ngrx: bool = False
    complexity_score: int = Field(default=5, ge=1, le=10)


class ComponentUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    component_type: Optional[Literal["atom", "molecule", "organism", "page"]] = None
    angular_path: Optional[str] = Field(default=None, max_length=255)
    react_path: Optional[str] = Field(default=None, max_length=255)
    description: Optional[str] = Field(default=None, max_length=500)
    priority: Optional[Literal["low", "medium", "high", "critical"]] = None
    migration_status: Optional[Literal["pending", "in_progress", "review", "completed"]] = None
    has_rxjs: Optional[bool] = None
    has_ngrx: Optional[bool] = None
    complexity_score: Optional[int] = Field(default=None, ge=1, le=10)


class ComponentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    component_type: Literal["atom", "molecule", "organism", "page"]
    angular_path: str
    react_path: Optional[str] = None
    description: Optional[str] = None
    priority: Literal["low", "medium", "high", "critical"]
    migration_status: Literal["pending", "in_progress", "review", "completed"]
    has_rxjs: bool
    has_ngrx: bool
    complexity_score: int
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
class MigrationTaskCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=150)
    component_id: str
    task_type: Literal["conversion", "testing", "documentation", "review"]
    description: Optional[str] = Field(default=None, max_length=1000)
    status: Literal["todo", "in_progress", "blocked", "done"] = "todo"
    estimated_hours: Optional[float] = Field(default=None, ge=0.5, le=100)
    actual_hours: Optional[float] = Field(default=None, ge=0, le=500)
    assignee: Optional[str] = Field(default=None, max_length=100)
    notes: Optional[str] = Field(default=None, max_length=2000)


class MigrationTaskUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=150)
    task_type: Optional[Literal["conversion", "testing", "documentation", "review"]] = None
    description: Optional[str] = Field(default=None, max_length=1000)
    status: Optional[Literal["todo", "in_progress", "blocked", "done"]] = None
    estimated_hours: Optional[float] = Field(default=None, ge=0.5, le=100)
    actual_hours: Optional[float] = Field(default=None, ge=0, le=500)
    assignee: Optional[str] = Field(default=None, max_length=100)
    notes: Optional[str] = Field(default=None, max_length=2000)


class MigrationTaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    component_id: str
    component_name: str
    task_type: Literal["conversion", "testing", "documentation", "review"]
    description: Optional[str] = None
    status: Literal["todo", "in_progress", "blocked", "done"]
    estimated_hours: Optional[float] = None
    actual_hours: Optional[float] = None
    assignee: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class MigrationTaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[MigrationTaskResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class ComponentsByStatus(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    pending: int = 0
    in_progress: int = 0
    review: int = 0
    completed: int = 0


class ComponentsByType(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    atom: int = 0
    molecule: int = 0
    organism: int = 0
    page: int = 0


class TasksByStatus(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    todo: int = 0
    in_progress: int = 0
    blocked: int = 0
    done: int = 0


class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_components: int = 0
    components_by_status: ComponentsByStatus
    components_by_type: ComponentsByType
    total_tasks: int = 0
    tasks_by_status: TasksByStatus
    total_estimated_hours: float = 0.0
    total_actual_hours: float = 0.0
    completion_percentage: float = 0.0