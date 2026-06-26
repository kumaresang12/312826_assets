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
    component_type: Literal["smart", "presentational"]
    migration_status: Literal["pending", "in_progress", "completed", "testing"] = "pending"
    test_coverage: float = Field(default=0, ge=0, le=100)
    angular_path: str = Field(..., max_length=255)
    react_path: str = Field(..., max_length=255)
    description: Optional[str] = Field(default=None, max_length=500)
    complexity_score: Optional[int] = Field(default=None, ge=1, le=10)


class ComponentCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    component_type: Literal["smart", "presentational"]
    migration_status: Literal["pending", "in_progress", "completed", "testing"] = "pending"
    test_coverage: float = Field(default=0, ge=0, le=100)
    angular_path: str = Field(..., max_length=255)
    react_path: str = Field(..., max_length=255)
    description: Optional[str] = Field(default=None, max_length=500)
    complexity_score: Optional[int] = Field(default=None, ge=1, le=10)


class ComponentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    component_type: Optional[Literal["smart", "presentational"]] = None
    migration_status: Optional[Literal["pending", "in_progress", "completed", "testing"]] = None
    test_coverage: Optional[float] = Field(default=None, ge=0, le=100)
    angular_path: Optional[str] = Field(default=None, max_length=255)
    react_path: Optional[str] = Field(default=None, max_length=255)
    description: Optional[str] = Field(default=None, max_length=500)
    complexity_score: Optional[int] = Field(default=None, ge=1, le=10)


class ComponentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    component_type: Literal["smart", "presentational"]
    migration_status: Literal["pending", "in_progress", "completed", "testing"]
    test_coverage: float
    angular_path: str
    react_path: str
    description: Optional[str] = None
    complexity_score: Optional[int] = None
    created_at: datetime
    updated_at: datetime


class ComponentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ComponentResponse]
    total: int
    page: int
    page_size: int


# Defect Schemas
class DefectBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    severity: Literal["critical", "high", "medium", "low"]
    status: Literal["open", "in_progress", "resolved", "closed"] = "open"
    component_id: str
    resolution_notes: Optional[str] = Field(default=None, max_length=1000)


class DefectCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    severity: Literal["critical", "high", "medium", "low"]
    status: Literal["open", "in_progress", "resolved", "closed"] = "open"
    component_id: str
    resolution_notes: Optional[str] = Field(default=None, max_length=1000)


class DefectUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    severity: Optional[Literal["critical", "high", "medium", "low"]] = None
    status: Optional[Literal["open", "in_progress", "resolved", "closed"]] = None
    resolution_notes: Optional[str] = Field(default=None, max_length=1000)


class DefectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    defect_number: str
    title: str
    description: Optional[str] = None
    severity: Literal["critical", "high", "medium", "low"]
    status: Literal["open", "in_progress", "resolved", "closed"]
    component_id: str
    component_name: Optional[str] = None
    resolution_notes: Optional[str] = None
    resolved_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class DefectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[DefectResponse]
    total: int
    page: int
    page_size: int


# TestRun Schemas
class TestRunBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    component_id: str
    test_type: Literal["unit", "integration", "e2e"]
    result: Literal["passed", "failed", "running"]
    tests_total: int = Field(..., ge=0)
    tests_passed: int = Field(..., ge=0)
    tests_failed: int = Field(..., ge=0)
    coverage_percentage: float = Field(..., ge=0, le=100)
    duration_seconds: Optional[int] = Field(default=None, ge=0)
    executed_at: datetime
    notes: Optional[str] = Field(default=None, max_length=500)


class TestRunCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    component_id: str
    test_type: Literal["unit", "integration", "e2e"]
    result: Literal["passed", "failed", "running"]
    tests_total: int = Field(..., ge=0)
    tests_passed: int = Field(..., ge=0)
    tests_failed: int = Field(..., ge=0)
    coverage_percentage: float = Field(..., ge=0, le=100)
    duration_seconds: Optional[int] = Field(default=None, ge=0)
    executed_at: datetime
    notes: Optional[str] = Field(default=None, max_length=500)


class TestRunUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    test_type: Optional[Literal["unit", "integration", "e2e"]] = None
    result: Optional[Literal["passed", "failed", "running"]] = None
    tests_total: Optional[int] = Field(default=None, ge=0)
    tests_passed: Optional[int] = Field(default=None, ge=0)
    tests_failed: Optional[int] = Field(default=None, ge=0)
    coverage_percentage: Optional[float] = Field(default=None, ge=0, le=100)
    duration_seconds: Optional[int] = Field(default=None, ge=0)
    executed_at: Optional[datetime] = None
    notes: Optional[str] = Field(default=None, max_length=500)


class TestRunResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    component_id: str
    component_name: Optional[str] = None
    test_type: Literal["unit", "integration", "e2e"]
    result: Literal["passed", "failed", "running"]
    tests_total: int
    tests_passed: int
    tests_failed: int
    coverage_percentage: float
    duration_seconds: Optional[int] = None
    executed_at: datetime
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class TestRunListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TestRunResponse]
    total: int
    page: int
    page_size: int


# Dashboard Schemas
class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_components: int
    components_completed: int
    components_in_progress: int
    components_pending: int
    average_coverage: float
    total_defects: int
    open_defects: int
    resolved_defects: int
    critical_defects: int