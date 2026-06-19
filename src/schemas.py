from datetime import datetime, date
from typing import Optional, Literal
from pydantic import BaseModel, ConfigDict, Field


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None


# Workload Schemas
class WorkloadBase(BaseModel):
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    wave: Literal["wave_1", "wave_2", "wave_3", "wave_4"]
    migration_pattern: Literal["rehost", "replatform", "refactor", "rearchitect"]
    source_system: str = Field(..., max_length=200)
    source_details: Optional[str] = Field(default=None, max_length=1000)
    target_service: str = Field(..., max_length=200)
    target_region: Optional[str] = Field(default="us-east-1", max_length=50)
    target_date: Optional[date] = None
    assigned_team: Optional[str] = Field(default=None, max_length=100)
    notes: Optional[str] = Field(default=None, max_length=2000)


class WorkloadCreate(WorkloadBase):
    pass


class WorkloadUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    wave: Optional[Literal["wave_1", "wave_2", "wave_3", "wave_4"]] = None
    status: Optional[Literal["pending", "in_progress", "validating", "completed", "failed"]] = None
    migration_pattern: Optional[Literal["rehost", "replatform", "refactor", "rearchitect"]] = None
    source_system: Optional[str] = Field(default=None, max_length=200)
    source_details: Optional[str] = Field(default=None, max_length=1000)
    target_service: Optional[str] = Field(default=None, max_length=200)
    target_region: Optional[str] = Field(default=None, max_length=50)
    target_date: Optional[date] = None
    assigned_team: Optional[str] = Field(default=None, max_length=100)
    notes: Optional[str] = Field(default=None, max_length=2000)


class WorkloadResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    workload_number: str
    name: str
    description: Optional[str] = None
    wave: Literal["wave_1", "wave_2", "wave_3", "wave_4"]
    status: Literal["pending", "in_progress", "validating", "completed", "failed"]
    migration_pattern: Literal["rehost", "replatform", "refactor", "rearchitect"]
    source_system: str
    source_details: Optional[str] = None
    target_service: str
    target_region: str
    target_date: Optional[date] = None
    assigned_team: Optional[str] = None
    notes: Optional[str] = None
    validation_count: int
    passed_validations: int
    created_at: datetime
    updated_at: datetime


class WorkloadListResponse(BaseModel):
    items: list[WorkloadResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Validation Schemas
class ValidationBase(BaseModel):
    validation_type: Literal["performance", "security", "disaster_recovery", "integration", "uat", "parallel_run"]
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    acceptance_criteria: Optional[str] = Field(default=None, max_length=2000)
    scheduled_date: Optional[date] = None
    assigned_to: Optional[str] = Field(default=None, max_length=100)


class ValidationCreate(ValidationBase):
    workload_id: str


class ValidationUpdate(BaseModel):
    validation_type: Optional[Literal["performance", "security", "disaster_recovery", "integration", "uat", "parallel_run"]] = None
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    status: Optional[Literal["not_started", "in_progress", "passed", "failed", "blocked"]] = None
    acceptance_criteria: Optional[str] = Field(default=None, max_length=2000)
    scheduled_date: Optional[date] = None
    completed_date: Optional[date] = None
    assigned_to: Optional[str] = Field(default=None, max_length=100)
    result_notes: Optional[str] = Field(default=None, max_length=2000)


class ValidationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    workload_id: str
    workload_name: str
    validation_type: Literal["performance", "security", "disaster_recovery", "integration", "uat", "parallel_run"]
    title: str
    description: Optional[str] = None
    status: Literal["not_started", "in_progress", "passed", "failed", "blocked"]
    acceptance_criteria: Optional[str] = None
    scheduled_date: Optional[date] = None
    completed_date: Optional[date] = None
    assigned_to: Optional[str] = None
    result_notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ValidationListResponse(BaseModel):
    items: list[ValidationResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Configuration Schemas
class ConfigurationBase(BaseModel):
    doc_type: Literal["iac_template", "network_diagram", "security_policy", "runbook", "compliance_report"]
    title: str = Field(..., max_length=200)
    content: str
    version: Optional[str] = Field(default="1.0", max_length=20)


class ConfigurationCreate(ConfigurationBase):
    workload_id: str


class ConfigurationUpdate(BaseModel):
    doc_type: Optional[Literal["iac_template", "network_diagram", "security_policy", "runbook", "compliance_report"]] = None
    title: Optional[str] = Field(default=None, max_length=200)
    content: Optional[str] = None
    version: Optional[str] = Field(default=None, max_length=20)


class ConfigurationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    workload_id: str
    workload_name: str
    doc_type: Literal["iac_template", "network_diagram", "security_policy", "runbook", "compliance_report"]
    title: str
    content: str
    version: str
    created_at: datetime
    updated_at: datetime


class ConfigurationListResponse(BaseModel):
    items: list[ConfigurationResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Stats
class WorkloadsByStatus(BaseModel):
    pending: int = 0
    in_progress: int = 0
    validating: int = 0
    completed: int = 0
    failed: int = 0


class WorkloadsByWave(BaseModel):
    wave_1: int = 0
    wave_2: int = 0
    wave_3: int = 0
    wave_4: int = 0


class DashboardStats(BaseModel):
    total_workloads: int
    workloads_by_status: WorkloadsByStatus
    workloads_by_wave: WorkloadsByWave
    total_validations: int
    validations_passed: int
    validations_failed: int
    validations_pending: int
    total_configurations: int