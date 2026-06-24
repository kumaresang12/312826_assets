"""Pydantic schemas for request/response validation."""
from datetime import datetime
from typing import Optional, Literal, Any
from pydantic import BaseModel, ConfigDict, Field


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Module Schemas
class ModuleBase(BaseModel):
    name: str = Field(..., max_length=150)
    description: Optional[str] = Field(default=None, max_length=1000)
    php_path: str = Field(..., max_length=500)
    python_path: Optional[str] = Field(default=None, max_length=500)
    priority: Literal["critical", "high", "medium", "low"]


class ModuleCreate(ModuleBase):
    estimated_effort_hours: Optional[int] = Field(default=None, ge=1)
    assigned_to: Optional[str] = Field(default=None, max_length=100)


class ModuleUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=150)
    description: Optional[str] = Field(default=None, max_length=1000)
    php_path: Optional[str] = Field(default=None, max_length=500)
    python_path: Optional[str] = Field(default=None, max_length=500)
    status: Optional[Literal["pending", "in_progress", "testing", "deployed", "rollback"]] = None
    priority: Optional[Literal["critical", "high", "medium", "low"]] = None
    test_coverage: Optional[float] = Field(default=None, ge=0, le=100)
    traffic_percentage: Optional[int] = Field(default=None, ge=0, le=100)
    estimated_effort_hours: Optional[int] = Field(default=None, ge=1)
    actual_effort_hours: Optional[int] = Field(default=None, ge=0)
    assigned_to: Optional[str] = Field(default=None, max_length=100)


class ModuleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    php_path: str
    python_path: Optional[str] = None
    status: Literal["pending", "in_progress", "testing", "deployed", "rollback"]
    priority: Literal["critical", "high", "medium", "low"]
    test_coverage: float
    traffic_percentage: int
    estimated_effort_hours: Optional[int] = None
    actual_effort_hours: Optional[int] = None
    assigned_to: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ModuleListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[ModuleResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# TestRun Schemas
class TestRunBase(BaseModel):
    module_id: str
    test_type: Literal["unit", "integration", "performance", "security"]


class TestRunCreate(TestRunBase):
    total_tests: int = Field(default=0, ge=0)
    passed_tests: int = Field(default=0, ge=0)
    failed_tests: int = Field(default=0, ge=0)
    coverage_percentage: float = Field(default=0, ge=0, le=100)
    p95_latency_ms: Optional[int] = Field(default=None, ge=0)
    error_rate: Optional[float] = Field(default=None, ge=0, le=100)
    notes: Optional[str] = Field(default=None, max_length=2000)


class TestRunUpdate(BaseModel):
    result: Optional[Literal["passed", "failed", "running"]] = None
    total_tests: Optional[int] = Field(default=None, ge=0)
    passed_tests: Optional[int] = Field(default=None, ge=0)
    failed_tests: Optional[int] = Field(default=None, ge=0)
    coverage_percentage: Optional[float] = Field(default=None, ge=0, le=100)
    p95_latency_ms: Optional[int] = Field(default=None, ge=0)
    error_rate: Optional[float] = Field(default=None, ge=0, le=100)
    notes: Optional[str] = Field(default=None, max_length=2000)


class TestRunResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    module_id: str
    module_name: str
    test_type: Literal["unit", "integration", "performance", "security"]
    result: Literal["passed", "failed", "running"]
    total_tests: int
    passed_tests: int
    failed_tests: int
    coverage_percentage: float
    p95_latency_ms: Optional[int] = None
    error_rate: Optional[float] = None
    notes: Optional[str] = None
    executed_at: datetime
    created_at: datetime
    updated_at: datetime


class TestRunListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[TestRunResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Incident Schemas
class IncidentBase(BaseModel):
    title: str = Field(..., max_length=200)
    severity: Literal["P1", "P2", "P3", "P4"]
    module_id: str


class IncidentCreate(IncidentBase):
    description: Optional[str] = Field(default=None, max_length=5000)
    assigned_to: Optional[str] = Field(default=None, max_length=100)
    root_cause: Optional[str] = Field(default=None, max_length=2000)
    resolution: Optional[str] = Field(default=None, max_length=2000)


class IncidentUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=5000)
    severity: Optional[Literal["P1", "P2", "P3", "P4"]] = None
    status: Optional[Literal["open", "investigating", "resolved", "closed"]] = None
    assigned_to: Optional[str] = Field(default=None, max_length=100)
    root_cause: Optional[str] = Field(default=None, max_length=2000)
    resolution: Optional[str] = Field(default=None, max_length=2000)
    resolved_at: Optional[datetime] = None


class IncidentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    incident_number: str
    title: str
    description: Optional[str] = None
    severity: Literal["P1", "P2", "P3", "P4"]
    status: Literal["open", "investigating", "resolved", "closed"]
    module_id: str
    module_name: str
    assigned_to: Optional[str] = None
    root_cause: Optional[str] = None
    resolution: Optional[str] = None
    resolved_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class IncidentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[IncidentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class ModulesByStatus(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    pending: int = 0
    in_progress: int = 0
    testing: int = 0
    deployed: int = 0
    rollback: int = 0


class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_modules: int
    modules_by_status: ModulesByStatus
    average_test_coverage: float
    total_incidents: int
    open_incidents: int
    p1_incidents: int
    recent_test_runs: int
    overall_traffic_percentage: float


# Health Response
class HealthResponse(BaseModel):
    status: str