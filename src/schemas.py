from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, Literal
from datetime import datetime, date
from decimal import Decimal

# Error Response Schema
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None

# Migration Project Schemas
class MigrationProjectBase(BaseModel):
    name: str = Field(..., max_length=200)
    description: str
    status: Literal["planning", "in_progress", "completed", "on_hold"] = "planning"
    target_completion_date: date
    budget: Optional[Decimal] = Field(None, ge=0)
    team_size: Optional[int] = Field(None, ge=1)

class MigrationProjectCreate(MigrationProjectBase):
    pass

class MigrationProjectUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=200)
    description: Optional[str] = None
    status: Optional[Literal["planning", "in_progress", "completed", "on_hold"]] = None
    target_completion_date: Optional[date] = None
    budget: Optional[Decimal] = Field(None, ge=0)
    team_size: Optional[int] = Field(None, ge=1)

class MigrationProjectResponse(MigrationProjectBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    progress_percentage: int = Field(..., ge=0, le=100)
    created_at: datetime
    updated_at: datetime

# Migration Phase Schemas
class MigrationPhaseBase(BaseModel):
    project_id: str
    name: str = Field(..., max_length=200)
    description: Optional[str] = None
    phase_number: int = Field(..., ge=1)
    status: Literal["not_started", "in_progress", "completed", "blocked"] = "not_started"
    start_date: date
    end_date: date

class MigrationPhaseCreate(MigrationPhaseBase):
    pass

class MigrationPhaseUpdate(BaseModel):
    project_id: Optional[str] = None
    name: Optional[str] = Field(None, max_length=200)
    description: Optional[str] = None
    phase_number: Optional[int] = Field(None, ge=1)
    status: Optional[Literal["not_started", "in_progress", "completed", "blocked"]] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None

class MigrationPhaseResponse(MigrationPhaseBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    progress_percentage: int = Field(..., ge=0, le=100)
    component_count: int
    created_at: datetime
    updated_at: datetime

# Component Schemas
class ComponentBase(BaseModel):
    project_id: str
    phase_id: Optional[str] = None
    name: str = Field(..., max_length=200)
    component_type: Literal["component", "service", "pipe", "directive", "module"]
    complexity: Literal["low", "medium", "high"]
    status: Literal["not_started", "in_progress", "completed", "testing", "blocked"] = "not_started"
    angular_path: Optional[str] = None
    react_path: Optional[str] = None
    estimated_hours: Optional[int] = Field(None, ge=0)
    actual_hours: Optional[int] = Field(None, ge=0)
    notes: Optional[str] = None
    assigned_developer: Optional[str] = Field(None, max_length=100)

class ComponentCreate(ComponentBase):
    pass

class ComponentUpdate(BaseModel):
    project_id: Optional[str] = None
    phase_id: Optional[str] = None
    name: Optional[str] = Field(None, max_length=200)
    component_type: Optional[Literal["component", "service", "pipe", "directive", "module"]] = None
    complexity: Optional[Literal["low", "medium", "high"]] = None
    status: Optional[Literal["not_started", "in_progress", "completed", "testing", "blocked"]] = None
    angular_path: Optional[str] = None
    react_path: Optional[str] = None
    estimated_hours: Optional[int] = Field(None, ge=0)
    actual_hours: Optional[int] = Field(None, ge=0)
    notes: Optional[str] = None
    assigned_developer: Optional[str] = Field(None, max_length=100)

class ComponentResponse(ComponentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime

# Dashboard Stats Schema
class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_projects: int
    active_projects: int
    completed_projects: int
    total_components: int
    migrated_components: int
    in_progress_components: int
    overall_progress: int = Field(..., ge=0, le=100)
    phases_by_status: dict[str, int]

# Paginated Response Schemas
class PaginatedMigrationProjectsResponse(BaseModel):
    items: list[MigrationProjectResponse]
    total: int
    page: int
    page_size: int

class PaginatedComponentsResponse(BaseModel):
    items: list[ComponentResponse]
    total: int
    page: int
    page_size: int