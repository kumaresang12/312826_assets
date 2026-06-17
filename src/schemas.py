from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, Literal, Any
from datetime import datetime, date


class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Wave schemas
class WaveBase(BaseModel):
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    sequence_order: int = Field(..., ge=1)
    start_date: date
    end_date: Optional[date] = None


class WaveCreate(WaveBase):
    pass


class WaveUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    sequence_order: Optional[int] = Field(default=None, ge=1)
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    status: Optional[Literal["planned", "in_progress", "completed", "cancelled"]] = None


class WaveResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    name: str
    description: Optional[str] = None
    sequence_order: int
    start_date: date
    end_date: Optional[date] = None
    status: Literal["planned", "in_progress", "completed", "cancelled"]
    application_count: int = 0
    created_at: datetime
    updated_at: datetime


# Application schemas
class ApplicationBase(BaseModel):
    name: str = Field(..., max_length=150)
    description: Optional[str] = Field(default=None, max_length=1000)
    owner: Optional[str] = Field(default=None, max_length=100)
    criticality: Literal["low", "medium", "high", "critical"]
    source_environment: Optional[str] = Field(default=None, max_length=100)
    target_environment: Optional[str] = Field(default=None, max_length=100)


class ApplicationCreate(ApplicationBase):
    wave_id: Optional[str] = None


class ApplicationUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=150)
    description: Optional[str] = Field(default=None, max_length=1000)
    owner: Optional[str] = Field(default=None, max_length=100)
    criticality: Optional[Literal["low", "medium", "high", "critical"]] = None
    status: Optional[Literal["not_started", "in_progress", "migrated", "failed", "on_hold"]] = None
    wave_id: Optional[str] = None
    source_environment: Optional[str] = Field(default=None, max_length=100)
    target_environment: Optional[str] = Field(default=None, max_length=100)


class ApplicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    name: str
    description: Optional[str] = None
    owner: Optional[str] = None
    criticality: Literal["low", "medium", "high", "critical"]
    status: Literal["not_started", "in_progress", "migrated", "failed", "on_hold"]
    wave_id: Optional[str] = None
    wave_name: Optional[str] = None
    source_environment: Optional[str] = None
    target_environment: Optional[str] = None
    created_at: datetime
    updated_at: datetime


# Migration Task schemas
class MigrationTaskBase(BaseModel):
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    assigned_to: Optional[str] = Field(default=None, max_length=100)
    due_date: Optional[date] = None


class MigrationTaskCreate(MigrationTaskBase):
    application_id: str


class MigrationTaskUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    assigned_to: Optional[str] = Field(default=None, max_length=100)
    status: Optional[Literal["pending", "in_progress", "completed", "blocked", "failed"]] = None
    due_date: Optional[date] = None


class MigrationTaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    title: str
    description: Optional[str] = None
    application_id: str
    application_name: str
    assigned_to: Optional[str] = None
    status: Literal["pending", "in_progress", "completed", "blocked", "failed"]
    due_date: Optional[date] = None
    is_overdue: bool = False
    created_at: datetime
    updated_at: datetime


# Paginated response schemas
class PaginatedWaveResponse(BaseModel):
    items: list[WaveResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedApplicationResponse(BaseModel):
    items: list[ApplicationResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedMigrationTaskResponse(BaseModel):
    items: list[MigrationTaskResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard schemas
class DashboardSummary(BaseModel):
    total_applications: int = 0
    applications_migrated: int = 0
    applications_in_progress: int = 0
    applications_not_started: int = 0
    applications_failed: int = 0
    total_waves: int = 0
    active_waves: int = 0
    total_tasks: int = 0
    tasks_completed: int = 0
    tasks_overdue: int = 0