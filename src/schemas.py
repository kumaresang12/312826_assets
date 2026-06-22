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
    wave_number: int = Field(..., ge=1, le=10)
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    start_date: date
    end_date: date
    status: Literal["not_started", "in_progress", "completed", "blocked"] = "not_started"


class WaveCreate(WaveBase):
    pass


class WaveUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    status: Optional[Literal["not_started", "in_progress", "completed", "blocked"]] = None


class WaveResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    wave_number: int
    name: str
    description: Optional[str] = None
    start_date: date
    end_date: date
    status: Literal["not_started", "in_progress", "completed", "blocked"]
    application_count: int = 0
    completed_count: int = 0
    created_at: datetime
    updated_at: datetime


# Application Schemas
class ApplicationBase(BaseModel):
    app_code: str = Field(..., max_length=20)
    name: str = Field(..., max_length=150)
    description: Optional[str] = Field(default=None, max_length=500)
    database_type: Literal["oracle", "postgresql", "mysql", "mongodb", "sql_server"]
    data_size_gb: float = Field(..., ge=0)
    complexity: Literal["low", "medium", "high", "very_high"] = "medium"
    deployment_strategy: Literal["blue_green", "canary", "rolling", "parallel"] = "blue_green"
    dependencies: List[str] = Field(default_factory=list)
    wave_id: str
    target_platform: Literal["azure", "aws"] = "azure"
    rto_hours: int = Field(default=4, ge=1)
    rpo_minutes: int = Field(default=15, ge=1)


class ApplicationCreate(ApplicationBase):
    status: Optional[Literal["pending", "migrating", "validating", "completed", "failed", "rolled_back"]] = "pending"


class ApplicationUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=150)
    description: Optional[str] = Field(default=None, max_length=500)
    data_size_gb: Optional[float] = Field(default=None, ge=0)
    complexity: Optional[Literal["low", "medium", "high", "very_high"]] = None
    deployment_strategy: Optional[Literal["blue_green", "canary", "rolling", "parallel"]] = None
    dependencies: Optional[List[str]] = None
    wave_id: Optional[str] = None
    status: Optional[Literal["pending", "migrating", "validating", "completed", "failed", "rolled_back"]] = None
    target_platform: Optional[Literal["azure", "aws"]] = None
    rto_hours: Optional[int] = Field(default=None, ge=1)
    rpo_minutes: Optional[int] = Field(default=None, ge=1)


class ApplicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    app_code: str
    name: str
    description: Optional[str] = None
    database_type: Literal["oracle", "postgresql", "mysql", "mongodb", "sql_server"]
    data_size_gb: float
    complexity: Literal["low", "medium", "high", "very_high"]
    deployment_strategy: Literal["blue_green", "canary", "rolling", "parallel"]
    dependencies: List[str] = Field(default_factory=list)
    wave_id: str
    wave_name: Optional[str] = None
    status: Literal["pending", "migrating", "validating", "completed", "failed", "rolled_back"]
    target_platform: Literal["azure", "aws"]
    rto_hours: int
    rpo_minutes: int
    last_deployment_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class ApplicationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ApplicationResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Deployment Schemas
class DeploymentBase(BaseModel):
    application_id: str
    deployment_type: Literal["blue_green", "canary", "rolling", "parallel"]
    environment: Literal["development", "staging", "production"]
    version: Optional[str] = Field(default=None, max_length=50)
    notes: Optional[str] = Field(default=None, max_length=500)


class DeploymentCreate(DeploymentBase):
    pass


class DeploymentUpdate(BaseModel):
    status: Optional[Literal["pending", "running", "success", "failed", "rolled_back"]] = None
    notes: Optional[str] = Field(default=None, max_length=500)
    error_message: Optional[str] = Field(default=None, max_length=1000)


class DeploymentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    deployment_number: str
    application_id: str
    application_name: Optional[str] = None
    app_code: Optional[str] = None
    deployment_type: Literal["blue_green", "canary", "rolling", "parallel"]
    environment: Literal["development", "staging", "production"]
    version: Optional[str] = None
    status: Literal["pending", "running", "success", "failed", "rolled_back"]
    notes: Optional[str] = None
    error_message: Optional[str] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    duration_minutes: Optional[int] = None
    created_at: datetime
    updated_at: datetime


class DeploymentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[DeploymentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class RollbackRequest(BaseModel):
    reason: str = Field(..., max_length=500)


# Dashboard Schemas
class WaveSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    wave_id: str
    wave_number: int
    wave_name: str
    status: str
    application_count: int
    completed_count: int
    progress_percent: float


class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_applications: int
    completed_migrations: int
    in_progress_migrations: int
    pending_migrations: int
    failed_migrations: int
    total_data_size_gb: float
    migrated_data_size_gb: float
    active_deployments: int
    waves_summary: List[WaveSummary]