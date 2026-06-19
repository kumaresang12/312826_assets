from datetime import datetime
from typing import Optional, Any, Literal
from pydantic import BaseModel, ConfigDict, Field


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Resource Schemas
class ResourceBase(BaseModel):
    name: str = Field(..., max_length=100)
    resource_type: Literal["compute", "storage", "network", "security"]
    region: str = Field(..., max_length=50)
    configuration: dict[str, Any]
    tags: Optional[dict[str, str]] = None
    description: Optional[str] = Field(None, max_length=500)


class ResourceCreate(ResourceBase):
    pass


class ResourceUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    configuration: Optional[dict[str, Any]] = None
    tags: Optional[dict[str, str]] = None
    description: Optional[str] = Field(None, max_length=500)
    status: Optional[Literal["provisioning", "active", "failed", "decommissioned"]] = None


class ResourceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    resource_type: Literal["compute", "storage", "network", "security"]
    region: str
    status: Literal["provisioning", "active", "failed", "decommissioned"]
    configuration: dict[str, Any]
    tags: Optional[dict[str, str]] = None
    description: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ResourceListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[ResourceResponse]
    total: int
    page: int
    page_size: int


# Migration Schemas
class MigrationBase(BaseModel):
    name: str = Field(..., max_length=150)
    source_component: str = Field(..., max_length=200)
    target_resource_id: str
    priority: Literal["low", "medium", "high", "critical"]
    scheduled_at: Optional[datetime] = None
    data_size_gb: Optional[float] = Field(None, ge=0)
    notes: Optional[str] = Field(None, max_length=1000)


class MigrationCreate(MigrationBase):
    pass


class MigrationUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=150)
    priority: Optional[Literal["low", "medium", "high", "critical"]] = None
    scheduled_at: Optional[datetime] = None
    notes: Optional[str] = Field(None, max_length=1000)


class MigrationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    migration_number: str
    name: str
    source_component: str
    target_resource_id: str
    target_resource_name: Optional[str] = None
    status: Literal["pending", "in_progress", "completed", "failed", "rolled_back"]
    priority: Literal["low", "medium", "high", "critical"]
    progress_percent: int = Field(ge=0, le=100)
    scheduled_at: Optional[datetime] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    data_size_gb: Optional[float] = None
    notes: Optional[str] = None
    error_message: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class MigrationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[MigrationResponse]
    total: int
    page: int
    page_size: int


# Pipeline Schemas
class PipelineBase(BaseModel):
    name: str = Field(..., max_length=100)
    repository_url: str = Field(..., max_length=500)
    branch: str = Field(..., max_length=100)
    iac_tool: Literal["terraform", "pulumi", "cloudformation", "ansible"]
    auto_trigger: bool = False
    environment: Literal["development", "staging", "production"] = "development"
    description: Optional[str] = Field(None, max_length=500)


class PipelineCreate(PipelineBase):
    pass


class PipelineUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    branch: Optional[str] = Field(None, max_length=100)
    auto_trigger: Optional[bool] = None
    environment: Optional[Literal["development", "staging", "production"]] = None
    description: Optional[str] = Field(None, max_length=500)


class PipelineResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    repository_url: str
    branch: str
    iac_tool: Literal["terraform", "pulumi", "cloudformation", "ansible"]
    status: Literal["idle", "running", "succeeded", "failed"]
    auto_trigger: bool
    environment: Literal["development", "staging", "production"]
    description: Optional[str] = None
    last_run_at: Optional[datetime] = None
    run_count: int = Field(ge=0)
    created_at: datetime
    updated_at: datetime


class PipelineListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[PipelineResponse]
    total: int
    page: int
    page_size: int


# Dashboard Stats Schema
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_resources: int = Field(ge=0)
    active_resources: int = Field(ge=0)
    total_migrations: int = Field(ge=0)
    pending_migrations: int = Field(ge=0)
    in_progress_migrations: int = Field(ge=0)
    completed_migrations: int = Field(ge=0)
    failed_migrations: int = Field(ge=0)
    total_pipelines: int = Field(ge=0)
    running_pipelines: int = Field(ge=0)