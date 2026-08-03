from datetime import datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Component schemas
class ComponentBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    angular_path: str = Field(..., max_length=500)
    react_path: Optional[str] = Field(default=None, max_length=500)
    status: Literal["pending", "in_progress", "migrated", "verified"]
    phase: Literal["phase_1", "phase_2", "phase_3", "phase_4"]
    complexity: Literal["low", "medium", "high"]
    estimated_hours: Optional[float] = Field(default=None, ge=0)
    actual_hours: Optional[float] = Field(default=None, ge=0)
    assignee: Optional[str] = Field(default=None, max_length=100)
    notes: Optional[str] = Field(default=None, max_length=2000)


class ComponentCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    angular_path: str = Field(..., max_length=500)
    react_path: Optional[str] = Field(default=None, max_length=500)
    status: Literal["pending", "in_progress", "migrated", "verified"]
    phase: Literal["phase_1", "phase_2", "phase_3", "phase_4"]
    complexity: Literal["low", "medium", "high"]
    estimated_hours: Optional[float] = Field(default=None, ge=0)
    assignee: Optional[str] = Field(default=None, max_length=100)
    notes: Optional[str] = Field(default=None, max_length=2000)


class ComponentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    react_path: Optional[str] = Field(default=None, max_length=500)
    status: Optional[Literal["pending", "in_progress", "migrated", "verified"]] = None
    phase: Optional[Literal["phase_1", "phase_2", "phase_3", "phase_4"]] = None
    complexity: Optional[Literal["low", "medium", "high"]] = None
    estimated_hours: Optional[float] = Field(default=None, ge=0)
    actual_hours: Optional[float] = Field(default=None, ge=0)
    assignee: Optional[str] = Field(default=None, max_length=100)
    notes: Optional[str] = Field(default=None, max_length=2000)


class ComponentResponse(ComponentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime


class ComponentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ComponentResponse]
    total: int
    page: int
    page_size: int


# TestRun schemas
class TestRunBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    component_id: str
    test_type: Literal["unit", "integration", "e2e"]
    status: Literal["pending", "running", "passed", "failed"]
    total_tests: Optional[int] = Field(default=0, ge=0)
    passed_tests: Optional[int] = Field(default=0, ge=0)
    failed_tests: Optional[int] = Field(default=0, ge=0)
    coverage_percent: Optional[float] = Field(default=None, ge=0, le=100)
    duration_seconds: Optional[int] = Field(default=None, ge=0)
    run_date: datetime
    error_log: Optional[str] = Field(default=None, max_length=5000)


class TestRunCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    component_id: str
    test_type: Literal["unit", "integration", "e2e"]
    status: Literal["pending", "running", "passed", "failed"]
    total_tests: Optional[int] = Field(default=0, ge=0)
    passed_tests: Optional[int] = Field(default=0, ge=0)
    failed_tests: Optional[int] = Field(default=0, ge=0)
    coverage_percent: Optional[float] = Field(default=None, ge=0, le=100)
    duration_seconds: Optional[int] = Field(default=None, ge=0)
    run_date: datetime
    error_log: Optional[str] = Field(default=None, max_length=5000)


class TestRunUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Optional[Literal["pending", "running", "passed", "failed"]] = None
    total_tests: Optional[int] = Field(default=None, ge=0)
    passed_tests: Optional[int] = Field(default=None, ge=0)
    failed_tests: Optional[int] = Field(default=None, ge=0)
    coverage_percent: Optional[float] = Field(default=None, ge=0, le=100)
    duration_seconds: Optional[int] = Field(default=None, ge=0)
    error_log: Optional[str] = Field(default=None, max_length=5000)


class TestRunResponse(TestRunBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    component_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class TestRunListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TestRunResponse]
    total: int
    page: int
    page_size: int


# QualityMetric schemas
class QualityMetricBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    component_id: str
    metric_type: Literal["lighthouse", "bundle_size", "coverage", "performance"]
    value: float
    target_value: Optional[float] = None
    unit: str = Field(..., max_length=50)
    recorded_at: datetime
    notes: Optional[str] = Field(default=None, max_length=1000)


class QualityMetricCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    component_id: str
    metric_type: Literal["lighthouse", "bundle_size", "coverage", "performance"]
    value: float
    target_value: Optional[float] = None
    unit: str = Field(..., max_length=50)
    recorded_at: datetime
    notes: Optional[str] = Field(default=None, max_length=1000)


class QualityMetricResponse(QualityMetricBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    component_name: Optional[str] = None
    passes_threshold: Optional[bool] = None
    created_at: datetime
    updated_at: datetime


class QualityMetricListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[QualityMetricResponse]
    total: int
    page: int
    page_size: int


# Dashboard schemas
class ComponentsByStatus(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    pending: int = 0
    in_progress: int = 0
    migrated: int = 0
    verified: int = 0


class ComponentsByPhase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    phase_1: int = 0
    phase_2: int = 0
    phase_3: int = 0
    phase_4: int = 0


class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_components: int
    components_by_status: ComponentsByStatus
    components_by_phase: ComponentsByPhase
    avg_coverage: float
    avg_lighthouse_score: float
    total_test_runs: Optional[int] = 0
    passed_test_runs: Optional[int] = 0
    failed_test_runs: Optional[int] = 0