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


# Service Schemas
class ServiceBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    wave: int = Field(..., ge=1, le=10)
    migration_lead: str = Field(..., max_length=100)
    java_repo_url: Optional[str] = Field(default=None, max_length=255)
    python_repo_url: Optional[str] = Field(default=None, max_length=255)
    licensing_cost_annual: Optional[float] = Field(default=None, ge=0)
    target_cutover_date: Optional[date] = None


class ServiceCreate(ServiceBase):
    pass


class ServiceUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    wave: Optional[int] = Field(default=None, ge=1, le=10)
    migration_lead: Optional[str] = Field(default=None, max_length=100)
    status: Optional[Literal['pending', 'in_progress', 'parallel_running', 'cutover', 'completed', 'rolled_back']] = None
    java_repo_url: Optional[str] = Field(default=None, max_length=255)
    python_repo_url: Optional[str] = Field(default=None, max_length=255)
    licensing_cost_annual: Optional[float] = Field(default=None, ge=0)
    actual_savings_realized: Optional[float] = Field(default=None, ge=0)
    target_cutover_date: Optional[date] = None
    actual_cutover_date: Optional[date] = None


class ServiceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    wave: int
    migration_lead: str
    status: Literal['pending', 'in_progress', 'parallel_running', 'cutover', 'completed', 'rolled_back']
    java_repo_url: Optional[str] = None
    python_repo_url: Optional[str] = None
    licensing_cost_annual: Optional[float] = None
    actual_savings_realized: Optional[float] = None
    target_cutover_date: Optional[date] = None
    actual_cutover_date: Optional[date] = None
    created_at: datetime
    updated_at: datetime


class ServiceListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[ServiceResponse]
    total: int
    page: int
    page_size: int


# Validation Schemas
class ValidationBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    service_id: str
    run_date: datetime
    pylint_score: Optional[float] = Field(default=None, ge=0, le=10)
    test_coverage_unit: Optional[float] = Field(default=None, ge=0, le=100)
    test_coverage_integration: Optional[float] = Field(default=None, ge=0, le=100)
    contract_tests_passed: Optional[bool] = None
    latency_p95_ms: Optional[float] = Field(default=None, ge=0)
    throughput_rps: Optional[float] = Field(default=None, ge=0)
    memory_usage_mb: Optional[float] = Field(default=None, ge=0)
    security_vulnerabilities_critical: Optional[int] = Field(default=None, ge=0)
    security_vulnerabilities_high: Optional[int] = Field(default=None, ge=0)
    notes: Optional[str] = Field(default=None, max_length=1000)


class ValidationCreate(ValidationBase):
    pass


class ValidationUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    result: Optional[Literal['passed', 'failed', 'in_progress']] = None
    pylint_score: Optional[float] = Field(default=None, ge=0, le=10)
    test_coverage_unit: Optional[float] = Field(default=None, ge=0, le=100)
    test_coverage_integration: Optional[float] = Field(default=None, ge=0, le=100)
    contract_tests_passed: Optional[bool] = None
    latency_p95_ms: Optional[float] = Field(default=None, ge=0)
    throughput_rps: Optional[float] = Field(default=None, ge=0)
    memory_usage_mb: Optional[float] = Field(default=None, ge=0)
    security_vulnerabilities_critical: Optional[int] = Field(default=None, ge=0)
    security_vulnerabilities_high: Optional[int] = Field(default=None, ge=0)
    notes: Optional[str] = Field(default=None, max_length=1000)


class ValidationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    service_id: str
    service_name: Optional[str] = None
    run_date: datetime
    result: Literal['passed', 'failed', 'in_progress']
    pylint_score: Optional[float] = None
    test_coverage_unit: Optional[float] = None
    test_coverage_integration: Optional[float] = None
    contract_tests_passed: Optional[bool] = None
    latency_p95_ms: Optional[float] = None
    throughput_rps: Optional[float] = None
    memory_usage_mb: Optional[float] = None
    security_vulnerabilities_critical: Optional[int] = None
    security_vulnerabilities_high: Optional[int] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ValidationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[ValidationResponse]
    total: int
    page: int
    page_size: int


# Incident Schemas
class IncidentBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    service_id: str
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    severity: Literal['critical', 'high', 'medium', 'low']
    reported_by: Optional[str] = Field(default=None, max_length=100)


class IncidentCreate(IncidentBase):
    pass


class IncidentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    severity: Optional[Literal['critical', 'high', 'medium', 'low']] = None
    status: Optional[Literal['open', 'investigating', 'resolved', 'closed']] = None
    resolution_notes: Optional[str] = Field(default=None, max_length=2000)
    resolved_at: Optional[datetime] = None


class IncidentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    incident_number: str
    service_id: str
    service_name: Optional[str] = None
    title: str
    description: Optional[str] = None
    severity: Literal['critical', 'high', 'medium', 'low']
    status: Literal['open', 'investigating', 'resolved', 'closed']
    reported_by: Optional[str] = None
    reported_at: datetime
    resolution_notes: Optional[str] = None
    resolved_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class IncidentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[IncidentResponse]
    total: int
    page: int
    page_size: int


# Dashboard Schemas
class ServicesByStatus(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    pending: int = 0
    in_progress: int = 0
    parallel_running: int = 0
    cutover: int = 0
    completed: int = 0
    rolled_back: int = 0


class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_services: int
    services_by_status: ServicesByStatus
    total_licensing_cost_target: float
    total_savings_realized: float
    open_incidents_count: int
    critical_incidents_count: int
    validations_passed_this_week: int
    validations_failed_this_week: int