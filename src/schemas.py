"""Pydantic schemas for request/response validation."""
from datetime import datetime
from typing import Optional, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int = Field(..., example=422)
    error_type: str = Field(..., example="validation_error")
    message: str = Field(..., example="Invalid input")
    details: Optional[dict[str, Any]] = None


# Module Schemas
class ModuleBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    wave: int = Field(..., ge=0, le=4)
    description: str = Field(..., max_length=500)


class ModuleCreate(ModuleBase):
    target_bundle_size_kb: int = Field(default=200, ge=1)
    target_lcp_seconds: float = Field(default=2.0, ge=0.1)
    target_test_coverage: int = Field(default=85, ge=0, le=100)


class ModuleUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    status: Optional[Literal["pending", "in_progress", "testing", "deployed", "stable"]] = None
    target_bundle_size_kb: Optional[int] = Field(default=None, ge=1)
    target_lcp_seconds: Optional[float] = Field(default=None, ge=0.1)
    target_test_coverage: Optional[int] = Field(default=None, ge=0, le=100)


class ModuleResponse(ModuleBase):
    id: str
    status: Literal["pending", "in_progress", "testing", "deployed", "stable"]
    target_bundle_size_kb: int
    target_lcp_seconds: float
    target_test_coverage: int
    created_at: datetime
    updated_at: datetime


class ModuleListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[ModuleResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Deployment Schemas
class DeploymentBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    module_id: str
    environment: Literal["staging", "production"]
    version: str = Field(..., max_length=50)


class DeploymentCreate(DeploymentBase):
    rollout_percentage: int = Field(default=5, ge=0, le=100)
    notes: Optional[str] = Field(default=None, max_length=1000)


class DeploymentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Optional[Literal["pending", "rolling_out", "validating", "completed", "rolled_back", "failed"]] = None
    rollout_percentage: Optional[int] = Field(default=None, ge=0, le=100)
    notes: Optional[str] = Field(default=None, max_length=1000)
    error_rate: Optional[float] = Field(default=None, ge=0, le=100)
    completed_at: Optional[datetime] = None


class DeploymentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    module_id: str
    module_name: str
    environment: Literal["staging", "production"]
    version: str
    status: Literal["pending", "rolling_out", "validating", "completed", "rolled_back", "failed"]
    rollout_percentage: int
    error_rate: Optional[float] = None
    notes: Optional[str] = None
    deployed_at: datetime
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class DeploymentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[DeploymentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class RollbackRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    reason: str = Field(..., max_length=500)


# Quality Metric Schemas
class QualityMetricBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    module_id: str
    test_coverage: int = Field(..., ge=0, le=100)
    bundle_size_kb: int = Field(..., ge=1)
    lcp_seconds: float = Field(..., ge=0)


class QualityMetricCreate(QualityMetricBase):
    deployment_id: Optional[str] = None
    fid_ms: Optional[int] = Field(default=None, ge=0)
    cls_score: Optional[float] = Field(default=None, ge=0)
    lighthouse_score: Optional[int] = Field(default=None, ge=0, le=100)


class QualityMetricResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    module_id: str
    module_name: str
    deployment_id: Optional[str] = None
    test_coverage: int
    bundle_size_kb: int
    lcp_seconds: float
    fid_ms: Optional[int] = None
    cls_score: Optional[float] = None
    lighthouse_score: Optional[int] = None
    passes_threshold: bool
    recorded_at: datetime
    created_at: datetime
    updated_at: datetime


class QualityMetricListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[QualityMetricResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class ModulesByStatus(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    pending: int = 0
    in_progress: int = 0
    testing: int = 0
    deployed: int = 0
    stable: int = 0


class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_modules: int
    modules_by_status: ModulesByStatus
    active_deployments: int
    completed_deployments: int
    failed_deployments: int
    average_test_coverage: float
    average_bundle_size_kb: float
    average_lcp_seconds: float
    quality_pass_rate: float