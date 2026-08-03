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
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    angular_path: Optional[str] = Field(default=None, max_length=255)
    wave: Literal["alpha", "beta", "rc", "ga"]
    priority: int = Field(..., ge=1, le=5)
    assigned_to: Optional[str] = Field(default=None, max_length=100)


class ComponentCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    angular_path: Optional[str] = Field(default=None, max_length=255)
    wave: Literal["alpha", "beta", "rc", "ga"]
    priority: int = Field(..., ge=1, le=5)
    assigned_to: Optional[str] = Field(default=None, max_length=100)


class ComponentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    angular_path: Optional[str] = Field(default=None, max_length=255)
    react_path: Optional[str] = Field(default=None, max_length=255)
    wave: Optional[Literal["alpha", "beta", "rc", "ga"]] = None
    status: Optional[Literal["pending", "in_progress", "testing", "completed", "blocked"]] = None
    priority: Optional[int] = Field(default=None, ge=1, le=5)
    assigned_to: Optional[str] = Field(default=None, max_length=100)
    notes: Optional[str] = Field(default=None, max_length=1000)


class ComponentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    angular_path: Optional[str] = None
    react_path: Optional[str] = None
    wave: Literal["alpha", "beta", "rc", "ga"]
    status: Literal["pending", "in_progress", "testing", "completed", "blocked"]
    priority: int
    assigned_to: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ComponentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ComponentResponse]
    total: int
    page: int
    page_size: int


# TestResult Schemas
class TestResultCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    component_id: str
    test_type: Literal["unit", "integration", "e2e", "performance", "accessibility"]
    result: Literal["passed", "failed", "skipped"]
    tests_passed: int = Field(..., ge=0)
    tests_failed: int = Field(..., ge=0)
    tests_skipped: int = Field(default=0, ge=0)
    coverage: Optional[float] = Field(default=None, ge=0, le=100)
    duration_seconds: Optional[float] = Field(default=None, ge=0)
    error_log: Optional[str] = Field(default=None, max_length=5000)


class TestResultResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    component_id: str
    component_name: str
    test_type: Literal["unit", "integration", "e2e", "performance", "accessibility"]
    result: Literal["passed", "failed", "skipped"]
    tests_passed: int
    tests_failed: int
    tests_skipped: int
    coverage: Optional[float] = None
    duration_seconds: Optional[float] = None
    error_log: Optional[str] = None
    executed_at: datetime
    created_at: datetime
    updated_at: datetime


class TestResultListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TestResultResponse]
    total: int
    page: int
    page_size: int


# Defect Schemas
class DefectCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    component_id: str
    severity: Literal["critical", "high", "medium", "low"]
    steps_to_reproduce: Optional[str] = Field(default=None, max_length=2000)
    reported_by: Optional[str] = Field(default=None, max_length=100)


class DefectUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    severity: Optional[Literal["critical", "high", "medium", "low"]] = None
    status: Optional[Literal["open", "in_progress", "resolved", "closed"]] = None
    steps_to_reproduce: Optional[str] = Field(default=None, max_length=2000)
    resolution: Optional[str] = Field(default=None, max_length=2000)
    assigned_to: Optional[str] = Field(default=None, max_length=100)


class DefectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    defect_number: str
    title: str
    description: Optional[str] = None
    component_id: str
    component_name: str
    severity: Literal["critical", "high", "medium", "low"]
    status: Literal["open", "in_progress", "resolved", "closed"]
    steps_to_reproduce: Optional[str] = None
    resolution: Optional[str] = None
    reported_by: Optional[str] = None
    assigned_to: Optional[str] = None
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
    blocked: int = 0


class ComponentsByWave(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    alpha: int = 0
    beta: int = 0
    rc: int = 0
    ga: int = 0


class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_components: int
    components_by_status: ComponentsByStatus
    components_by_wave: ComponentsByWave
    total_defects: int
    open_defects: int
    critical_defects: int
    average_coverage: float
    recent_test_results: List[TestResultResponse]