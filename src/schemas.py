from pydantic import BaseModel, ConfigDict
from typing import Optional, List, Literal
from datetime import datetime

class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None

# Pipeline schemas
class PipelineBase(BaseModel):
    name: str
    description: Optional[str] = None
    repository: str
    branch: str = "main"
    workflow_file: str
    status: Literal["active", "inactive", "draft"] = "draft"
    auto_deploy: bool = False

class PipelineRequest(PipelineBase):
    pass

class PipelineUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    repository: Optional[str] = None
    branch: Optional[str] = None
    workflow_file: Optional[str] = None
    status: Optional[Literal["active", "inactive", "draft"]] = None
    auto_deploy: Optional[bool] = None

class PipelineResponse(PipelineBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    last_execution_at: Optional[datetime] = None
    execution_count: int = 0
    created_at: datetime
    updated_at: datetime

# Execution schemas
class ExecutionBase(BaseModel):
    pipeline_id: str
    trigger: Literal["push", "tag", "manual"]
    branch: Optional[str] = None
    commit_sha: Optional[str] = None
    tag: Optional[str] = None

class ExecutionRequest(ExecutionBase):
    pass

class ExecutionResponse(ExecutionBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    execution_number: str
    status: Literal["pending", "running", "success", "failed", "cancelled"]
    started_at: datetime
    completed_at: Optional[datetime] = None
    duration_seconds: Optional[int] = None
    build_logs: Optional[str] = None
    created_at: datetime
    updated_at: datetime

# Deployment schemas
class DeploymentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    pipeline_id: str
    environment: Literal["blue", "green"]
    version: str
    image_tag: str
    status: Literal["active", "inactive", "failed"]
    replicas: int
    deployed_at: datetime
    health_check_url: Optional[str] = None
    rollback_target: Optional[str] = None
    created_at: datetime
    updated_at: datetime

# Paginated response schemas
class PaginatedPipelineResponse(BaseModel):
    items: List[PipelineResponse]
    total: int
    page: int
    page_size: int

class PaginatedExecutionResponse(BaseModel):
    items: List[ExecutionResponse]
    total: int
    page: int
    page_size: int

class PaginatedDeploymentResponse(BaseModel):
    items: List[DeploymentResponse]
    total: int
    page: int
    page_size: int