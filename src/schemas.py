"""Pydantic schemas for request/response validation."""
from datetime import datetime, date
from typing import Optional, List, Literal, Any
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
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    sequence_number: int = Field(..., ge=1)
    start_date: Optional[date] = None
    end_date: Optional[date] = None


class WaveCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    sequence_number: int = Field(..., ge=1)
    start_date: Optional[date] = None
    end_date: Optional[date] = None


class WaveUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    sequence_number: Optional[int] = Field(default=None, ge=1)
    status: Optional[Literal['planned', 'in_progress', 'completed', 'cancelled']] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None


class WaveResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    sequence_number: int
    status: Literal['planned', 'in_progress', 'completed', 'cancelled']
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    application_count: int = 0
    created_at: datetime
    updated_at: datetime


# Application Schemas
class ApplicationBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=150)
    description: Optional[str] = Field(default=None, max_length=1000)
    environment: Literal['development', 'staging', 'production']
    wave_id: Optional[str] = None
    owner: Optional[str] = Field(default=None, max_length=100)
    source_infrastructure: Optional[str] = Field(default=None, max_length=200)
    target_infrastructure: Optional[str] = Field(default=None, max_length=200)
    scheduled_date: Optional[date] = None


class ApplicationCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=150)
    description: Optional[str] = Field(default=None, max_length=1000)
    environment: Literal['development', 'staging', 'production']
    wave_id: Optional[str] = None
    owner: Optional[str] = Field(default=None, max_length=100)
    source_infrastructure: Optional[str] = Field(default=None, max_length=200)
    target_infrastructure: Optional[str] = Field(default=None, max_length=200)
    scheduled_date: Optional[date] = None


class ApplicationUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=150)
    description: Optional[str] = Field(default=None, max_length=1000)
    environment: Optional[Literal['development', 'staging', 'production']] = None
    status: Optional[Literal['not_started', 'in_progress', 'migrated', 'failed', 'rolled_back']] = None
    wave_id: Optional[str] = None
    owner: Optional[str] = Field(default=None, max_length=100)
    source_infrastructure: Optional[str] = Field(default=None, max_length=200)
    target_infrastructure: Optional[str] = Field(default=None, max_length=200)
    scheduled_date: Optional[date] = None


class ApplicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    environment: Literal['development', 'staging', 'production']
    status: Literal['not_started', 'in_progress', 'migrated', 'failed', 'rolled_back']
    wave_id: Optional[str] = None
    wave_name: Optional[str] = None
    owner: Optional[str] = None
    source_infrastructure: Optional[str] = None
    target_infrastructure: Optional[str] = None
    scheduled_date: Optional[date] = None
    created_at: datetime
    updated_at: datetime


# Execution Schemas
class ExecutionCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    application_id: str
    notes: Optional[str] = Field(default=None, max_length=2000)


class ExecutionUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Optional[Literal['pending', 'running', 'success', 'failed', 'rolled_back']] = None
    notes: Optional[str] = Field(default=None, max_length=2000)
    error_message: Optional[str] = Field(default=None, max_length=2000)


class ExecutionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    execution_number: str
    application_id: str
    application_name: str
    wave_id: Optional[str] = None
    wave_name: Optional[str] = None
    status: Literal['pending', 'running', 'success', 'failed', 'rolled_back']
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    notes: Optional[str] = None
    error_message: Optional[str] = None
    created_at: datetime
    updated_at: datetime


# Paginated Response Schemas
class PaginatedWaveResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[WaveResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedApplicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ApplicationResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedExecutionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ExecutionResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schema
class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_applications: int = 0
    migrated_applications: int = 0
    in_progress_applications: int = 0
    failed_applications: int = 0
    not_started_applications: int = 0
    total_waves: int = 0
    active_waves: int = 0
    completed_waves: int = 0
    recent_executions: List[ExecutionResponse] = []