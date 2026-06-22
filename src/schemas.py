from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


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
    start_date: date
    end_date: date
    priority: int = Field(default=5, ge=1, le=10)


class WaveCreate(WaveBase):
    pass


class WaveUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    status: Optional[Literal['planned', 'in_progress', 'completed', 'paused']] = None
    priority: Optional[int] = Field(default=None, ge=1, le=10)


class WaveResponse(WaveBase):
    id: str
    status: Literal['planned', 'in_progress', 'completed', 'paused']
    application_count: int = 0
    total_data_size_gb: float = 0.0
    progress_percent: int = 0
    created_at: datetime
    updated_at: datetime


# Application Schemas
class ApplicationBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    code: str = Field(..., max_length=20)
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    database_type: Literal['oracle', 'postgresql', 'mysql', 'mongodb', 'sql_server']
    data_size_gb: float = Field(..., ge=0)
    complexity: Literal['low', 'medium', 'high', 'very_high'] = 'medium'
    deployment_strategy: Literal['blue_green', 'rolling', 'canary', 'recreate'] = 'rolling'
    zero_downtime_required: bool = False


class ApplicationCreate(ApplicationBase):
    wave_id: Optional[str] = None
    dependencies: Optional[List[str]] = None


class ApplicationUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    database_type: Optional[Literal['oracle', 'postgresql', 'mysql', 'mongodb', 'sql_server']] = None
    data_size_gb: Optional[float] = Field(default=None, ge=0)
    complexity: Optional[Literal['low', 'medium', 'high', 'very_high']] = None
    wave_id: Optional[str] = None
    status: Optional[Literal['pending', 'in_progress', 'migrated', 'failed', 'rollback']] = None
    deployment_strategy: Optional[Literal['blue_green', 'rolling', 'canary', 'recreate']] = None
    zero_downtime_required: Optional[bool] = None
    dependencies: Optional[List[str]] = None


class ApplicationResponse(ApplicationBase):
    id: str
    wave_id: Optional[str] = None
    wave_name: Optional[str] = None
    status: Literal['pending', 'in_progress', 'migrated', 'failed', 'rollback']
    dependencies: List[str] = []
    last_deployment_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


# Deployment Schemas
class DeploymentCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    application_id: str
    deployment_type: Literal['blue_green', 'rolling', 'canary', 'recreate']
    notes: Optional[str] = Field(default=None, max_length=1000)


class DeploymentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    deployment_number: str
    application_id: str
    application_name: str
    application_code: str
    wave_id: Optional[str] = None
    wave_name: Optional[str] = None
    deployment_type: Literal['blue_green', 'rolling', 'canary', 'recreate']
    status: Literal['queued', 'running', 'success', 'failed', 'rolled_back']
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    duration_seconds: Optional[int] = None
    notes: Optional[str] = None
    rollback_reason: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class RollbackRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    reason: Optional[str] = Field(default=None, max_length=500)


# Dashboard Schemas
class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_applications: int
    migrated_applications: int
    in_progress_applications: int
    pending_applications: int
    failed_applications: int
    total_data_size_gb: float
    migrated_data_size_gb: float
    total_waves: int
    completed_waves: int
    active_waves: int
    recent_deployments: List[DeploymentResponse]
    overall_progress_percent: int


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


class PaginatedDeploymentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[DeploymentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int