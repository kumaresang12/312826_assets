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
    wave_number: int = Field(..., ge=1)
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    start_date: date
    end_date: date


class WaveCreate(WaveBase):
    pass


class WaveUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    status: Optional[Literal["planned", "in_progress", "completed", "on_hold"]] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None


class WaveResponse(WaveBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal["planned", "in_progress", "completed", "on_hold"]
    total_applications: int
    completed_applications: int
    created_at: datetime
    updated_at: datetime


class WaveListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[WaveResponse]
    total: int


# Application Schemas
class ApplicationBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    migration_pattern: Literal["rehost", "replatform", "refactor"]
    criticality: Literal["low", "medium", "high", "critical"]
    current_infrastructure: str = Field(..., max_length=200)
    target_infrastructure: str = Field(..., max_length=200)
    estimated_downtime_minutes: int = Field(default=0, ge=0)
    dependencies: Optional[str] = Field(default=None, max_length=500)
    wave_id: Optional[str] = None


class ApplicationCreate(ApplicationBase):
    pass


class ApplicationUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    migration_pattern: Optional[Literal["rehost", "replatform", "refactor"]] = None
    status: Optional[Literal["pending", "in_progress", "completed", "failed", "rollback"]] = None
    criticality: Optional[Literal["low", "medium", "high", "critical"]] = None
    current_infrastructure: Optional[str] = Field(default=None, max_length=200)
    target_infrastructure: Optional[str] = Field(default=None, max_length=200)
    estimated_downtime_minutes: Optional[int] = Field(default=None, ge=0)
    actual_downtime_minutes: Optional[int] = Field(default=None, ge=0)
    dependencies: Optional[str] = Field(default=None, max_length=500)
    wave_id: Optional[str] = None


class ApplicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    app_code: str
    name: str
    description: Optional[str] = None
    migration_pattern: Literal["rehost", "replatform", "refactor"]
    status: Literal["pending", "in_progress", "completed", "failed", "rollback"]
    criticality: Literal["low", "medium", "high", "critical"]
    current_infrastructure: str
    target_infrastructure: str
    estimated_downtime_minutes: int
    actual_downtime_minutes: Optional[int] = None
    dependencies: Optional[str] = None
    wave_id: Optional[str] = None
    wave_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ApplicationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ApplicationResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Execution Schemas
class ExecutionBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    application_id: str
    wave_id: Optional[str] = None
    scheduled_start: datetime
    notes: Optional[str] = Field(default=None, max_length=1000)


class ExecutionCreate(ExecutionBase):
    pass


class ExecutionUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Optional[Literal["scheduled", "running", "paused", "completed", "failed", "rolled_back"]] = None
    scheduled_start: Optional[datetime] = None
    actual_start: Optional[datetime] = None
    actual_end: Optional[datetime] = None
    downtime_minutes: Optional[int] = Field(default=None, ge=0)
    rollback_performed: Optional[bool] = None
    validation_passed: Optional[bool] = None
    notes: Optional[str] = Field(default=None, max_length=1000)
    configuration_doc_url: Optional[str] = Field(default=None, max_length=500)


class ExecutionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    execution_number: str
    application_id: str
    application_name: str
    wave_id: Optional[str] = None
    wave_name: Optional[str] = None
    status: Literal["scheduled", "running", "paused", "completed", "failed", "rolled_back"]
    scheduled_start: datetime
    actual_start: Optional[datetime] = None
    actual_end: Optional[datetime] = None
    downtime_minutes: Optional[int] = None
    rollback_performed: bool
    validation_passed: Optional[bool] = None
    notes: Optional[str] = None
    configuration_doc_url: Optional[str] = None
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
    completed: int = 0
    failed: int = 0
    rollback: int = 0


class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_applications: int
    applications_by_status: ApplicationsByStatus
    total_waves: int
    active_waves: int
    total_executions: int
    executions_this_week: int
    total_downtime_minutes: int
    average_downtime_minutes: float
    success_rate_percent: float