from datetime import datetime
from typing import Optional, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Environment Schemas
class EnvironmentBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=1000)
    type: Literal["development", "staging", "production"]
    url: str = Field(..., max_length=500)
    variables: Optional[dict[str, str]] = None


class EnvironmentCreate(EnvironmentBase):
    pass


class EnvironmentUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=1000)
    type: Optional[Literal["development", "staging", "production"]] = None
    url: Optional[str] = Field(default=None, max_length=500)
    variables: Optional[dict[str, str]] = None


class EnvironmentResponse(EnvironmentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    pipeline_count: Optional[int] = 0
    created_at: datetime
    updated_at: datetime


# Pipeline Schemas
class PipelineBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=1000)
    repository_url: str = Field(..., max_length=500)
    branch: str = Field(default="main", max_length=255)
    build_command: Optional[str] = Field(default="npm run build", max_length=1000)
    test_command: Optional[str] = Field(default="npm test", max_length=1000)
    environment_id: Optional[str] = None
    auto_deploy: bool = False


class PipelineCreate(PipelineBase):
    pass


class PipelineUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=1000)
    repository_url: Optional[str] = Field(default=None, max_length=500)
    branch: Optional[str] = Field(default=None, max_length=255)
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
    environment_id: Optional[str] = None
    environment_name: Optional[str] = None
    auto_deploy: bool
    status: Literal["active", "inactive", "failed", "running"]
    last_run_at: Optional[datetime] = None
    last_build_status: Optional[Literal["pending", "running", "success", "failed", "cancelled"]] = None
    created_at: datetime
    updated_at: datetime


# Build Schemas
class BuildResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    pipeline_id: str
    pipeline_name: Optional[str] = None
    build_number: int
    branch: str
    commit_sha: Optional[str] = None
    commit_message: Optional[str] = None
    status: Literal["pending", "running", "success", "failed", "cancelled"]
    started_at: Optional[datetime] = None
    finished_at: Optional[datetime] = None
    duration_seconds: Optional[int] = None
    logs: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class TriggerBuildRequest(BaseModel):
    branch: Optional[str] = Field(default=None, max_length=255)
    commit_sha: Optional[str] = Field(default=None, max_length=40)


# Paginated Response Schemas
class PaginatedPipelineResponse(BaseModel):
    items: list[PipelineResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedBuildResponse(BaseModel):
    items: list[BuildResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedEnvironmentResponse(BaseModel):
    items: list[EnvironmentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int