from datetime import datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Component Schemas
class ComponentBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=150)
    description: Optional[str] = Field(default=None, max_length=1000)
    angular_path: str = Field(..., max_length=500)
    react_path: Optional[str] = Field(default=None, max_length=500)
    wave: int = Field(..., ge=1, le=4)
    priority: Literal["critical", "high", "medium", "low"]
    status: Literal["pending", "in_progress", "migrated", "tested", "deployed"] = "pending"
    complexity: Literal["simple", "moderate", "complex"]
    estimated_hours: Optional[float] = Field(default=None, ge=0)
    actual_hours: Optional[float] = Field(default=None, ge=0)
    assignee: Optional[str] = Field(default=None, max_length=100)
    notes: Optional[str] = Field(default=None, max_length=2000)


class ComponentCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=150)
    description: Optional[str] = Field(default=None, max_length=1000)
    angular_path: str = Field(..., max_length=500)
    react_path: Optional[str] = Field(default=None, max_length=500)
    wave: int = Field(..., ge=1, le=4)
    priority: Literal["critical", "high", "medium", "low"]
    status: Optional[Literal["pending", "in_progress", "migrated", "tested", "deployed"]] = "pending"
    complexity: Literal["simple", "moderate", "complex"]
    estimated_hours: Optional[float] = Field(default=None, ge=0)
    assignee: Optional[str] = Field(default=None, max_length=100)
    notes: Optional[str] = Field(default=None, max_length=2000)


class ComponentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=150)
    description: Optional[str] = Field(default=None, max_length=1000)
    react_path: Optional[str] = Field(default=None, max_length=500)
    wave: Optional[int] = Field(default=None, ge=1, le=4)
    priority: Optional[Literal["critical", "high", "medium", "low"]] = None
    status: Optional[Literal["pending", "in_progress", "migrated", "tested", "deployed"]] = None
    complexity: Optional[Literal["simple", "moderate", "complex"]] = None
    estimated_hours: Optional[float] = Field(default=None, ge=0)
    actual_hours: Optional[float] = Field(default=None, ge=0)
    assignee: Optional[str] = Field(default=None, max_length=100)
    notes: Optional[str] = Field(default=None, max_length=2000)


class ComponentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    angular_path: str
    react_path: Optional[str] = None
    wave: int
    priority: Literal["critical", "high", "medium", "low"]
    status: Literal["pending", "in_progress", "migrated", "tested", "deployed"]
    complexity: Literal["simple", "moderate", "complex"]
    estimated_hours: Optional[float] = None
    actual_hours: Optional[float] = None
    assignee: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ComponentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ComponentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# TestResult Schemas
class TestResultBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    component_id: str
    test_type: Literal["unit", "integration", "e2e", "performance", "accessibility"]
    status: Literal["passed", "failed", "skipped"]
    coverage_percent: Optional[float] = Field(default=None, ge=0, le=100)
    tests_passed: int = Field(..., ge=0)
    tests_failed: int = Field(..., ge=0)
    tests_skipped: int = Field(..., ge=0)
    duration_seconds: Optional[float] = Field(default=None, ge=0)
    lighthouse_score: Optional[int] = Field(default=None, ge=0, le=100)
    error_details: Optional[str] = Field(default=None, max_length=5000)
    run_date: datetime


class TestResultCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    component_id: str
    test_type: Literal["unit", "integration", "e2e", "performance", "accessibility"]
    status: Literal["passed", "failed", "skipped"]
    coverage_percent: Optional[float] = Field(default=None, ge=0, le=100)
    tests_passed: int = Field(..., ge=0)
    tests_failed: int = Field(..., ge=0)
    tests_skipped: int = Field(..., ge=0)
    duration_seconds: Optional[float] = Field(default=None, ge=0)
    lighthouse_score: Optional[int] = Field(default=None, ge=0, le=100)
    error_details: Optional[str] = Field(default=None, max_length=5000)
    run_date: datetime


class TestResultResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    component_id: str
    component_name: Optional[str] = None
    test_type: Literal["unit", "integration", "e2e", "performance", "accessibility"]
    status: Literal["passed", "failed", "skipped"]
    coverage_percent: Optional[float] = None
    tests_passed: int
    tests_failed: int
    tests_skipped: int
    duration_seconds: Optional[float] = None
    lighthouse_score: Optional[int] = None
    error_details: Optional[str] = None
    run_date: datetime
    created_at: datetime
    updated_at: datetime


class TestResultListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TestResultResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Incident Schemas
class IncidentBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(..., max_length=200)
    description: str = Field(..., max_length=5000)
    severity: Literal["critical", "major", "minor", "trivial"]
    status: Literal["open", "investigating", "resolved", "closed"] = "open"
    component_id: Optional[str] = None
    reported_by: str = Field(..., max_length=100)
    assigned_to: Optional[str] = Field(default=None, max_length=100)
    root_cause: Optional[str] = Field(default=None, max_length=2000)
    resolution: Optional[str] = Field(default=None, max_length=2000)
    reported_at: datetime
    resolved_at: Optional[datetime] = None


class IncidentCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(..., max_length=200)
    description: str = Field(..., max_length=5000)
    severity: Literal["critical", "major", "minor", "trivial"]
    status: Optional[Literal["open", "investigating", "resolved", "closed"]] = "open"
    component_id: Optional[str] = None
    reported_by: str = Field(..., max_length=100)
    assigned_to: Optional[str] = Field(default=None, max_length=100)
    reported_at: datetime


class IncidentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=5000)
    severity: Optional[Literal["critical", "major", "minor", "trivial"]] = None
    status: Optional[Literal["open", "investigating", "resolved", "closed"]] = None
    component_id: Optional[str] = None
    assigned_to: Optional[str] = Field(default=None, max_length=100)
    root_cause: Optional[str] = Field(default=None, max_length=2000)
    resolution: Optional[str] = Field(default=None, max_length=2000)
    resolved_at: Optional[datetime] = None


class IncidentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    incident_number: str
    title: str
    description: str
    severity: Literal["critical", "major", "minor", "trivial"]
    status: Literal["open", "investigating", "resolved", "closed"]
    component_id: Optional[str] = None
    component_name: Optional[str] = None
    reported_by: str
    assigned_to: Optional[str] = None
    root_cause: Optional[str] = None
    resolution: Optional[str] = None
    reported_at: datetime
    resolved_at: Optional[datetime] = None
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
class ComponentsByStatus(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    pending: int = 0
    in_progress: int = 0
    migrated: int = 0
    tested: int = 0
    deployed: int = 0


class ComponentsByWave(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    wave_1: int = 0
    wave_2: int = 0
    wave_3: int = 0
    wave_4: int = 0


class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_components: int
    components_by_status: ComponentsByStatus
    components_by_wave: ComponentsByWave
    avg_unit_coverage: float
    avg_integration_coverage: float
    avg_e2e_coverage: float
    open_incidents: int
    critical_incidents: int
    migration_progress_percent: float