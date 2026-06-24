from datetime import datetime, date
from typing import Optional, List, Any
from pydantic import BaseModel, Field, ConfigDict
from typing import Literal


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
    wave_number: int = Field(..., ge=1, le=99)
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    start_date: date
    end_date: date
    status: Literal["planned", "in_progress", "completed", "on_hold"] = "planned"


class WaveCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    wave_number: int = Field(..., ge=1, le=99)
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    start_date: date
    end_date: date
    status: Literal["planned", "in_progress", "completed", "on_hold"] = "planned"


class WaveUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    status: Optional[Literal["planned", "in_progress", "completed", "on_hold"]] = None


class WaveResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    wave_number: int
    name: str
    description: Optional[str] = None
    start_date: date
    end_date: date
    status: Literal["planned", "in_progress", "completed", "on_hold"]
    bundle_count: int
    created_at: datetime
    updated_at: datetime


class WaveListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[WaveResponse]
    total: int
    page: int
    page_size: int


# Bundle Schemas
class BundleBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    source_service: str = Field(..., max_length=100)
    complexity: Literal["low", "medium", "high", "critical"]


class BundleCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    wave_id: Optional[str] = None
    name: str = Field(..., max_length=100)
    source_service: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    complexity: Literal["low", "medium", "high", "critical"]
    endpoint_count: int = Field(default=0, ge=0)
    estimated_hours: Optional[int] = Field(default=None, ge=0)
    migration_approach: Literal["strangler", "parallel_run", "big_bang"] = "strangler"
    notes: Optional[str] = Field(default=None, max_length=1000)


class BundleUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    wave_id: Optional[str] = None
    name: Optional[str] = Field(default=None, max_length=100)
    source_service: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    complexity: Optional[Literal["low", "medium", "high", "critical"]] = None
    status: Optional[Literal["pending", "migrating", "testing", "deployed", "rolled_back"]] = None
    endpoint_count: Optional[int] = Field(default=None, ge=0)
    estimated_hours: Optional[int] = Field(default=None, ge=0)
    migration_approach: Optional[Literal["strangler", "parallel_run", "big_bang"]] = None
    notes: Optional[str] = Field(default=None, max_length=1000)


class BundleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    wave_id: Optional[str] = None
    wave_name: Optional[str] = None
    name: str
    source_service: str
    description: Optional[str] = None
    complexity: Literal["low", "medium", "high", "critical"]
    status: Literal["pending", "migrating", "testing", "deployed", "rolled_back"]
    endpoint_count: int
    estimated_hours: Optional[int] = None
    migration_approach: Literal["strangler", "parallel_run", "big_bang"]
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class BundleListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[BundleResponse]
    total: int
    page: int
    page_size: int


# Execution Schemas
class ExecutionCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    bundle_id: str
    execution_type: Literal["full_migration", "schema_only", "validation", "rollback"]
    canary_percentage: int = Field(default=5, ge=0, le=100)
    notes: Optional[str] = Field(default=None, max_length=500)


class ExecutionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    execution_number: str
    bundle_id: str
    bundle_name: str
    execution_type: Literal["full_migration", "schema_only", "validation", "rollback"]
    status: Literal["queued", "running", "passed", "failed", "cancelled"]
    canary_percentage: int
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    duration_seconds: Optional[int] = None
    test_passed: int = 0
    test_failed: int = 0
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


# Dashboard Summary
class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_waves: int
    waves_in_progress: int
    waves_completed: int
    total_bundles: int
    bundles_deployed: int
    bundles_pending: int
    total_executions: int
    executions_passed: int
    executions_failed: int
    overall_progress_percent: float