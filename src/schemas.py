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
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    wave_number: int = Field(..., ge=1, le=10)
    start_date: date
    end_date: date
    status: Literal["planned", "in_progress", "completed", "on_hold"] = "planned"


class WaveCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    wave_number: int = Field(..., ge=1, le=10)
    start_date: date
    end_date: date
    status: Literal["planned", "in_progress", "completed", "on_hold"] = "planned"


class WaveUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    status: Optional[Literal["planned", "in_progress", "completed", "on_hold"]] = None


class WaveResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    wave_number: int
    start_date: date
    end_date: date
    status: Literal["planned", "in_progress", "completed", "on_hold"]
    application_count: int = 0
    created_at: datetime
    updated_at: datetime


# Application Schemas
class ApplicationBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    app_code: str = Field(..., max_length=20)
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    database_type: Literal["oracle", "sql_server", "postgresql", "mysql", "mongodb"]
    data_volume_gb: float = Field(..., ge=0)
    complexity: Literal["low", "medium", "high", "very_high"]
    wave_id: Optional[str] = None
    deployment_strategy: Literal["blue_green", "canary", "rolling", "recreate"] = "rolling"
    requires_zero_downtime: bool = False
    dependencies: List[str] = Field(default_factory=list)
    status: Literal["pending", "in_progress", "migrated", "validated", "failed"] = "pending"


class ApplicationCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    app_code: str = Field(..., max_length=20)
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    database_type: Literal["oracle", "sql_server", "postgresql", "mysql", "mongodb"]
    data_volume_gb: float = Field(..., ge=0)
    complexity: Literal["low", "medium", "high", "very_high"]
    wave_id: Optional[str] = None
    deployment_strategy: Literal["blue_green", "canary", "rolling", "recreate"] = "rolling"
    requires_zero_downtime: bool = False
    dependencies: List[str] = Field(default_factory=list)
    status: Literal["pending", "in_progress", "migrated", "validated", "failed"] = "pending"


class ApplicationUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    data_volume_gb: Optional[float] = Field(default=None, ge=0)
    complexity: Optional[Literal["low", "medium", "high", "very_high"]] = None
    wave_id: Optional[str] = None
    deployment_strategy: Optional[Literal["blue_green", "canary", "rolling", "recreate"]] = None
    requires_zero_downtime: Optional[bool] = None
    dependencies: Optional[List[str]] = None
    status: Optional[Literal["pending", "in_progress", "migrated", "validated", "failed"]] = None


class ApplicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    app_code: str
    name: str
    description: Optional[str] = None
    database_type: Literal["oracle", "sql_server", "postgresql", "mysql", "mongodb"]
    data_volume_gb: float
    complexity: Literal["low", "medium", "high", "very_high"]
    wave_id: Optional[str] = None
    wave_name: Optional[str] = None
    deployment_strategy: Literal["blue_green", "canary", "rolling", "recreate"]
    requires_zero_downtime: bool
    dependencies: List[str]
    status: Literal["pending", "in_progress", "migrated", "validated", "failed"]
    created_at: datetime
    updated_at: datetime


# Deployment Schemas
class DeploymentCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    application_id: str
    deployment_type: Literal["blue_green", "canary", "rolling", "recreate"]
    target_environment: Literal["staging", "production"]
    version: Optional[str] = Field(default=None, max_length=50)
    notes: Optional[str] = Field(default=None, max_length=1000)


class DeploymentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Optional[Literal["queued", "running", "succeeded", "failed", "rolled_back"]] = None
    notes: Optional[str] = Field(default=None, max_length=1000)
    completed_at: Optional[datetime] = None


class DeploymentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_id: str
    application_name: str
    deployment_type: Literal["blue_green", "canary", "rolling", "recreate"]
    target_environment: Literal["staging", "production"]
    version: Optional[str] = None
    status: Literal["queued", "running", "succeeded", "failed", "rolled_back"]
    notes: Optional[str] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    rollback_reason: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class RollbackRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    reason: str = Field(..., max_length=500)


# Validation Schemas
class ValidationCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    application_id: str
    deployment_id: Optional[str] = None
    validation_type: Literal["data_consistency", "performance", "integration", "security"]
    notes: Optional[str] = Field(default=None, max_length=1000)


class ValidationUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Optional[Literal["pending", "running", "passed", "failed"]] = None
    result_details: Optional[str] = Field(default=None, max_length=2000)
    executed_at: Optional[datetime] = None


class ValidationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_id: str
    application_name: str
    deployment_id: Optional[str] = None
    validation_type: Literal["data_consistency", "performance", "integration", "security"]
    status: Literal["pending", "running", "passed", "failed"]
    result_details: Optional[str] = None
    notes: Optional[str] = None
    executed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


# Pagination Response Schemas
class WaveListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[WaveResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class ApplicationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ApplicationResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class DeploymentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[DeploymentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class ValidationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ValidationResponse]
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
    validated: int = 0
    failed: int = 0


class WavesByStatus(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    planned: int = 0
    in_progress: int = 0
    completed: int = 0
    on_hold: int = 0


class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_applications: int
    applications_by_status: ApplicationsByStatus
    total_waves: int
    waves_by_status: WavesByStatus
    total_data_volume_gb: float
    recent_deployments: List[DeploymentResponse]
    recent_validations: List[ValidationResponse]