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


# Project Schemas
class ProjectBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100, min_length=1)
    description: Optional[str] = Field(default=None, max_length=500)
    framework: Literal["angular", "react", "vue", "nextjs"]
    node_version: str = Field(..., max_length=20)
    repository_url: str = Field(..., max_length=500)
    status: Literal["active", "archived", "draft"] = "draft"
    build_command: str = Field(..., max_length=200)
    output_directory: str = Field(..., max_length=200)


class ProjectCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100, min_length=1)
    description: Optional[str] = Field(default=None, max_length=500)
    framework: Literal["angular", "react", "vue", "nextjs"]
    node_version: str = Field(..., max_length=20)
    repository_url: str = Field(..., max_length=500)
    status: Literal["active", "archived", "draft"] = "draft"
    build_command: str = Field(..., max_length=200)
    output_directory: str = Field(..., max_length=200)


class ProjectUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100, min_length=1)
    description: Optional[str] = Field(default=None, max_length=500)
    framework: Optional[Literal["angular", "react", "vue", "nextjs"]] = None
    node_version: Optional[str] = Field(default=None, max_length=20)
    repository_url: Optional[str] = Field(default=None, max_length=500)
    status: Optional[Literal["active", "archived", "draft"]] = None
    build_command: Optional[str] = Field(default=None, max_length=200)
    output_directory: Optional[str] = Field(default=None, max_length=200)


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    framework: Literal["angular", "react", "vue", "nextjs"]
    node_version: str
    repository_url: str
    status: Literal["active", "archived", "draft"]
    build_command: str
    output_directory: str
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProjectResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Pipeline Schemas
class PipelineBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    project_id: str
    branch: str = Field(..., max_length=100)
    commit_sha: str = Field(..., max_length=40, min_length=7)
    commit_message: Optional[str] = Field(default=None, max_length=500)
    trigger_type: Literal["manual", "push", "pull_request", "scheduled"] = "manual"


class PipelineCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    project_id: str
    branch: str = Field(..., max_length=100)
    commit_sha: str = Field(..., max_length=40, min_length=7)
    commit_message: Optional[str] = Field(default=None, max_length=500)
    trigger_type: Literal["manual", "push", "pull_request", "scheduled"] = "manual"


class PipelineResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    project_id: str
    project_name: Optional[str] = None
    pipeline_number: str
    branch: str
    commit_sha: str
    commit_message: Optional[str] = None
    status: Literal["pending", "running", "success", "failed", "cancelled"]
    trigger_type: Literal["manual", "push", "pull_request", "scheduled"]
    duration_seconds: Optional[int] = None
    started_at: Optional[datetime] = None
    finished_at: Optional[datetime] = None
    logs: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class PipelineListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[PipelineResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Environment Schemas
class EnvironmentBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    project_id: str
    name: str = Field(..., max_length=50, min_length=1)
    type: Literal["development", "staging", "production"]
    url: Optional[str] = Field(default=None, max_length=500)


class EnvironmentCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    project_id: str
    name: str = Field(..., max_length=50, min_length=1)
    type: Literal["development", "staging", "production"]
    url: Optional[str] = Field(default=None, max_length=500)


class EnvironmentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=50, min_length=1)
    type: Optional[Literal["development", "staging", "production"]] = None
    url: Optional[str] = Field(default=None, max_length=500)


class EnvironmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    project_id: str
    project_name: Optional[str] = None
    name: str
    type: Literal["development", "staging", "production"]
    url: Optional[str] = None
    current_version: Optional[str] = None
    last_deployed_at: Optional[datetime] = None
    last_deployed_pipeline_id: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class EnvironmentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[EnvironmentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Deploy Request
class DeployRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    pipeline_id: str