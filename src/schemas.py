from datetime import datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Component Schemas
class ComponentBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=150)
    description: Optional[str] = Field(default=None, max_length=1000)
    component_type: Literal["presentational", "data_table", "simple_form", "complex_widget", "container"]
    phase: int = Field(ge=1, le=4)
    status: Literal["pending", "in_progress", "migrated", "tested", "deployed"] = "pending"
    angular_path: Optional[str] = Field(default=None, max_length=500)
    react_path: Optional[str] = Field(default=None, max_length=500)
    test_coverage: Optional[float] = Field(default=None, ge=0, le=100)
    assignee: Optional[str] = Field(default=None, max_length=100)
    notes: Optional[str] = Field(default=None, max_length=2000)


class ComponentCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=150)
    description: Optional[str] = Field(default=None, max_length=1000)
    component_type: Literal["presentational", "data_table", "simple_form", "complex_widget", "container"]
    phase: int = Field(ge=1, le=4)
    status: Optional[Literal["pending", "in_progress", "migrated", "tested", "deployed"]] = "pending"
    angular_path: Optional[str] = Field(default=None, max_length=500)
    react_path: Optional[str] = Field(default=None, max_length=500)
    test_coverage: Optional[float] = Field(default=None, ge=0, le=100)
    assignee: Optional[str] = Field(default=None, max_length=100)
    notes: Optional[str] = Field(default=None, max_length=2000)


class ComponentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=150)
    description: Optional[str] = Field(default=None, max_length=1000)
    component_type: Optional[Literal["presentational", "data_table", "simple_form", "complex_widget", "container"]] = None
    phase: Optional[int] = Field(default=None, ge=1, le=4)
    status: Optional[Literal["pending", "in_progress", "migrated", "tested", "deployed"]] = None
    angular_path: Optional[str] = Field(default=None, max_length=500)
    react_path: Optional[str] = Field(default=None, max_length=500)
    test_coverage: Optional[float] = Field(default=None, ge=0, le=100)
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


# TestRun Schemas
class TestRunBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    component_id: str
    test_type: Literal["unit", "component", "integration", "e2e", "visual"]
    result: Literal["passed", "failed", "skipped"]
    tests_passed: int = Field(ge=0)
    tests_failed: int = Field(ge=0)
    tests_skipped: int = Field(ge=0)
    duration_ms: Optional[int] = Field(default=None, ge=0)
    coverage_percent: Optional[float] = Field(default=None, ge=0, le=100)
    error_log: Optional[str] = Field(default=None, max_length=5000)
    executed_at: datetime


class TestRunCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    component_id: str
    test_type: Literal["unit", "component", "integration", "e2e", "visual"]
    result: Literal["passed", "failed", "skipped"]
    tests_passed: int = Field(ge=0)
    tests_failed: int = Field(ge=0)
    tests_skipped: int = Field(ge=0)
    duration_ms: Optional[int] = Field(default=None, ge=0)
    coverage_percent: Optional[float] = Field(default=None, ge=0, le=100)
    error_log: Optional[str] = Field(default=None, max_length=5000)
    executed_at: datetime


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


# Defect Schemas
class DefectBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    component_id: Optional[str] = None
    title: str = Field(max_length=200)
    description: Optional[str] = Field(default=None, max_length=5000)
    severity: Literal["critical", "high", "medium", "low"]
    status: Literal["open", "in_progress", "resolved", "closed"] = "open"
    reported_by: Optional[str] = Field(default=None, max_length=100)
    assigned_to: Optional[str] = Field(default=None, max_length=100)
    resolution_notes: Optional[str] = Field(default=None, max_length=2000)
    resolved_at: Optional[datetime] = None


class DefectCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    component_id: Optional[str] = None
    title: str = Field(max_length=200)
    description: Optional[str] = Field(default=None, max_length=5000)
    severity: Literal["critical", "high", "medium", "low"]
    status: Optional[Literal["open", "in_progress", "resolved", "closed"]] = "open"
    reported_by: Optional[str] = Field(default=None, max_length=100)
    assigned_to: Optional[str] = Field(default=None, max_length=100)


class DefectUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    component_id: Optional[str] = None
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=5000)
    severity: Optional[Literal["critical", "high", "medium", "low"]] = None
    status: Optional[Literal["open", "in_progress", "resolved", "closed"]] = None
    reported_by: Optional[str] = Field(default=None, max_length=100)
    assigned_to: Optional[str] = Field(default=None, max_length=100)
    resolution_notes: Optional[str] = Field(default=None, max_length=2000)


class DefectResponse(DefectBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    defect_number: str
    component_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class DefectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[DefectResponse]
    total: int
    page: int
    page_size: int


# Dashboard Schemas
class ComponentsByStatus(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    pending: int = 0
    in_progress: int = 0
    migrated: int = 0
    tested: int = 0
    deployed: int = 0


class ComponentsByPhase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    phase_1: int = 0
    phase_2: int = 0
    phase_3: int = 0
    phase_4: int = 0


class DefectsBySeverity(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    critical: int = 0
    high: int = 0
    medium: int = 0
    low: int = 0


class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_components: int
    components_by_status: ComponentsByStatus
    components_by_phase: ComponentsByPhase
    total_test_runs: int
    test_pass_rate: float
    open_defects: int
    defects_by_severity: DefectsBySeverity
    average_test_coverage: Optional[float] = None