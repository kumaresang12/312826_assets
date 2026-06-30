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


# Service Schemas
class ServiceBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    cluster_arn: str = Field(..., max_length=255)
    task_definition_arn: str = Field(..., max_length=255)
    desired_count: int = Field(..., ge=1, le=20)
    min_tasks: int = Field(default=3, ge=1)
    max_tasks: int = Field(default=9, ge=1, le=20)
    cpu_threshold: int = Field(default=70, ge=10, le=100)
    memory_threshold: int = Field(default=80, ge=10, le=100)
    health_check_path: str = Field(default="/health", max_length=255)
    port: int = Field(default=8080, ge=1, le=65535)
    availability_zones: Optional[List[Literal["us-east-1a", "us-east-1b", "us-east-1c"]]] = None


class ServiceCreate(ServiceBase):
    pass


class ServiceUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    task_definition_arn: Optional[str] = Field(default=None, max_length=255)
    desired_count: Optional[int] = Field(default=None, ge=1, le=20)
    min_tasks: Optional[int] = Field(default=None, ge=1)
    max_tasks: Optional[int] = Field(default=None, ge=1, le=20)
    cpu_threshold: Optional[int] = Field(default=None, ge=10, le=100)
    memory_threshold: Optional[int] = Field(default=None, ge=10, le=100)
    health_check_path: Optional[str] = Field(default=None, max_length=255)
    port: Optional[int] = Field(default=None, ge=1, le=65535)
    status: Optional[Literal["running", "stopped"]] = None


class ServiceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    cluster_arn: str
    task_definition_arn: str
    desired_count: int
    running_count: int
    min_tasks: int
    max_tasks: int
    cpu_threshold: int
    memory_threshold: int
    health_check_path: str
    port: int
    status: Literal["running", "stopped", "deploying", "failed"]
    availability_zones: List[str]
    last_deployment_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class ServiceListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ServiceResponse]
    total: int
    page: int
    page_size: int


# Deployment Schemas
class DeploymentBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    service_id: str
    image_tag: str = Field(..., max_length=100)
    deployment_type: Literal["standard", "canary", "blue_green"]
    canary_weight: Optional[int] = Field(default=10, ge=1, le=50)
    description: Optional[str] = Field(default=None, max_length=500)


class DeploymentCreate(DeploymentBase):
    pass


class DeploymentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    service_id: str
    service_name: str
    image_tag: str
    deployment_type: Literal["standard", "canary", "blue_green"]
    canary_weight: Optional[int] = None
    status: Literal["pending", "in_progress", "canary", "stable", "rolled_back", "failed"]
    description: Optional[str] = None
    error_rate: Optional[float] = None
    latency_p99_ms: Optional[int] = None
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


# HealthCheck Schemas
class HealthCheckBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    service_id: str
    status: Literal["healthy", "unhealthy", "unknown"]
    response_time_ms: Optional[int] = Field(default=None, ge=0)
    http_status_code: Optional[int] = Field(default=None, ge=100, le=599)
    error_message: Optional[str] = Field(default=None, max_length=500)


class HealthCheckCreate(HealthCheckBase):
    pass


class HealthCheckResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    service_id: str
    service_name: str
    status: Literal["healthy", "unhealthy", "unknown"]
    response_time_ms: Optional[int] = None
    http_status_code: Optional[int] = None
    error_message: Optional[str] = None
    checked_at: datetime
    created_at: datetime


class HealthCheckListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[HealthCheckResponse]
    total: int
    page: int
    page_size: int


# Dashboard Stats
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_services: int
    running_services: int
    total_deployments_today: int
    failed_deployments_today: int
    healthy_services: int
    unhealthy_services: int
    active_canary_deployments: int