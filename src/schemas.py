from datetime import datetime, date
from typing import Optional, Literal
from pydantic import BaseModel, ConfigDict, Field


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None


# Component Schemas
class ComponentBase(BaseModel):
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    component_type: Literal["functional", "class"]
    state_type: Literal["redux", "context_api", "local_state"]
    complexity: int = Field(..., ge=1, le=10)
    estimated_hours: float = Field(..., ge=0.5)
    priority: Literal["critical", "high", "medium", "low"] = "medium"
    dependent_components: int = Field(default=0, ge=0)
    notes: Optional[str] = Field(default=None, max_length=2000)


class ComponentCreate(ComponentBase):
    assignee_id: Optional[str] = None


class ComponentUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    component_type: Optional[Literal["functional", "class"]] = None
    state_type: Optional[Literal["redux", "context_api", "local_state"]] = None
    complexity: Optional[int] = Field(default=None, ge=1, le=10)
    estimated_hours: Optional[float] = Field(default=None, ge=0.5)
    priority: Optional[Literal["critical", "high", "medium", "low"]] = None
    status: Optional[Literal["pending", "in_progress", "migrated", "testing", "completed"]] = None
    dependent_components: Optional[int] = Field(default=None, ge=0)
    assignee_id: Optional[str] = None
    actual_hours: Optional[float] = Field(default=None, ge=0)
    notes: Optional[str] = Field(default=None, max_length=2000)


class ComponentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    name: str
    description: Optional[str] = None
    component_type: Literal["functional", "class"]
    state_type: Literal["redux", "context_api", "local_state"]
    complexity: int
    estimated_hours: float
    actual_hours: Optional[float] = None
    priority: Literal["critical", "high", "medium", "low"]
    status: Literal["pending", "in_progress", "migrated", "testing", "completed"]
    dependent_components: int
    assignee_id: Optional[str] = None
    assignee_name: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ComponentListResponse(BaseModel):
    items: list[ComponentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Developer Schemas
class DeveloperBase(BaseModel):
    name: str = Field(..., max_length=150)
    email: str = Field(..., max_length=255)
    skill_level: Literal["junior", "mid", "senior", "lead"]


class DeveloperCreate(DeveloperBase):
    angular_experience: bool = False
    react_experience: bool = True
    max_weekly_hours: int = Field(default=40, ge=1, le=60)
    is_active: bool = True


class DeveloperUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=150)
    email: Optional[str] = Field(default=None, max_length=255)
    skill_level: Optional[Literal["junior", "mid", "senior", "lead"]] = None
    angular_experience: Optional[bool] = None
    react_experience: Optional[bool] = None
    max_weekly_hours: Optional[int] = Field(default=None, ge=1, le=60)
    is_active: Optional[bool] = None


class DeveloperResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    name: str
    email: str
    skill_level: Literal["junior", "mid", "senior", "lead"]
    angular_experience: bool
    react_experience: bool
    max_weekly_hours: int
    is_active: bool
    assigned_components_count: int
    created_at: datetime
    updated_at: datetime


class DeveloperListResponse(BaseModel):
    items: list[DeveloperResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Migration Task Schemas
class MigrationTaskBase(BaseModel):
    title: str = Field(..., max_length=300)
    description: Optional[str] = Field(default=None, max_length=2000)
    phase: Literal["foundation", "quick_wins", "state_management", "context_api", "local_state", "optimization", "testing"]


class MigrationTaskCreate(MigrationTaskBase):
    component_id: str
    developer_id: Optional[str] = None
    due_date: Optional[date] = None


class MigrationTaskUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=300)
    description: Optional[str] = Field(default=None, max_length=2000)
    component_id: Optional[str] = None
    developer_id: Optional[str] = None
    phase: Optional[Literal["foundation", "quick_wins", "state_management", "context_api", "local_state", "optimization", "testing"]] = None
    status: Optional[Literal["todo", "in_progress", "review", "done", "blocked"]] = None
    due_date: Optional[date] = None


class MigrationTaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    title: str
    description: Optional[str] = None
    component_id: str
    component_name: str
    developer_id: Optional[str] = None
    developer_name: Optional[str] = None
    phase: Literal["foundation", "quick_wins", "state_management", "context_api", "local_state", "optimization", "testing"]
    status: Literal["todo", "in_progress", "review", "done", "blocked"]
    due_date: Optional[date] = None
    is_overdue: bool
    created_at: datetime
    updated_at: datetime


class MigrationTaskListResponse(BaseModel):
    items: list[MigrationTaskResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Stats
class ComponentsByStatus(BaseModel):
    pending: int = 0
    in_progress: int = 0
    migrated: int = 0
    testing: int = 0
    completed: int = 0


class ComponentsByStateType(BaseModel):
    redux: int = 0
    context_api: int = 0
    local_state: int = 0


class TasksByStatus(BaseModel):
    todo: int = 0
    in_progress: int = 0
    review: int = 0
    done: int = 0
    blocked: int = 0


class DashboardStats(BaseModel):
    total_components: int
    components_by_status: ComponentsByStatus
    components_by_state_type: ComponentsByStateType
    total_estimated_hours: float
    total_actual_hours: float
    completion_percentage: float
    active_developers: int
    tasks_by_status: TasksByStatus
    overdue_tasks_count: int