"""Pydantic schemas for request/response validation."""
from datetime import datetime, date
from typing import Optional, List, Any, Literal
from pydantic import BaseModel, Field, ConfigDict


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Application Schemas
class ApplicationBase(BaseModel):
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    owner: str = Field(..., max_length=100)
    target_environment: Literal["development", "staging", "production"]
    priority: int = Field(default=3, ge=1, le=5)
    wave_id: Optional[str] = None
    dependencies: Optional[str] = Field(default=None, max_length=500)
    notes: Optional[str] = Field(default=None, max_length=2000)


class ApplicationCreate(ApplicationBase):
    pass


class ApplicationUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    owner: Optional[str] = Field(default=None, max_length=100)
    target_environment: Optional[Literal["development", "staging", "production"]] = None
    status: Optional[Literal["pending", "in_progress", "migrated", "failed", "rollback"]] = None
    priority: Optional[int] = Field(default=None, ge=1, le=5)
    wave_id: Optional[str] = None
    dependencies: Optional[str] = Field(default=None, max_length=500)
    notes: Optional[str] = Field(default=None, max_length=2000)


class ApplicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    owner: str
    target_environment: Literal["development", "staging", "production"]
    status: Literal["pending", "in_progress", "migrated", "failed", "rollback"]
    priority: int
    wave_id: Optional[str] = None
    wave_name: Optional[str] = None
    dependencies: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ApplicationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ApplicationResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Wave Schemas
class WaveBase(BaseModel):
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    sequence_order: int = Field(..., ge=1)
    start_date: date
    end_date: date


class WaveCreate(WaveBase):
    pass


class WaveUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    sequence_order: Optional[int] = Field(default=None, ge=1)
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    status: Optional[Literal["planned", "active", "completed", "cancelled"]] = None


class WaveResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    sequence_order: int
    start_date: date
    end_date: date
    status: Literal["planned", "active", "completed", "cancelled"]
    application_count: int
    created_at: datetime
    updated_at: datetime


class WaveListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[WaveResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Execution Schemas
class ExecutionCreate(BaseModel):
    application_id: str
    wave_id: Optional[str] = None
    notes: Optional[str] = Field(default=None, max_length=1000)


class ExecutionUpdate(BaseModel):
    status: Optional[Literal["queued", "running", "completed", "failed", "cancelled"]] = None
    error_message: Optional[str] = Field(default=None, max_length=2000)
    notes: Optional[str] = Field(default=None, max_length=1000)


class ExecutionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    execution_number: str
    application_id: str
    application_name: str
    wave_id: Optional[str] = None
    wave_name: Optional[str] = None
    status: Literal["queued", "running", "completed", "failed", "cancelled"]
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    duration_minutes: Optional[int] = None
    error_message: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ExecutionListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ExecutionResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class ApplicationsByStatus(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    pending: int = 0
    in_progress: int = 0
    migrated: int = 0
    failed: int = 0
    rollback: int = 0


class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_applications: int
    applications_by_status: ApplicationsByStatus
    total_waves: int
    active_waves: int
    recent_executions: List[ExecutionResponse]