"""Pydantic schemas for request/response validation."""
from datetime import datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Environment Schemas
class EnvironmentBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    type: Literal["development", "staging", "production"]
    description: Optional[str] = Field(None, max_length=500)
    amplify_app_id: str = Field(..., max_length=255)
    amplify_branch: str = Field(..., max_length=255)
    cloudfront_distribution_id: Optional[str] = Field(None, max_length=255)
    domain_url: Optional[str] = Field(None, max_length=500)


class EnvironmentCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    type: Literal["development", "staging", "production"]
    description: Optional[str] = Field(None, max_length=500)
    amplify_app_id: str = Field(..., max_length=255)
    amplify_branch: str = Field(..., max_length=255)
    cloudfront_distribution_id: Optional[str] = Field(None, max_length=255)
    domain_url: Optional[str] = Field(None, max_length=500)


class EnvironmentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(None, max_length=100)
    description: Optional[str] = Field(None, max_length=500)
    status: Optional[Literal["healthy", "degraded", "unhealthy", "maintenance"]] = None
    cloudfront_distribution_id: Optional[str] = Field(None, max_length=255)
    domain_url: Optional[str] = Field(None, max_length=500)


class EnvironmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    type: Literal["development", "staging", "production"]
    description: Optional[str] = None
    status: Literal["healthy", "degraded", "unhealthy", "maintenance"]
    amplify_app_id: str
    amplify_branch: str
    cloudfront_distribution_id: Optional[str] = None
    domain_url: Optional[str] = None
    last_deployment_at: Optional[datetime] = None
    uptime_percentage: Optional[float] = None
    avg_response_time_ms: Optional[int] = None
    error_rate_percentage: Optional[float] = None
    created_at: datetime
    updated_at: datetime


class EnvironmentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[EnvironmentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Deployment Schemas
class DeploymentBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=255)
    description: Optional[str] = Field(None, max_length=1000)
    environment_id: str
    branch: str = Field(..., max_length=255)
    commit_sha: str = Field(..., max_length=40)


class DeploymentCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=255)
    description: Optional[str] = Field(None, max_length=1000)
    environment_id: str
    branch: str = Field(..., max_length=255)
    commit_sha: str = Field(..., max_length=40)
    traffic_percentage: Optional[int] = Field(default=10, ge=0, le=100)


class DeploymentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    description: Optional[str] = Field(None, max_length=1000)
    status: Optional[Literal["pending", "in_progress", "completed", "failed", "rolled_back"]] = None
    traffic_percentage: Optional[int] = Field(None, ge=0, le=100)


class RollbackRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    reason: str = Field(..., max_length=1000)


class DeploymentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    deployment_number: str
    name: str
    description: Optional[str] = None
    environment_id: str
    environment_name: Optional[str] = None
    branch: str
    commit_sha: str
    status: Literal["pending", "in_progress", "completed", "failed", "rolled_back"]
    traffic_percentage: int
    rollback_reason: Optional[str] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class DeploymentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[DeploymentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Validation Report Schemas
class ValidationReportCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    deployment_id: str
    report_type: Literal["unit_test", "integration_test", "e2e_test", "load_test", "security_scan", "performance"]
    description: Optional[str] = Field(None, max_length=500)


class ValidationReportUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Optional[Literal["passed", "failed", "running", "pending"]] = None
    total_tests: Optional[int] = Field(None, ge=0)
    passed_tests: Optional[int] = Field(None, ge=0)
    failed_tests: Optional[int] = Field(None, ge=0)
    skipped_tests: Optional[int] = Field(None, ge=0)
    coverage_percentage: Optional[float] = Field(None, ge=0, le=100)
    duration_seconds: Optional[int] = Field(None, ge=0)
    summary: Optional[str] = Field(None, max_length=2000)
    error_details: Optional[str] = Field(None, max_length=5000)


class ValidationReportResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    report_number: str
    deployment_id: str
    deployment_name: Optional[str] = None
    report_type: Literal["unit_test", "integration_test", "e2e_test", "load_test", "security_scan", "performance"]
    description: Optional[str] = None
    status: Literal["passed", "failed", "running", "pending"]
    total_tests: Optional[int] = None
    passed_tests: Optional[int] = None
    failed_tests: Optional[int] = None
    skipped_tests: Optional[int] = None
    coverage_percentage: Optional[float] = None
    duration_seconds: Optional[int] = None
    summary: Optional[str] = None
    error_details: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ValidationReportListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ValidationReportResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Summary
class DashboardSummaryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_deployments: int
    active_deployments: int
    completed_deployments: int
    failed_deployments: int
    total_environments: int
    healthy_environments: int
    validation_pass_rate: float
    avg_deployment_time_minutes: int
    recent_deployments: List[DeploymentResponse]
    environment_health: List[EnvironmentResponse]