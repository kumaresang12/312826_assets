"""Pydantic schemas for request/response validation."""
from datetime import datetime
from typing import Optional, List, Any, Literal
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
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    module: Literal["feature", "shared", "core", "routing", "pipes"]
    status: Literal["pending", "in_progress", "migrated", "verified"] = "pending"
    wave: Literal[1, 2, 3]
    angular_path: str = Field(..., max_length=500)
    react_path: Optional[str] = Field(default=None, max_length=500)
    complexity: Literal["low", "medium", "high"]
    assignee: Optional[str] = Field(default=None, max_length=100)
    estimated_hours: Optional[float] = Field(default=None, ge=0)
    actual_hours: Optional[float] = Field(default=None, ge=0)
    notes: Optional[str] = Field(default=None, max_length=2000)


class ComponentCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    module: Literal["feature", "shared", "core", "routing", "pipes"]
    status: Optional[Literal["pending", "in_progress", "migrated", "verified"]] = "pending"
    wave: Literal[1, 2, 3]
    angular_path: str = Field(..., max_length=500)
    react_path: Optional[str] = Field(default=None, max_length=500)
    complexity: Literal["low", "medium", "high"]
    assignee: Optional[str] = Field(default=None, max_length=100)
    estimated_hours: Optional[float] = Field(default=None, ge=0)
    notes: Optional[str] = Field(default=None, max_length=2000)


class ComponentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    module: Optional[Literal["feature", "shared", "core", "routing", "pipes"]] = None
    status: Optional[Literal["pending", "in_progress", "migrated", "verified"]] = None
    wave: Optional[Literal[1, 2, 3]] = None
    angular_path: Optional[str] = Field(default=None, max_length=500)
    react_path: Optional[str] = Field(default=None, max_length=500)
    complexity: Optional[Literal["low", "medium", "high"]] = None
    assignee: Optional[str] = Field(default=None, max_length=100)
    estimated_hours: Optional[float] = Field(default=None, ge=0)
    actual_hours: Optional[float] = Field(default=None, ge=0)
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
    total_pages: int


# TestSuite Schemas
class TestSuiteBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    type: Literal["unit", "integration", "e2e"]
    status: Literal["pending", "passing", "failing", "skipped"] = "pending"
    component_id: Optional[str] = None
    test_count: int = Field(default=0, ge=0)
    passed_count: int = Field(default=0, ge=0)
    failed_count: int = Field(default=0, ge=0)
    coverage_percent: float = Field(default=0, ge=0, le=100)
    last_run_at: Optional[datetime] = None
    file_path: str = Field(..., max_length=500)


class TestSuiteCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    type: Literal["unit", "integration", "e2e"]
    status: Optional[Literal["pending", "passing", "failing", "skipped"]] = "pending"
    component_id: Optional[str] = None
    test_count: Optional[int] = Field(default=0, ge=0)
    passed_count: Optional[int] = Field(default=0, ge=0)
    failed_count: Optional[int] = Field(default=0, ge=0)
    coverage_percent: Optional[float] = Field(default=0, ge=0, le=100)
    file_path: str = Field(..., max_length=500)


class TestSuiteUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    type: Optional[Literal["unit", "integration", "e2e"]] = None
    status: Optional[Literal["pending", "passing", "failing", "skipped"]] = None
    component_id: Optional[str] = None
    test_count: Optional[int] = Field(default=None, ge=0)
    passed_count: Optional[int] = Field(default=None, ge=0)
    failed_count: Optional[int] = Field(default=None, ge=0)
    coverage_percent: Optional[float] = Field(default=None, ge=0, le=100)
    last_run_at: Optional[datetime] = None
    file_path: Optional[str] = Field(default=None, max_length=500)


class TestSuiteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    type: Literal["unit", "integration", "e2e"]
    status: Literal["pending", "passing", "failing", "skipped"]
    component_id: Optional[str] = None
    component_name: Optional[str] = None
    test_count: int
    passed_count: int
    failed_count: int
    coverage_percent: float
    last_run_at: Optional[datetime] = None
    file_path: str
    created_at: datetime
    updated_at: datetime


class TestSuiteListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TestSuiteResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Defect Schemas
class DefectBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(..., max_length=300)
    description: str = Field(..., max_length=5000)
    priority: Literal["p1", "p2", "p3", "p4"]
    status: Literal["open", "in_progress", "resolved", "closed"] = "open"
    component_id: Optional[str] = None
    reporter: str = Field(..., max_length=100)
    assignee: Optional[str] = Field(default=None, max_length=100)
    resolution: Optional[str] = Field(default=None, max_length=2000)
    resolved_at: Optional[datetime] = None


class DefectCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(..., max_length=300)
    description: str = Field(..., max_length=5000)
    priority: Literal["p1", "p2", "p3", "p4"]
    status: Optional[Literal["open", "in_progress", "resolved", "closed"]] = "open"
    component_id: Optional[str] = None
    reporter: str = Field(..., max_length=100)
    assignee: Optional[str] = Field(default=None, max_length=100)


class DefectUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, max_length=300)
    description: Optional[str] = Field(default=None, max_length=5000)
    priority: Optional[Literal["p1", "p2", "p3", "p4"]] = None
    status: Optional[Literal["open", "in_progress", "resolved", "closed"]] = None
    component_id: Optional[str] = None
    assignee: Optional[str] = Field(default=None, max_length=100)
    resolution: Optional[str] = Field(default=None, max_length=2000)


class DefectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    defect_number: str
    title: str
    description: str
    priority: Literal["p1", "p2", "p3", "p4"]
    status: Literal["open", "in_progress", "resolved", "closed"]
    component_id: Optional[str] = None
    component_name: Optional[str] = None
    reporter: str
    assignee: Optional[str] = None
    resolution: Optional[str] = None
    resolved_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class DefectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[DefectResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Stats Schemas
class ComponentsByStatus(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    pending: int = 0
    in_progress: int = 0
    migrated: int = 0
    verified: int = 0


class ComponentsByWave(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    wave_1: int = 0
    wave_2: int = 0
    wave_3: int = 0


class TestsByStatus(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    pending: int = 0
    passing: int = 0
    failing: int = 0
    skipped: int = 0


class DefectsByPriority(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    p1: int = 0
    p2: int = 0
    p3: int = 0
    p4: int = 0


class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_components: int
    components_by_status: ComponentsByStatus
    components_by_wave: ComponentsByWave
    migration_progress_percent: float
    total_test_suites: int
    average_coverage: float
    tests_by_status: TestsByStatus
    total_defects: int
    open_defects: int
    defects_by_priority: DefectsByPriority