"""Pydantic schemas for request/response validation."""
from datetime import datetime
from typing import Optional, List, Any, Literal
from pydantic import BaseModel, Field, ConfigDict


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Deployment Schemas
class DeploymentBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    version: str = Field(max_length=50)
    environment: Literal["development", "staging", "production"]
    description: Optional[str] = Field(default=None, max_length=1000)
    scheduled_at: datetime
    traffic_percentage: int = Field(default=10, ge=0, le=100)
    feature_flags: Optional[str] = Field(default=None, max_length=500)


class DeploymentCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    version: str = Field(max_length=50)
    environment: Literal["development", "staging", "production"]
    description: Optional[str] = Field(default=None, max_length=1000)
    scheduled_at: datetime
    traffic_percentage: int = Field(default=10, ge=0, le=100)
    feature_flags: Optional[str] = Field(default=None, max_length=500)


class DeploymentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    description: Optional[str] = Field(default=None, max_length=1000)
    status: Optional[Literal["pending", "in_progress", "completed", "rolled_back", "failed"]] = None
    traffic_percentage: Optional[int] = Field(default=None, ge=0, le=100)
    feature_flags: Optional[str] = Field(default=None, max_length=500)
    completed_at: Optional[datetime] = None


class DeploymentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    deployment_number: str
    version: str
    environment: Literal["development", "staging", "production"]
    status: Literal["pending", "in_progress", "completed", "rolled_back", "failed"]
    description: Optional[str] = None
    scheduled_at: datetime
    completed_at: Optional[datetime] = None
    traffic_percentage: int
    feature_flags: Optional[str] = None
    rollback_reason: Optional[str] = None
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
    model_config = ConfigDict(from_attributes=True)
    reason: str = Field(max_length=500)


# Incident Schemas
class IncidentBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    severity: Literal["P0", "P1", "P2", "P3"]
    deployment_id: str
    assignee: Optional[str] = Field(default=None, max_length=100)


class IncidentCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    severity: Literal["P0", "P1", "P2", "P3"]
    deployment_id: str
    assignee: Optional[str] = Field(default=None, max_length=100)


class IncidentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    severity: Optional[Literal["P0", "P1", "P2", "P3"]] = None
    status: Optional[Literal["open", "investigating", "mitigated", "resolved", "closed"]] = None
    assignee: Optional[str] = Field(default=None, max_length=100)
    resolution_notes: Optional[str] = Field(default=None, max_length=2000)
    resolved_at: Optional[datetime] = None


class IncidentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    incident_number: str
    title: str
    description: Optional[str] = None
    severity: Literal["P0", "P1", "P2", "P3"]
    status: Literal["open", "investigating", "mitigated", "resolved", "closed"]
    deployment_id: str
    deployment_version: Optional[str] = None
    assignee: Optional[str] = None
    resolution_notes: Optional[str] = None
    resolved_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class IncidentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[IncidentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Metric Schemas
class MetricCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    deployment_id: str
    metric_type: Literal["tti", "bundle_size", "error_rate", "traffic_percentage"]
    value: float
    unit: Optional[str] = Field(default=None, max_length=20)
    recorded_at: Optional[datetime] = None


class MetricResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    deployment_id: str
    deployment_version: Optional[str] = None
    metric_type: Literal["tti", "bundle_size", "error_rate", "traffic_percentage"]
    value: float
    unit: Optional[str] = None
    recorded_at: datetime
    meets_target: bool
    created_at: datetime


class MetricListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MetricResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_deployments: int
    active_deployments: int
    completed_deployments: int
    failed_deployments: int
    open_incidents: int
    p0_incidents: int
    p1_incidents: int
    current_traffic_percentage: int
    latest_tti: Optional[float] = None
    latest_bundle_size: Optional[float] = None
    latest_error_rate: Optional[float] = None


# Health Check
class HealthResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: str