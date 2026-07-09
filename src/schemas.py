from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, Literal
from datetime import datetime, date

class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None

# Migration Phase schemas
class MigrationPhaseBase(BaseModel):
    name: str = Field(max_length=200)
    description: str
    start_date: date
    end_date: date
    status: Literal["planning", "in_progress", "completed", "blocked"]
    success_criteria: Optional[str] = None

class MigrationPhaseRequest(MigrationPhaseBase):
    pass

class MigrationPhaseUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(None, max_length=200)
    description: Optional[str] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    status: Optional[Literal["planning", "in_progress", "completed", "blocked"]] = None
    success_criteria: Optional[str] = None

class MigrationPhaseResponse(MigrationPhaseBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    progress_percentage: int = Field(ge=0, le=100)
    service_count: int = Field(ge=0)
    created_at: datetime
    updated_at: datetime

# Service schemas
class ServiceBase(BaseModel):
    name: str = Field(max_length=200)
    description: Optional[str] = None
    service_type: Literal["stateless", "stateful", "data_access"]
    phase_id: str
    migration_status: Literal["pending", "in_progress", "migrated", "rollback"]
    legacy_component: Optional[str] = Field(None, max_length=300)
    target_framework: Optional[str] = Field(None, max_length=100)
    estimated_effort_days: Optional[int] = Field(None, ge=0)

class ServiceRequest(ServiceBase):
    pass

class ServiceUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(None, max_length=200)
    description: Optional[str] = None
    service_type: Optional[Literal["stateless", "stateful", "data_access"]] = None
    phase_id: Optional[str] = None
    migration_status: Optional[Literal["pending", "in_progress", "migrated", "rollback"]] = None
    legacy_component: Optional[str] = Field(None, max_length=300)
    target_framework: Optional[str] = Field(None, max_length=100)
    estimated_effort_days: Optional[int] = Field(None, ge=0)

class ServiceResponse(ServiceBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    phase_name: str
    deployment_count: int = Field(ge=0)
    created_at: datetime
    updated_at: datetime

# Deployment schemas
class DeploymentBase(BaseModel):
    service_id: str
    environment: Literal["dev", "staging", "prod"]
    version: str = Field(max_length=50)
    status: Literal["pending", "in_progress", "success", "failed", "rolled_back"]
    deployment_notes: Optional[str] = None
    rollout_percentage: int = Field(default=100, ge=0, le=100)

class DeploymentRequest(DeploymentBase):
    pass

class DeploymentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    service_id: Optional[str] = None
    environment: Optional[Literal["dev", "staging", "prod"]] = None
    version: Optional[str] = Field(None, max_length=50)
    status: Optional[Literal["pending", "in_progress", "success", "failed", "rolled_back"]] = None
    deployment_notes: Optional[str] = None
    rollout_percentage: Optional[int] = Field(None, ge=0, le=100)

class DeploymentResponse(DeploymentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    service_name: str
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

# Paginated response schemas
class MigrationPhaseListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[MigrationPhaseResponse]
    total: int
    page: int
    page_size: int

class ServiceListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[ServiceResponse]
    total: int
    page: int
    page_size: int

class DeploymentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[DeploymentResponse]
    total: int
    page: int
    page_size: int