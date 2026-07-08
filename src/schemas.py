from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime, date

# Error response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# Service schemas
class ServiceBase(BaseModel):
    name: str = Field(..., max_length=100)
    description: Optional[str] = None
    priority: Literal["1", "2", "3"]
    complexity_score: int = Field(..., ge=1, le=10)
    java_ee_components: Optional[str] = Field(None, max_length=1000)
    target_architecture: Optional[str] = Field(None, max_length=1000)
    estimated_effort_days: Optional[int] = Field(None, ge=1)
    assigned_team: Optional[str] = Field(None, max_length=100)

class ServiceRequest(ServiceBase):
    pass

class ServiceUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    description: Optional[str] = None
    priority: Optional[Literal["1", "2", "3"]] = None
    complexity_score: Optional[int] = Field(None, ge=1, le=10)
    java_ee_components: Optional[str] = Field(None, max_length=1000)
    target_architecture: Optional[str] = Field(None, max_length=1000)
    estimated_effort_days: Optional[int] = Field(None, ge=1)
    assigned_team: Optional[str] = Field(None, max_length=100)

class ServiceResponse(ServiceBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal["not_started", "in_progress", "testing", "completed", "failed"]
    progress_percentage: int = Field(..., ge=0, le=100)
    created_at: datetime
    updated_at: datetime

# Milestone schemas
class MilestoneBase(BaseModel):
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(None, max_length=1000)
    phase: Literal["infrastructure", "pilot", "core_migration", "production"]
    target_date: date
    deliverables: Optional[str] = Field(None, max_length=2000)
    success_criteria: Optional[str] = Field(None, max_length=1000)

class MilestoneRequest(MilestoneBase):
    pass

class MilestoneUpdate(BaseModel):
    title: Optional[str] = Field(None, max_length=200)
    description: Optional[str] = Field(None, max_length=1000)
    phase: Optional[Literal["infrastructure", "pilot", "core_migration", "production"]] = None
    target_date: Optional[date] = None
    deliverables: Optional[str] = Field(None, max_length=2000)
    success_criteria: Optional[str] = Field(None, max_length=1000)

class MilestoneResponse(MilestoneBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    actual_date: Optional[date] = None
    status: Literal["upcoming", "in_progress", "completed", "overdue"]
    completion_percentage: int = Field(..., ge=0, le=100)
    is_overdue: bool
    created_at: datetime
    updated_at: datetime

# Deployment schemas
class DeploymentBase(BaseModel):
    service_id: str
    environment: Literal["development", "staging", "production"]
    version: str = Field(..., max_length=50)
    deployment_type: Literal["canary", "blue_green", "rolling", "direct"] = "rolling"
    rollout_percentage: int = Field(100, ge=0, le=100)
    notes: Optional[str] = Field(None, max_length=1000)

class DeploymentRequest(DeploymentBase):
    pass

class DeploymentUpdate(BaseModel):
    service_id: Optional[str] = None
    environment: Optional[Literal["development", "staging", "production"]] = None
    version: Optional[str] = Field(None, max_length=50)
    deployment_type: Optional[Literal["canary", "blue_green", "rolling", "direct"]] = None
    rollout_percentage: Optional[int] = Field(None, ge=0, le=100)
    notes: Optional[str] = Field(None, max_length=1000)

class DeploymentResponse(DeploymentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    service_name: str
    status: Literal["pending", "deploying", "success", "failed", "rolled_back"]
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    duration_minutes: Optional[int] = None
    created_at: datetime
    updated_at: datetime

# Dashboard stats
class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_services: int
    completed_services: int
    in_progress_services: int
    not_started_services: int
    overall_progress_percentage: int = Field(..., ge=0, le=100)
    total_milestones: int
    completed_milestones: int
    overdue_milestones: int
    recent_deployments: int
    successful_deployments: int
    failed_deployments: int

# Paginated response schemas
class ServiceListResponse(BaseModel):
    items: List[ServiceResponse]
    total: int
    page: int
    page_size: int
    pages: int

class MilestoneListResponse(BaseModel):
    items: List[MilestoneResponse]
    total: int
    page: int
    page_size: int
    pages: int

class DeploymentListResponse(BaseModel):
    items: List[DeploymentResponse]
    total: int
    page: int
    page_size: int
    pages: int