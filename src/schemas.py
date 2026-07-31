from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, ConfigDict, Field, field_validator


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
    description: Optional[str] = Field(None, max_length=1000)
    angular_path: str = Field(..., max_length=300)
    react_path: Optional[str] = Field(None, max_length=300)
    status: Literal["not_started", "in_progress", "in_review", "completed", "blocked"]
    phase: Literal["foundation", "feature_migration", "critical_path", "decommission"]
    complexity: Literal["low", "medium", "high"]
    estimated_hours: int = Field(..., ge=1, le=200)


class ComponentCreate(ComponentBase):
    assigned_to: Optional[str] = None
    notes: Optional[str] = Field(None, max_length=2000)


class ComponentUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=150)
    description: Optional[str] = Field(None, max_length=1000)
    angular_path: Optional[str] = Field(None, max_length=300)
    react_path: Optional[str] = Field(None, max_length=300)
    status: Optional[Literal["not_started", "in_progress", "in_review", "completed", "blocked"]] = None
    phase: Optional[Literal["foundation", "feature_migration", "critical_path", "decommission"]] = None
    complexity: Optional[Literal["low", "medium", "high"]] = None
    estimated_hours: Optional[int] = Field(None, ge=1, le=200)
    actual_hours: Optional[int] = Field(None, ge=0)
    assigned_to: Optional[str] = None
    test_coverage: Optional[float] = Field(None, ge=0, le=100)
    notes: Optional[str] = Field(None, max_length=2000)


class ComponentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    angular_path: str
    react_path: Optional[str] = None
    status: Literal["not_started", "in_progress", "in_review", "completed", "blocked"]
    phase: Literal["foundation", "feature_migration", "critical_path", "decommission"]
    complexity: Literal["low", "medium", "high"]
    estimated_hours: int
    actual_hours: Optional[int] = None
    assigned_to: Optional[str] = None
    assigned_to_name: Optional[str] = None
    test_coverage: Optional[float] = None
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


# Team Member Schemas
class TeamMemberBase(BaseModel):
    name: str = Field(..., max_length=100)
    email: str = Field(..., max_length=150)
    role: Literal["migration_lead", "technical_lead", "engineer", "contractor", "consultant"]
    certification_status: Literal["not_started", "in_progress", "certified"]
    availability_hours_per_week: int = Field(..., ge=0, le=50)


class TeamMemberCreate(TeamMemberBase):
    skills: Optional[str] = Field(None, max_length=500)
    is_active: bool = True


class TeamMemberUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    email: Optional[str] = Field(None, max_length=150)
    role: Optional[Literal["migration_lead", "technical_lead", "engineer", "contractor", "consultant"]] = None
    certification_status: Optional[Literal["not_started", "in_progress", "certified"]] = None
    skills: Optional[str] = Field(None, max_length=500)
    availability_hours_per_week: Optional[int] = Field(None, ge=0, le=50)
    is_active: Optional[bool] = None


class TeamMemberResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    role: Literal["migration_lead", "technical_lead", "engineer", "contractor", "consultant"]
    certification_status: Literal["not_started", "in_progress", "certified"]
    skills: Optional[str] = None
    availability_hours_per_week: int
    is_active: bool
    created_at: datetime
    updated_at: datetime


class TeamMemberListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TeamMemberResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Migration Task Schemas
class MigrationTaskBase(BaseModel):
    title: str = Field(..., max_length=200)
    status: Literal["todo", "in_progress", "in_review", "done", "blocked"]
    priority: Literal["low", "medium", "high", "critical"]


class MigrationTaskCreate(MigrationTaskBase):
    description: Optional[str] = Field(None, max_length=2000)
    component_id: Optional[str] = None
    assigned_to: Optional[str] = None
    due_date: Optional[date] = None
    estimated_hours: Optional[int] = Field(None, ge=1, le=100)


class MigrationTaskUpdate(BaseModel):
    title: Optional[str] = Field(None, max_length=200)
    description: Optional[str] = Field(None, max_length=2000)
    component_id: Optional[str] = None
    status: Optional[Literal["todo", "in_progress", "in_review", "done", "blocked"]] = None
    priority: Optional[Literal["low", "medium", "high", "critical"]] = None
    assigned_to: Optional[str] = None
    due_date: Optional[date] = None
    estimated_hours: Optional[int] = Field(None, ge=1, le=100)
    actual_hours: Optional[int] = Field(None, ge=0)


class MigrationTaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_number: str
    title: str
    description: Optional[str] = None
    component_id: Optional[str] = None
    component_name: Optional[str] = None
    status: Literal["todo", "in_progress", "in_review", "done", "blocked"]
    priority: Literal["low", "medium", "high", "critical"]
    assigned_to: Optional[str] = None
    assigned_to_name: Optional[str] = None
    due_date: Optional[date] = None
    is_overdue: bool
    estimated_hours: Optional[int] = None
    actual_hours: Optional[int] = None
    created_at: datetime
    updated_at: datetime


class MigrationTaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MigrationTaskResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Stats Schema
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_components: int
    components_completed: int
    components_in_progress: int
    components_blocked: int
    completion_percentage: float
    total_tasks: int
    tasks_completed: int
    tasks_overdue: int
    team_members_active: int
    team_members_certified: int
    total_estimated_hours: int
    total_actual_hours: int