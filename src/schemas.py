from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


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
    phase: Literal["foundation", "pilot", "accelerated", "completion"]
    priority: int = Field(..., ge=1, le=10)


class ModuleCreate(ModuleBase):
    traffic_percentage: Optional[int] = Field(default=None, ge=0, le=100)
    target_fcp_ms: Optional[int] = Field(default=None, ge=0)
    target_tti_ms: Optional[int] = Field(default=None, ge=0)
    assigned_developer: Optional[str] = Field(default=None, max_length=100)


class ModuleUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    phase: Optional[Literal["foundation", "pilot", "accelerated", "completion"]] = None
    status: Optional[Literal["pending", "in_progress", "completed", "blocked"]] = None
    priority: Optional[int] = Field(default=None, ge=1, le=10)
    traffic_percentage: Optional[int] = Field(default=None, ge=0, le=100)
    progress: Optional[int] = Field(default=None, ge=0, le=100)
    target_fcp_ms: Optional[int] = Field(default=None, ge=0)
    target_tti_ms: Optional[int] = Field(default=None, ge=0)
    actual_fcp_ms: Optional[int] = Field(default=None, ge=0)
    actual_tti_ms: Optional[int] = Field(default=None, ge=0)
    assigned_developer: Optional[str] = Field(default=None, max_length=100)


class ModuleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    phase: Literal["foundation", "pilot", "accelerated", "completion"]
    status: Literal["pending", "in_progress", "completed", "blocked"]
    priority: int
    traffic_percentage: int
    progress: int
    target_fcp_ms: int
    target_tti_ms: int
    actual_fcp_ms: Optional[int] = None
    actual_tti_ms: Optional[int] = None
    assigned_developer: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ModuleListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ModuleResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Sprint Schemas
class SprintBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    goal: Optional[str] = Field(default=None, max_length=500)
    start_date: date
    end_date: date


class SprintCreate(SprintBase):
    velocity_target: Optional[int] = Field(default=None, ge=0)


class SprintUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    goal: Optional[str] = Field(default=None, max_length=500)
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    status: Optional[Literal["planned", "active", "completed"]] = None
    velocity_target: Optional[int] = Field(default=None, ge=0)
    velocity_actual: Optional[int] = Field(default=None, ge=0)


class SprintResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    goal: Optional[str] = None
    start_date: date
    end_date: date
    status: Literal["planned", "active", "completed"]
    velocity_target: int
    velocity_actual: Optional[int] = None
    created_at: datetime
    updated_at: datetime


class SprintListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[SprintResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Incident Schemas
class IncidentBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    severity: Literal["critical", "major", "minor"]
    module_id: str


class IncidentCreate(IncidentBase):
    root_cause: Optional[str] = Field(default=None, max_length=1000)
    resolution: Optional[str] = Field(default=None, max_length=1000)


class IncidentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    severity: Optional[Literal["critical", "major", "minor"]] = None
    status: Optional[Literal["open", "investigating", "resolved", "closed"]] = None
    module_id: Optional[str] = None
    root_cause: Optional[str] = Field(default=None, max_length=1000)
    resolution: Optional[str] = Field(default=None, max_length=1000)
    resolved_at: Optional[datetime] = None


class IncidentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    incident_number: str
    title: str
    description: Optional[str] = None
    severity: Literal["critical", "major", "minor"]
    status: Literal["open", "investigating", "resolved", "closed"]
    module_id: str
    module_name: str
    root_cause: Optional[str] = None
    resolution: Optional[str] = None
    resolved_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class IncidentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[IncidentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_modules: int
    modules_completed: int
    modules_in_progress: int
    modules_blocked: int
    overall_progress: int
    total_incidents: int
    open_incidents: int
    critical_incidents: int
    current_sprint: Optional[str] = None
    current_sprint_status: Optional[str] = None
    avg_fcp_ms: Optional[int] = None
    avg_tti_ms: Optional[int] = None