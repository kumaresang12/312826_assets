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
    description: Optional[str] = Field(default=None, max_length=500)
    angular_path: str = Field(..., max_length=300)
    react_path: Optional[str] = Field(default=None, max_length=300)
    status: Literal["pending", "in_progress", "testing", "completed", "rolled_back"] = "pending"
    wave: Literal["alpha", "beta", "gamma", "delta", "omega"]
    complexity: Literal["low", "medium", "high", "critical"]
    assigned_developer: Optional[str] = Field(default=None, max_length=100)
    estimated_hours: Optional[float] = Field(default=None, ge=0)
    actual_hours: Optional[float] = Field(default=None, ge=0)
    notes: Optional[str] = Field(default=None, max_length=1000)


class ComponentCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=150)
    description: Optional[str] = Field(default=None, max_length=500)
    angular_path: str = Field(..., max_length=300)
    react_path: Optional[str] = Field(default=None, max_length=300)
    status: Optional[Literal["pending", "in_progress", "testing", "completed", "rolled_back"]] = "pending"
    wave: Literal["alpha", "beta", "gamma", "delta", "omega"]
    complexity: Literal["low", "medium", "high", "critical"]
    assigned_developer: Optional[str] = Field(default=None, max_length=100)
    estimated_hours: Optional[float] = Field(default=None, ge=0)
    notes: Optional[str] = Field(default=None, max_length=1000)


class ComponentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=150)
    description: Optional[str] = Field(default=None, max_length=500)
    angular_path: Optional[str] = Field(default=None, max_length=300)
    react_path: Optional[str] = Field(default=None, max_length=300)
    status: Optional[Literal["pending", "in_progress", "testing", "completed", "rolled_back"]] = None
    wave: Optional[Literal["alpha", "beta", "gamma", "delta", "omega"]] = None
    complexity: Optional[Literal["low", "medium", "high", "critical"]] = None
    assigned_developer: Optional[str] = Field(default=None, max_length=100)
    estimated_hours: Optional[float] = Field(default=None, ge=0)
    actual_hours: Optional[float] = Field(default=None, ge=0)
    notes: Optional[str] = Field(default=None, max_length=1000)


class ComponentResponse(ComponentBase):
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
    test_type: Literal["unit", "integration", "e2e", "visual", "performance", "accessibility"]
    result: Literal["passed", "failed", "skipped", "running"]
    coverage_percent: Optional[float] = Field(default=None, ge=0, le=100)
    tests_passed: Optional[int] = Field(default=None, ge=0)
    tests_failed: Optional[int] = Field(default=None, ge=0)
    tests_skipped: Optional[int] = Field(default=None, ge=0)
    duration_seconds: Optional[int] = Field(default=None, ge=0)
    run_date: datetime
    error_log: Optional[str] = Field(default=None, max_length=5000)


class TestRunCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    component_id: str
    test_type: Literal["unit", "integration", "e2e", "visual", "performance", "accessibility"]
    result: Literal["passed", "failed", "skipped", "running"]
    coverage_percent: Optional[float] = Field(default=None, ge=0, le=100)
    tests_passed: Optional[int] = Field(default=None, ge=0)
    tests_failed: Optional[int] = Field(default=None, ge=0)
    tests_skipped: Optional[int] = Field(default=None, ge=0)
    duration_seconds: Optional[int] = Field(default=None, ge=0)
    run_date: datetime
    error_log: Optional[str] = Field(default=None, max_length=5000)


class TestRunUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    result: Optional[Literal["passed", "failed", "skipped", "running"]] = None
    coverage_percent: Optional[float] = Field(default=None, ge=0, le=100)
    tests_passed: Optional[int] = Field(default=None, ge=0)
    tests_failed: Optional[int] = Field(default=None, ge=0)
    tests_skipped: Optional[int] = Field(default=None, ge=0)
    duration_seconds: Optional[int] = Field(default=None, ge=0)
    error_log: Optional[str] = Field(default=None, max_length=5000)


class TestRunResponse(TestRunBase):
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
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    severity: Literal["p0", "p1", "p2", "p3"]
    status: Literal["open", "in_progress", "resolved", "closed", "wont_fix"] = "open"
    assigned_to: Optional[str] = Field(default=None, max_length=100)
    root_cause: Optional[str] = Field(default=None, max_length=1000)
    resolution: Optional[str] = Field(default=None, max_length=1000)


class DefectCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    component_id: Optional[str] = None
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    severity: Literal["p0", "p1", "p2", "p3"]
    status: Optional[Literal["open", "in_progress", "resolved", "closed", "wont_fix"]] = "open"
    assigned_to: Optional[str] = Field(default=None, max_length=100)
    root_cause: Optional[str] = Field(default=None, max_length=1000)
    resolution: Optional[str] = Field(default=None, max_length=1000)


class DefectUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    component_id: Optional[str] = None
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    severity: Optional[Literal["p0", "p1", "p2", "p3"]] = None
    status: Optional[Literal["open", "in_progress", "resolved", "closed", "wont_fix"]] = None
    assigned_to: Optional[str] = Field(default=None, max_length=100)
    root_cause: Optional[str] = Field(default=None, max_length=1000)
    resolution: Optional[str] = Field(default=None, max_length=1000)


class DefectResponse(DefectBase):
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
    testing: int = 0
    completed: int = 0
    rolled_back: int = 0


class ComponentsByWave(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    alpha: int = 0
    beta: int = 0
    gamma: int = 0
    delta: int = 0
    omega: int = 0


class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_components: int
    components_by_status: ComponentsByStatus
    components_by_wave: ComponentsByWave
    total_defects: int
    open_defects: int
    critical_defects: int = 0
    avg_coverage_percent: float
    tests_today: int