"""Pydantic schemas for request/response validation."""
from datetime import datetime
from typing import Optional, Literal, Any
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
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    angular_path: str = Field(..., max_length=255)
    react_path: Optional[str] = Field(default=None, max_length=255)
    wave: Literal["foundation", "core_migration", "feature_parity", "optimization", "launch_prep"]
    status: Literal["pending", "in_progress", "migrated", "tested", "deployed"] = "pending"
    complexity: Optional[Literal["low", "medium", "high"]] = None
    assignee: Optional[str] = Field(default=None, max_length=100)
    notes: Optional[str] = Field(default=None, max_length=1000)


class ComponentCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    angular_path: str = Field(..., max_length=255)
    react_path: Optional[str] = Field(default=None, max_length=255)
    wave: Literal["foundation", "core_migration", "feature_parity", "optimization", "launch_prep"]
    status: Literal["pending", "in_progress", "migrated", "tested", "deployed"] = "pending"
    complexity: Optional[Literal["low", "medium", "high"]] = None
    assignee: Optional[str] = Field(default=None, max_length=100)
    notes: Optional[str] = Field(default=None, max_length=1000)


class ComponentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    angular_path: Optional[str] = Field(default=None, max_length=255)
    react_path: Optional[str] = Field(default=None, max_length=255)
    wave: Optional[Literal["foundation", "core_migration", "feature_parity", "optimization", "launch_prep"]] = None
    status: Optional[Literal["pending", "in_progress", "migrated", "tested", "deployed"]] = None
    complexity: Optional[Literal["low", "medium", "high"]] = None
    assignee: Optional[str] = Field(default=None, max_length=100)
    notes: Optional[str] = Field(default=None, max_length=1000)


class ComponentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    angular_path: str
    react_path: Optional[str] = None
    wave: Literal["foundation", "core_migration", "feature_parity", "optimization", "launch_prep"]
    status: Literal["pending", "in_progress", "migrated", "tested", "deployed"]
    complexity: Optional[Literal["low", "medium", "high"]] = None
    assignee: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ComponentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[ComponentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# TestResult Schemas
class TestResultCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    component_id: str
    test_type: Literal["unit", "integration", "e2e", "visual", "accessibility"]
    tests_total: int = Field(..., ge=0)
    tests_passed: int = Field(..., ge=0)
    coverage: Optional[float] = Field(default=None, ge=0, le=100)
    run_at: Optional[datetime] = None
    notes: Optional[str] = Field(default=None, max_length=1000)


class TestResultResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    component_id: str
    component_name: str
    test_type: Literal["unit", "integration", "e2e", "visual", "accessibility"]
    tests_total: int
    tests_passed: int
    tests_failed: int
    coverage: Optional[float] = None
    passed: bool
    run_at: datetime
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class TestResultListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[TestResultResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Defect Schemas
class DefectCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    component_id: Optional[str] = None
    severity: Literal["critical", "major", "minor", "trivial"]
    status: Literal["open", "in_progress", "resolved", "closed"] = "open"
    assignee: Optional[str] = Field(default=None, max_length=100)
    steps_to_reproduce: Optional[str] = Field(default=None, max_length=2000)
    expected_behavior: Optional[str] = Field(default=None, max_length=1000)
    actual_behavior: Optional[str] = Field(default=None, max_length=1000)


class DefectUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    component_id: Optional[str] = None
    severity: Optional[Literal["critical", "major", "minor", "trivial"]] = None
    status: Optional[Literal["open", "in_progress", "resolved", "closed"]] = None
    assignee: Optional[str] = Field(default=None, max_length=100)
    steps_to_reproduce: Optional[str] = Field(default=None, max_length=2000)
    expected_behavior: Optional[str] = Field(default=None, max_length=1000)
    actual_behavior: Optional[str] = Field(default=None, max_length=1000)
    resolution: Optional[str] = Field(default=None, max_length=2000)


class DefectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    defect_number: str
    title: str
    description: Optional[str] = None
    component_id: Optional[str] = None
    component_name: Optional[str] = None
    severity: Literal["critical", "major", "minor", "trivial"]
    status: Literal["open", "in_progress", "resolved", "closed"]
    assignee: Optional[str] = None
    steps_to_reproduce: Optional[str] = None
    expected_behavior: Optional[str] = None
    actual_behavior: Optional[str] = None
    resolution: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class DefectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[DefectResponse]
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
    foundation: int = 0
    core_migration: int = 0
    feature_parity: int = 0
    optimization: int = 0
    launch_prep: int = 0


class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_components: int
    components_by_status: ComponentsByStatus
    components_by_wave: ComponentsByWave
    total_defects: int
    open_defects: int
    critical_defects: int
    average_unit_coverage: Optional[float] = None
    average_integration_coverage: Optional[float] = None
    migration_progress_percent: float