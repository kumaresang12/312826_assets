from datetime import datetime, date
from typing import Optional, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Migration Task Schemas
class MigrationTaskBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    phase: Literal["security_hardening", "operational_readiness", "dependency_decoupling", "production_cutover"]
    priority: Literal["critical", "high", "medium", "low"]
    assigned_to: Optional[str] = Field(default=None, max_length=100)
    due_date: Optional[date] = None
    estimated_hours: Optional[float] = Field(default=None, ge=0)


class MigrationTaskCreate(MigrationTaskBase):
    pass


class MigrationTaskUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    phase: Optional[Literal["security_hardening", "operational_readiness", "dependency_decoupling", "production_cutover"]] = None
    status: Optional[Literal["pending", "in_progress", "completed", "failed", "blocked"]] = None
    priority: Optional[Literal["critical", "high", "medium", "low"]] = None
    assigned_to: Optional[str] = Field(default=None, max_length=100)
    due_date: Optional[date] = None
    estimated_hours: Optional[float] = Field(default=None, ge=0)
    actual_hours: Optional[float] = Field(default=None, ge=0)
    completion_notes: Optional[str] = Field(default=None, max_length=2000)


class MigrationTaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_number: str
    name: str
    description: Optional[str] = None
    phase: Literal["security_hardening", "operational_readiness", "dependency_decoupling", "production_cutover"]
    status: Literal["pending", "in_progress", "completed", "failed", "blocked"]
    priority: Literal["critical", "high", "medium", "low"]
    assigned_to: Optional[str] = None
    due_date: Optional[date] = None
    estimated_hours: Optional[float] = None
    actual_hours: Optional[float] = None
    completion_notes: Optional[str] = None
    is_overdue: bool
    created_at: datetime
    updated_at: datetime


class MigrationTaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[MigrationTaskResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Infrastructure Component Schemas
class InfrastructureComponentBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=200)
    component_type: Literal["compute", "database", "cache", "storage", "network", "security"]
    aws_service: str = Field(..., max_length=100)
    configuration: Optional[str] = Field(default=None, max_length=2000)
    region: Optional[str] = Field(default="us-east-1", max_length=50)
    availability_zones: Optional[str] = Field(default=None, max_length=100)
    monthly_cost: Optional[float] = Field(default=None, ge=0)


class InfrastructureComponentCreate(InfrastructureComponentBase):
    pass


class InfrastructureComponentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=200)
    component_type: Optional[Literal["compute", "database", "cache", "storage", "network", "security"]] = None
    aws_service: Optional[str] = Field(default=None, max_length=100)
    status: Optional[Literal["planned", "provisioning", "active", "degraded", "decommissioned"]] = None
    configuration: Optional[str] = Field(default=None, max_length=2000)
    region: Optional[str] = Field(default=None, max_length=50)
    availability_zones: Optional[str] = Field(default=None, max_length=100)
    monthly_cost: Optional[float] = Field(default=None, ge=0)
    resource_arn: Optional[str] = Field(default=None, max_length=500)


class InfrastructureComponentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    component_type: Literal["compute", "database", "cache", "storage", "network", "security"]
    aws_service: str
    status: Literal["planned", "provisioning", "active", "degraded", "decommissioned"]
    configuration: Optional[str] = None
    region: Optional[str] = None
    availability_zones: Optional[str] = None
    monthly_cost: Optional[float] = None
    resource_arn: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class InfrastructureComponentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[InfrastructureComponentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Validation Check Schemas
class ValidationCheckBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=200)
    check_type: Literal["data_integrity", "performance", "security", "functional", "connectivity"]
    description: Optional[str] = Field(default=None, max_length=2000)
    expected_result: Optional[str] = Field(default=None, max_length=500)
    migration_task_id: str


class ValidationCheckCreate(ValidationCheckBase):
    pass


class ValidationCheckUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=200)
    check_type: Optional[Literal["data_integrity", "performance", "security", "functional", "connectivity"]] = None
    description: Optional[str] = Field(default=None, max_length=2000)
    expected_result: Optional[str] = Field(default=None, max_length=500)
    result: Optional[Literal["passed", "failed", "warning", "pending"]] = None
    actual_result: Optional[str] = Field(default=None, max_length=500)
    error_message: Optional[str] = Field(default=None, max_length=2000)


class ValidationCheckResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    check_type: Literal["data_integrity", "performance", "security", "functional", "connectivity"]
    description: Optional[str] = None
    expected_result: Optional[str] = None
    result: Literal["passed", "failed", "warning", "pending"]
    actual_result: Optional[str] = None
    error_message: Optional[str] = None
    executed_at: Optional[datetime] = None
    migration_task_id: str
    migration_task_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ValidationCheckListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[ValidationCheckResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class TasksByStatus(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    pending: int = 0
    in_progress: int = 0
    completed: int = 0
    failed: int = 0
    blocked: int = 0


class TasksByPhase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    security_hardening: int = 0
    operational_readiness: int = 0
    dependency_decoupling: int = 0
    production_cutover: int = 0


class ComponentsByStatus(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    planned: int = 0
    provisioning: int = 0
    active: int = 0
    degraded: int = 0
    decommissioned: int = 0


class ValidationSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_checks: int = 0
    passed: int = 0
    failed: int = 0
    warning: int = 0
    pending: int = 0


class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_tasks: int
    tasks_by_status: TasksByStatus
    tasks_by_phase: TasksByPhase
    total_components: int
    components_by_status: ComponentsByStatus
    total_monthly_cost: float
    validation_summary: ValidationSummary
    overdue_tasks_count: int