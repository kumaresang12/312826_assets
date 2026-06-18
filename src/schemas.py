from datetime import datetime, date
from typing import Optional, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Wave Schemas
class WaveBase(BaseModel):
    name: str = Field(..., max_length=100)
    wave_number: int = Field(..., ge=1, le=10)
    description: Optional[str] = Field(default=None, max_length=500)
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    status: Literal["planned", "in_progress", "completed", "on_hold"] = "planned"


class WaveCreate(BaseModel):
    name: str = Field(..., max_length=100)
    wave_number: int = Field(..., ge=1, le=10)
    description: Optional[str] = Field(default=None, max_length=500)
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    status: Literal["planned", "in_progress", "completed", "on_hold"] = "planned"


class WaveUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    status: Optional[Literal["planned", "in_progress", "completed", "on_hold"]] = None


class WaveResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    wave_number: int
    description: Optional[str] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    status: Literal["planned", "in_progress", "completed", "on_hold"]
    application_count: int = 0
    created_at: datetime
    updated_at: datetime


class WaveListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[WaveResponse]
    total: int


# Application Schemas
class ApplicationBase(BaseModel):
    name: str = Field(..., max_length=150)
    description: Optional[str] = Field(default=None, max_length=1000)
    wave_id: str
    tier: Literal["tier_1", "tier_2", "tier_3"]
    migration_strategy: Literal["rehost", "replatform", "refactor", "retire", "retain"] = "replatform"
    owner: Optional[str] = Field(default=None, max_length=100)
    tech_stack: Optional[str] = Field(default=None, max_length=255)
    dependencies: Optional[str] = Field(default=None, max_length=500)
    status: Literal["not_started", "in_progress", "migrated", "validated", "retired"] = "not_started"


class ApplicationCreate(BaseModel):
    name: str = Field(..., max_length=150)
    description: Optional[str] = Field(default=None, max_length=1000)
    wave_id: str
    tier: Literal["tier_1", "tier_2", "tier_3"]
    migration_strategy: Literal["rehost", "replatform", "refactor", "retire", "retain"] = "replatform"
    owner: Optional[str] = Field(default=None, max_length=100)
    tech_stack: Optional[str] = Field(default=None, max_length=255)
    dependencies: Optional[str] = Field(default=None, max_length=500)
    status: Literal["not_started", "in_progress", "migrated", "validated", "retired"] = "not_started"


class ApplicationUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=150)
    description: Optional[str] = Field(default=None, max_length=1000)
    wave_id: Optional[str] = None
    tier: Optional[Literal["tier_1", "tier_2", "tier_3"]] = None
    migration_strategy: Optional[Literal["rehost", "replatform", "refactor", "retire", "retain"]] = None
    owner: Optional[str] = Field(default=None, max_length=100)
    tech_stack: Optional[str] = Field(default=None, max_length=255)
    dependencies: Optional[str] = Field(default=None, max_length=500)
    status: Optional[Literal["not_started", "in_progress", "migrated", "validated", "retired"]] = None


class ApplicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    wave_id: str
    wave_name: str = ""
    tier: Literal["tier_1", "tier_2", "tier_3"]
    migration_strategy: Literal["rehost", "replatform", "refactor", "retire", "retain"]
    owner: Optional[str] = None
    tech_stack: Optional[str] = None
    dependencies: Optional[str] = None
    status: Literal["not_started", "in_progress", "migrated", "validated", "retired"]
    task_count: int = 0
    created_at: datetime
    updated_at: datetime


class ApplicationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[ApplicationResponse]
    total: int
    page: int
    page_size: int


# Task Schemas
class TaskBase(BaseModel):
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    application_id: str
    priority: Literal["low", "medium", "high", "critical"] = "medium"
    status: Literal["pending", "in_progress", "completed", "blocked", "failed"] = "pending"
    assignee: Optional[str] = Field(default=None, max_length=100)
    due_date: Optional[date] = None
    notes: Optional[str] = Field(default=None, max_length=1000)


class TaskCreate(BaseModel):
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    application_id: str
    priority: Literal["low", "medium", "high", "critical"] = "medium"
    status: Literal["pending", "in_progress", "completed", "blocked", "failed"] = "pending"
    assignee: Optional[str] = Field(default=None, max_length=100)
    due_date: Optional[date] = None
    notes: Optional[str] = Field(default=None, max_length=1000)


class TaskUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    application_id: Optional[str] = None
    priority: Optional[Literal["low", "medium", "high", "critical"]] = None
    status: Optional[Literal["pending", "in_progress", "completed", "blocked", "failed"]] = None
    assignee: Optional[str] = Field(default=None, max_length=100)
    due_date: Optional[date] = None
    notes: Optional[str] = Field(default=None, max_length=1000)


class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    description: Optional[str] = None
    application_id: str
    application_name: str = ""
    priority: Literal["low", "medium", "high", "critical"]
    status: Literal["pending", "in_progress", "completed", "blocked", "failed"]
    assignee: Optional[str] = None
    due_date: Optional[date] = None
    notes: Optional[str] = None
    is_overdue: bool = False
    created_at: datetime
    updated_at: datetime


class TaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[TaskResponse]
    total: int
    page: int
    page_size: int


# Dashboard Schemas
class ApplicationsByStatus(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    not_started: int = 0
    in_progress: int = 0
    migrated: int = 0
    validated: int = 0
    retired: int = 0


class WavesByStatus(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    planned: int = 0
    in_progress: int = 0
    completed: int = 0
    on_hold: int = 0


class TasksByStatus(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    pending: int = 0
    in_progress: int = 0
    completed: int = 0
    blocked: int = 0
    failed: int = 0


class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_applications: int = 0
    applications_by_status: ApplicationsByStatus
    total_waves: int = 0
    waves_by_status: WavesByStatus
    total_tasks: int = 0
    tasks_by_status: TasksByStatus
    overdue_tasks: int = 0
    migration_progress_percent: float = 0.0