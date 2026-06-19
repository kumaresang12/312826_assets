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


# Resource Schemas
class ResourceBase(BaseModel):
    name: str = Field(..., max_length=100)
    resource_type: Literal["network", "compute", "storage", "security"]
    environment: Literal["development", "staging", "production"]
    description: Optional[str] = Field(default=None, max_length=500)
    configuration: dict[str, Any]
    tags: Optional[List[str]] = Field(default=[])


class ResourceCreate(ResourceBase):
    pass


class ResourceUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    configuration: Optional[dict[str, Any]] = None
    tags: Optional[List[str]] = None
    status: Optional[Literal["provisioning", "active", "failed", "terminated"]] = None


class ResourceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    resource_type: Literal["network", "compute", "storage", "security"]
    environment: Literal["development", "staging", "production"]
    status: Literal["provisioning", "active", "failed", "terminated"]
    description: Optional[str] = None
    configuration: dict[str, Any]
    tags: List[str] = []
    created_at: datetime
    updated_at: datetime


class ResourceListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ResourceResponse]
    total: int
    page: int
    page_size: int


# Pipeline Schemas
class PipelineBase(BaseModel):
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    target_environment: Literal["development", "staging", "production"]
    iac_framework: Literal["terraform", "pulumi", "cloudformation"]
    repository_url: Optional[str] = Field(default=None, max_length=255)
    auto_deploy: bool = False


class PipelineCreate(PipelineBase):
    pass


class PipelineUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    target_environment: Optional[Literal["development", "staging", "production"]] = None
    repository_url: Optional[str] = Field(default=None, max_length=255)
    auto_deploy: Optional[bool] = None


class PipelineResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    target_environment: Literal["development", "staging", "production"]
    iac_framework: Literal["terraform", "pulumi", "cloudformation"]
    repository_url: Optional[str] = None
    auto_deploy: bool
    status: Literal["idle", "running", "success", "failed"]
    last_run_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class PipelineListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[PipelineResponse]
    total: int
    page: int
    page_size: int


# Execution Schemas
class ExecutionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    execution_number: str
    pipeline_id: str
    pipeline_name: str
    status: Literal["pending", "running", "success", "failed", "cancelled"]
    started_at: datetime
    finished_at: Optional[datetime] = None
    duration_seconds: Optional[int] = None
    logs: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ExecutionListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ExecutionResponse]
    total: int
    page: int
    page_size: int


# Dashboard Schemas
class ResourcesByType(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    network: int = 0
    compute: int = 0
    storage: int = 0
    security: int = 0


class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_resources: int
    active_resources: int
    failed_resources: int
    total_pipelines: int
    running_pipelines: int
    recent_executions: List[ExecutionResponse]
    resources_by_type: ResourcesByType