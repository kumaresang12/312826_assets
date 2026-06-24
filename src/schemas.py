from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Application Schemas
class ApplicationBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    java_loc: int = Field(..., ge=1)
    priority: Literal["low", "medium", "high", "critical"]
    target_completion_date: Optional[date] = None
    assigned_team: Optional[str] = Field(default=None, max_length=100)
    test_coverage_target: float = Field(default=85.0, ge=0, le=100)


class ApplicationCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    java_loc: int = Field(..., ge=1)
    priority: Literal["low", "medium", "high", "critical"]
    target_completion_date: Optional[date] = None
    assigned_team: Optional[str] = Field(default=None, max_length=100)
    test_coverage_target: float = Field(default=85.0, ge=0, le=100)


class ApplicationUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    status: Optional[Literal["pending", "in_progress", "testing", "deployed", "rolled_back"]] = None
    priority: Optional[Literal["low", "medium", "high", "critical"]] = None
    target_completion_date: Optional[date] = None
    assigned_team: Optional[str] = Field(default=None, max_length=100)
    test_coverage_target: Optional[float] = Field(default=None, ge=0, le=100)
    current_test_coverage: Optional[float] = Field(default=None, ge=0, le=100)
    python_loc: Optional[int] = Field(default=None, ge=0)


class ApplicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    java_loc: int
    python_loc: Optional[int] = None
    status: Literal["pending", "in_progress", "testing", "deployed", "rolled_back"]
    priority: Literal["low", "medium", "high", "critical"]
    target_completion_date: Optional[date] = None
    assigned_team: Optional[str] = None
    test_coverage_target: float
    current_test_coverage: Optional[float] = None
    created_at: datetime
    updated_at: datetime


class ApplicationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ApplicationResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Benchmark Schemas
class BenchmarkCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    application_id: str
    benchmark_type: Literal["api_response", "batch_job", "memory_usage", "cpu_usage"]
    endpoint_or_job_name: str = Field(..., max_length=300)
    java_baseline_ms: float = Field(..., ge=0)
    python_result_ms: float = Field(..., ge=0)
    notes: Optional[str] = Field(default=None, max_length=1000)


class BenchmarkResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_id: str
    application_name: str
    benchmark_type: Literal["api_response", "batch_job", "memory_usage", "cpu_usage"]
    endpoint_or_job_name: str
    java_baseline_ms: float
    python_result_ms: float
    improvement_percentage: float
    status: Literal["passed", "failed", "within_threshold"]
    notes: Optional[str] = None
    created_at: datetime


class BenchmarkListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[BenchmarkResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class BenchmarkSimpleListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[BenchmarkResponse]


# Incident Schemas
class IncidentCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    application_id: str
    title: str = Field(..., max_length=300)
    description: Optional[str] = Field(default=None, max_length=5000)
    severity: Literal["low", "medium", "high", "critical"]
    reported_by: Optional[str] = Field(default=None, max_length=150)


class IncidentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, max_length=300)
    description: Optional[str] = Field(default=None, max_length=5000)
    severity: Optional[Literal["low", "medium", "high", "critical"]] = None
    status: Optional[Literal["open", "investigating", "resolved", "closed"]] = None
    resolution_notes: Optional[str] = Field(default=None, max_length=2000)
    assigned_to: Optional[str] = Field(default=None, max_length=150)


class IncidentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    incident_number: str
    application_id: str
    application_name: str
    title: str
    description: Optional[str] = None
    severity: Literal["low", "medium", "high", "critical"]
    status: Literal["open", "investigating", "resolved", "closed"]
    reported_by: Optional[str] = None
    assigned_to: Optional[str] = None
    resolution_notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class IncidentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[IncidentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class ApplicationsByStatus(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    pending: int = 0
    in_progress: int = 0
    testing: int = 0
    deployed: int = 0
    rolled_back: int = 0


class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_applications: int
    applications_by_status: ApplicationsByStatus
    avg_test_coverage: float
    total_benchmarks: int
    benchmarks_passed_percentage: float
    open_incidents: int
    critical_incidents: int