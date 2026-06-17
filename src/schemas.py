from datetime import datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Environment Schemas
class EnvironmentBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    type: Literal["development", "staging", "production"]
    url: str = Field(..., max_length=500)
    variables: Optional[dict[str, str]] = None


class EnvironmentCreate(EnvironmentBase):
    pass


class EnvironmentUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    type: Optional[Literal["development", "staging", "production"]] = None
    url: Optional[str] = Field(default=None, max_length=500)
    variables: Optional[dict[str, str]] = None


class EnvironmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    type: Literal["development", "staging", "production"]
    url: str
    variables: Optional[dict[str, str]] = None
    pipeline_count: int = 0
    created_at: datetime
    updated_at: datetime


# Pipeline Schemas
class PipelineBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    repository_url: str = Field(..., max_length=500)
    branch: str = Field(..., max_length=100)
    build_command: Optional[str] = Field(default="npm run build", max_length=1000)
    test_command: Optional[str] = Field(default="npm test", max_length=1000)
    environment_id: str
    auto_deploy: bool = False


class PipelineCreate(PipelineBase):
    pass


class PipelineUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    repository_url: Optional[str] = Field(default=None, max_length=500)
    branch: Optional[str] = Field(default=None, max_length=100)
    build_command: Optional[str] = Field(default=None, max_length=1000)
    test_command: Optional[str] = Field(default=None, max_length=1000)
    environment_id: Optional[str] = None
    auto_deploy: Optional[bool] = None
    status: Optional[Literal["active", "inactive"]] = None


class PipelineResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    repository_url: str
    branch: str
    build_command: Optional[str] = None
    test_command: Optional[str] = None
    environment_id: str
    environment_name: Optional[str] = None
    status: Literal["active", "inactive", "failed", "running"]
    auto_deploy: bool
    last_run_at: Optional[datetime] = None
    total_builds: int = 0
    success_rate: float = 0.0
    created_at: datetime
    updated_at: datetime


# Build Schemas
class BuildResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    build_number: str
    pipeline_id: str
    pipeline_name: Optional[str] = None
    branch: str
    commit_sha: Optional[str] = None
    status: Literal["pending", "running", "success", "failed", "cancelled"]
    duration_seconds: Optional[int] = None
    started_at: Optional[datetime] = None
    finished_at: Optional[datetime] = None
    logs: Optional[str] = None
    error_message: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class TriggerPipelineRequest(BaseModel):
    branch: Optional[str] = Field(default=None, max_length=100)
    parameters: Optional[dict[str, str]] = None


# Pagination Schemas
class PaginatedPipelineResponse(BaseModel):
    items: List[PipelineResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedBuildResponse(BaseModel):
    items: List[BuildResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedEnvironmentResponse(BaseModel):
    items: List[EnvironmentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schema
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_pipelines: int
    active_pipelines: int
    total_builds_today: int
    success_rate: float
    running_builds: int
    failed_builds_today: int
    recent_builds: List[BuildResponse]