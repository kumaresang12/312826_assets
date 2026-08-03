from datetime import datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# MigrationTask Schemas
class MigrationTaskBase(BaseModel):
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    module: Literal["dashboard", "user_management", "reporting", "settings", "search", "routing"]
    sprint: int = Field(..., ge=1, le=12)
    priority: Literal["low", "medium", "high", "critical"]
    estimated_hours: Optional[float] = Field(default=None, ge=0)
    assignee: Optional[str] = Field(default=None, max_length=100)


class MigrationTaskCreate(MigrationTaskBase):
    pass


class MigrationTaskUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    module: Optional[Literal["dashboard", "user_management", "reporting", "settings", "search", "routing"]] = None
    sprint: Optional[int] = Field(default=None, ge=1, le=12)
    priority: Optional[Literal["low", "medium", "high", "critical"]] = None
    status: Optional[Literal["pending", "in_progress", "completed", "blocked"]] = None
    estimated_hours: Optional[float] = Field(default=None, ge=0)
    actual_hours: Optional[float] = Field(default=None, ge=0)
    assignee: Optional[str] = Field(default=None, max_length=100)
    notes: Optional[str] = Field(default=None, max_length=2000)


class MigrationTaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_number: str
    name: str
    description: Optional[str] = None
    module: Literal["dashboard", "user_management", "reporting", "settings", "search", "routing"]
    sprint: int
    priority: Literal["low", "medium", "high", "critical"]
    status: Literal["pending", "in_progress", "completed", "blocked"]
    estimated_hours: Optional[float] = None
    actual_hours: Optional[float] = None
    assignee: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class MigrationTaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MigrationTaskResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Deployment Schemas
class DeploymentBase(BaseModel):
    version: str = Field(..., max_length=50)
    environment: Literal["development", "staging", "production"]
    rollout_percentage: Optional[int] = Field(default=5, ge=0, le=100)
    notes: Optional[str] = Field(default=None, max_length=2000)


class DeploymentCreate(DeploymentBase):
    pass


class DeploymentUpdate(BaseModel):
    version: Optional[str] = Field(default=None, max_length=50)
    environment: Optional[Literal["development", "staging", "production"]] = None
    status: Optional[Literal["scheduled", "in_progress", "completed", "rolled_back", "failed"]] = None
    rollout_percentage: Optional[int] = Field(default=None, ge=0, le=100)
    error_rate: Optional[float] = Field(default=None, ge=0, le=100)
    api_latency_ms: Optional[int] = Field(default=None, ge=0)
    notes: Optional[str] = Field(default=None, max_length=2000)


class DeploymentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    deployment_number: str
    version: str
    environment: Literal["development", "staging", "production"]
    status: Literal["scheduled", "in_progress", "completed", "rolled_back", "failed"]
    rollout_percentage: int
    error_rate: Optional[float] = None
    api_latency_ms: Optional[int] = None
    notes: Optional[str] = None
    deployed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class DeploymentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[DeploymentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# QualityMetric Schemas
class QualityMetricBase(BaseModel):
    metric_type: Literal["test_coverage", "lighthouse_score", "bundle_size", "tti", "error_rate"]
    current_value: float
    target_value: float
    unit: Optional[str] = Field(default=None, max_length=20)
    notes: Optional[str] = Field(default=None, max_length=1000)


class QualityMetricCreate(QualityMetricBase):
    pass


class QualityMetricUpdate(BaseModel):
    current_value: Optional[float] = None
    target_value: Optional[float] = None
    unit: Optional[str] = Field(default=None, max_length=20)
    notes: Optional[str] = Field(default=None, max_length=1000)


class QualityMetricResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    metric_type: Literal["test_coverage", "lighthouse_score", "bundle_size", "tti", "error_rate"]
    current_value: float
    target_value: float
    unit: Optional[str] = None
    is_passing: bool
    notes: Optional[str] = None
    recorded_at: datetime
    created_at: datetime
    updated_at: datetime


class QualityMetricListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[QualityMetricResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schema
class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_tasks: int
    completed_tasks: int
    in_progress_tasks: int
    blocked_tasks: int
    completion_percentage: float
    current_sprint: int
    latest_deployment_version: Optional[str] = None
    latest_deployment_status: Optional[str] = None
    production_rollout_percentage: Optional[int] = None
    test_coverage: Optional[float] = None
    lighthouse_score: Optional[int] = None
    bundle_size_kb: Optional[int] = None