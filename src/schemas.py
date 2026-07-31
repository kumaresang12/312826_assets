from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict, field_validator


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Component Schemas
class ComponentBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=150)
    angular_path: str = Field(..., max_length=500)
    react_path: Optional[str] = Field(None, max_length=500)
    component_type: Literal["presentational", "container", "smart", "shared", "legacy"]
    status: Literal["pending", "in_progress", "testing", "completed", "blocked"] = "pending"
    phase: int = Field(..., ge=0, le=4)
    priority: Literal["low", "medium", "high", "critical"]
    complexity_score: int = Field(..., ge=1, le=10)
    test_coverage: Optional[float] = Field(None, ge=0, le=100)
    assigned_to: Optional[str] = None
    notes: Optional[str] = Field(None, max_length=2000)


class ComponentCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=150)
    angular_path: str = Field(..., max_length=500)
    react_path: Optional[str] = Field(None, max_length=500)
    component_type: Literal["presentational", "container", "smart", "shared", "legacy"]
    status: Literal["pending", "in_progress", "testing", "completed", "blocked"] = "pending"
    phase: int = Field(..., ge=0, le=4)
    priority: Literal["low", "medium", "high", "critical"]
    complexity_score: int = Field(..., ge=1, le=10)
    test_coverage: Optional[float] = Field(None, ge=0, le=100)
    assigned_to: Optional[str] = None
    notes: Optional[str] = Field(None, max_length=2000)


class ComponentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(None, max_length=150)
    angular_path: Optional[str] = Field(None, max_length=500)
    react_path: Optional[str] = Field(None, max_length=500)
    component_type: Optional[Literal["presentational", "container", "smart", "shared", "legacy"]] = None
    status: Optional[Literal["pending", "in_progress", "testing", "completed", "blocked"]] = None
    phase: Optional[int] = Field(None, ge=0, le=4)
    priority: Optional[Literal["low", "medium", "high", "critical"]] = None
    complexity_score: Optional[int] = Field(None, ge=1, le=10)
    test_coverage: Optional[float] = Field(None, ge=0, le=100)
    assigned_to: Optional[str] = None
    notes: Optional[str] = Field(None, max_length=2000)


class ComponentResponse(ComponentBase):
    id: str
    created_at: datetime
    updated_at: datetime


class ComponentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ComponentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# TeamMember Schemas
class TeamMemberBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    email: str = Field(..., max_length=255)
    role: Literal["developer", "lead", "architect", "qa"]
    react_proficiency: int = Field(..., ge=1, le=5)
    angular_proficiency: int = Field(..., ge=1, le=5)
    is_active: bool = True


class TeamMemberCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    email: str = Field(..., max_length=255)
    role: Literal["developer", "lead", "architect", "qa"]
    react_proficiency: int = Field(..., ge=1, le=5)
    angular_proficiency: int = Field(..., ge=1, le=5)
    is_active: bool = True


class TeamMemberUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(None, max_length=100)
    email: Optional[str] = Field(None, max_length=255)
    role: Optional[Literal["developer", "lead", "architect", "qa"]] = None
    react_proficiency: Optional[int] = Field(None, ge=1, le=5)
    angular_proficiency: Optional[int] = Field(None, ge=1, le=5)
    is_active: Optional[bool] = None


class TeamMemberResponse(TeamMemberBase):
    id: str
    components_completed: int = 0
    created_at: datetime
    updated_at: datetime


class TeamMemberListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TeamMemberResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# MigrationTask Schemas
class MigrationTaskBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(None, max_length=2000)
    component_id: Optional[str] = None
    assigned_to: Optional[str] = None
    status: Literal["todo", "in_progress", "review", "done", "blocked"] = "todo"
    priority: Literal["low", "medium", "high", "critical"]
    estimated_hours: Optional[float] = Field(None, ge=0)
    actual_hours: Optional[float] = Field(None, ge=0)
    due_date: Optional[date] = None


class MigrationTaskCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(None, max_length=2000)
    component_id: Optional[str] = None
    assigned_to: Optional[str] = None
    status: Literal["todo", "in_progress", "review", "done", "blocked"] = "todo"
    priority: Literal["low", "medium", "high", "critical"]
    estimated_hours: Optional[float] = Field(None, ge=0)
    actual_hours: Optional[float] = Field(None, ge=0)
    due_date: Optional[date] = None


class MigrationTaskUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(None, max_length=200)
    description: Optional[str] = Field(None, max_length=2000)
    component_id: Optional[str] = None
    assigned_to: Optional[str] = None
    status: Optional[Literal["todo", "in_progress", "review", "done", "blocked"]] = None
    priority: Optional[Literal["low", "medium", "high", "critical"]] = None
    estimated_hours: Optional[float] = Field(None, ge=0)
    actual_hours: Optional[float] = Field(None, ge=0)
    due_date: Optional[date] = None


class MigrationTaskResponse(MigrationTaskBase):
    id: str
    task_number: str
    is_overdue: bool = False
    created_at: datetime
    updated_at: datetime


class MigrationTaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MigrationTaskResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Stats
class ComponentsByStatus(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    pending: int = 0
    in_progress: int = 0
    testing: int = 0
    completed: int = 0
    blocked: int = 0


class ComponentsByType(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    presentational: int = 0
    container: int = 0
    smart: int = 0
    shared: int = 0
    legacy: int = 0


class TasksByStatus(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    todo: int = 0
    in_progress: int = 0
    review: int = 0
    done: int = 0
    blocked: int = 0


class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_components: int
    components_by_status: ComponentsByStatus
    components_by_type: ComponentsByType
    total_team_members: int
    active_team_members: int
    total_tasks: int
    tasks_by_status: TasksByStatus
    overdue_tasks: int
    avg_react_proficiency: float
    completion_percentage: float