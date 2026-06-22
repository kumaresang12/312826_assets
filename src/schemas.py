from datetime import datetime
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
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    wave: int = Field(..., ge=1, le=5)
    java_version: str = Field(..., max_length=20)
    target_python_version: str = Field(..., max_length=20)
    repository_url: Optional[str] = Field(default=None, max_length=255)
    team_lead: Optional[str] = Field(default=None, max_length=100)


class ApplicationCreate(ApplicationBase):
    status: Optional[Literal['not_started', 'in_progress', 'dev_complete', 'cutover_ready', 'in_hypercare', 'completed']] = 'not_started'


class ApplicationUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    wave: Optional[int] = Field(default=None, ge=1, le=5)
    java_version: Optional[str] = Field(default=None, max_length=20)
    target_python_version: Optional[str] = Field(default=None, max_length=20)
    repository_url: Optional[str] = Field(default=None, max_length=255)
    team_lead: Optional[str] = Field(default=None, max_length=100)
    status: Optional[Literal['not_started', 'in_progress', 'dev_complete', 'cutover_ready', 'in_hypercare', 'completed']] = None
    unit_test_coverage: Optional[float] = Field(default=None, ge=0, le=100)
    integration_test_coverage: Optional[float] = Field(default=None, ge=0, le=100)


class ApplicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    wave: int
    java_version: str
    target_python_version: str
    repository_url: Optional[str] = None
    team_lead: Optional[str] = None
    status: Literal['not_started', 'in_progress', 'dev_complete', 'cutover_ready', 'in_hypercare', 'completed']
    unit_test_coverage: Optional[float] = None
    integration_test_coverage: Optional[float] = None
    created_at: datetime
    updated_at: datetime


class ApplicationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ApplicationResponse]
    total: int
    page: int
    page_size: int


# Benchmark Schemas
class BenchmarkCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    application_id: str
    test_type: Literal['load', 'stress', 'endurance']
    java_response_time_p95: float = Field(..., ge=0)
    python_response_time_p95: float = Field(..., ge=0)
    java_throughput: float = Field(..., ge=0)
    python_throughput: float = Field(..., ge=0)
    java_error_rate: float = Field(..., ge=0, le=100)
    python_error_rate: float = Field(..., ge=0, le=100)
    notes: Optional[str] = Field(default=None, max_length=1000)


class BenchmarkUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    test_type: Optional[Literal['load', 'stress', 'endurance']] = None
    java_response_time_p95: Optional[float] = Field(default=None, ge=0)
    python_response_time_p95: Optional[float] = Field(default=None, ge=0)
    java_throughput: Optional[float] = Field(default=None, ge=0)
    python_throughput: Optional[float] = Field(default=None, ge=0)
    java_error_rate: Optional[float] = Field(default=None, ge=0, le=100)
    python_error_rate: Optional[float] = Field(default=None, ge=0, le=100)
    notes: Optional[str] = Field(default=None, max_length=1000)
    result: Optional[Literal['pass', 'fail', 'pending']] = None


class BenchmarkResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_id: str
    application_name: Optional[str] = None
    test_type: Literal['load', 'stress', 'endurance']
    java_response_time_p95: float
    python_response_time_p95: float
    response_time_variance: Optional[float] = None
    java_throughput: float
    python_throughput: float
    throughput_ratio: Optional[float] = None
    java_error_rate: float
    python_error_rate: float
    result: Literal['pass', 'fail', 'pending']
    notes: Optional[str] = None
    executed_at: datetime
    created_at: datetime
    updated_at: datetime


class BenchmarkListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[BenchmarkResponse]
    total: int
    page: int
    page_size: int


# Quality Gate Schemas
class QualityGateCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    application_id: str
    gate_type: Literal['wave_readiness', 'dev_completion', 'pre_cutover', 'hypercare_closure', 'handover']
    decision: Literal['go', 'no_go', 'pending']
    decided_by: Optional[str] = Field(default=None, max_length=100)
    evidence_summary: Optional[str] = Field(default=None, max_length=2000)
    blockers: Optional[str] = Field(default=None, max_length=1000)


class QualityGateUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    gate_type: Optional[Literal['wave_readiness', 'dev_completion', 'pre_cutover', 'hypercare_closure', 'handover']] = None
    decision: Optional[Literal['go', 'no_go', 'pending']] = None
    decided_by: Optional[str] = Field(default=None, max_length=100)
    evidence_summary: Optional[str] = Field(default=None, max_length=2000)
    blockers: Optional[str] = Field(default=None, max_length=1000)


class QualityGateResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_id: str
    application_name: Optional[str] = None
    gate_type: Literal['wave_readiness', 'dev_completion', 'pre_cutover', 'hypercare_closure', 'handover']
    decision: Literal['go', 'no_go', 'pending']
    decided_by: Optional[str] = None
    evidence_summary: Optional[str] = None
    blockers: Optional[str] = None
    decided_at: datetime
    created_at: datetime
    updated_at: datetime


class QualityGateListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[QualityGateResponse]
    total: int
    page: int
    page_size: int


# Dashboard Schemas
class ApplicationsByStatus(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    not_started: int = 0
    in_progress: int = 0
    dev_complete: int = 0
    cutover_ready: int = 0
    in_hypercare: int = 0
    completed: int = 0


class ApplicationsByWave(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    wave_1: int = 0
    wave_2: int = 0
    wave_3: int = 0
    wave_4: int = 0
    wave_5: int = 0


class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_applications: int
    applications_by_status: ApplicationsByStatus
    applications_by_wave: ApplicationsByWave
    benchmark_pass_rate: float
    recent_quality_gates: List[QualityGateResponse]
    avg_test_coverage: float