from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, ConfigDict, Field


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Application Schemas
class ApplicationCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    criticality: Literal["low", "medium", "high", "critical"]
    source_environment: Optional[str] = Field(default=None, max_length=200)
    repository_url: Optional[str] = Field(default=None, max_length=500)
    wave_id: Optional[str] = None
    team_owner: Optional[str] = Field(default=None, max_length=100)
    tech_stack: Optional[str] = Field(default=None, max_length=200)


class ApplicationUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    criticality: Optional[Literal["low", "medium", "high", "critical"]] = None
    status: Optional[Literal["pending", "in_progress", "migrated", "failed", "rolled_back"]] = None
    source_environment: Optional[str] = Field(default=None, max_length=200)
    repository_url: Optional[str] = Field(default=None, max_length=500)
    wave_id: Optional[str] = None
    team_owner: Optional[str] = Field(default=None, max_length=100)
    tech_stack: Optional[str] = Field(default=None, max_length=200)
    ecr_repository: Optional[str] = Field(default=None, max_length=300)
    helm_chart_path: Optional[str] = Field(default=None, max_length=300)


class ApplicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    criticality: Literal["low", "medium", "high", "critical"]
    status: Literal["pending", "in_progress", "migrated", "failed", "rolled_back"]
    source_environment: Optional[str] = None
    repository_url: Optional[str] = None
    wave_id: Optional[str] = None
    wave_name: Optional[str] = None
    team_owner: Optional[str] = None
    tech_stack: Optional[str] = None
    ecr_repository: Optional[str] = None
    helm_chart_path: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ApplicationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ApplicationResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Wave Schemas
class WaveCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    start_date: date
    end_date: date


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
    name: str
    description: Optional[str] = None
    start_date: date
    end_date: date
    status: Literal["planned", "in_progress", "completed", "on_hold"]
    application_count: int
    created_at: datetime
    updated_at: datetime


class WaveDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    start_date: date
    end_date: date
    status: Literal["planned", "in_progress", "completed", "on_hold"]
    applications: List[ApplicationResponse]
    application_count: int
    created_at: datetime
    updated_at: datetime


class WaveListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[WaveResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Deployment Schemas
class DeploymentCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    application_id: str
    environment: Literal["dev", "staging", "production"]
    image_tag: str = Field(max_length=100)
    commit_sha: Optional[str] = Field(default=None, max_length=40)
    deployment_strategy: Optional[Literal["rolling", "blue_green", "canary"]] = "rolling"


class DeploymentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_id: str
    application_name: Optional[str] = None
    environment: Literal["dev", "staging", "production"]
    status: Literal["pending", "building", "deploying", "succeeded", "failed", "rolled_back"]
    image_tag: str
    commit_sha: Optional[str] = None
    deployment_strategy: Literal["rolling", "blue_green", "canary"]
    pipeline_execution_id: Optional[str] = None
    build_logs_url: Optional[str] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    error_message: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class DeploymentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[DeploymentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_applications: int
    migrated_applications: int
    in_progress_applications: int
    pending_applications: int
    failed_applications: int
    total_waves: int
    active_waves: int
    completed_waves: int
    total_deployments: int
    successful_deployments: int
    failed_deployments: int
    recent_deployments: List[DeploymentResponse]