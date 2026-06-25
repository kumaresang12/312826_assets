"""Pydantic schemas for request/response validation."""
from datetime import datetime
from typing import Optional, List, Any, Literal
from pydantic import BaseModel, ConfigDict, Field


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
    name: str = Field(max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    vue_path: str = Field(max_length=500)
    angularjs_path: Optional[str] = Field(default=None, max_length=500)
    component_type: Literal["vue_component", "vuex_store", "router", "service", "directive"]
    migration_wave: Literal["foundation", "core_services", "critical_features", "secondary_features", "optimization"]
    status: Literal["pending", "in_progress", "migrated", "validated"] = "pending"
    priority: int = Field(ge=1, le=5)
    estimated_hours: float = Field(ge=0)
    actual_hours: Optional[float] = Field(default=None, ge=0)
    notes: Optional[str] = Field(default=None, max_length=5000)


class ComponentCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    vue_path: str = Field(max_length=500)
    angularjs_path: Optional[str] = Field(default=None, max_length=500)
    component_type: Literal["vue_component", "vuex_store", "router", "service", "directive"]
    migration_wave: Literal["foundation", "core_services", "critical_features", "secondary_features", "optimization"]
    status: Literal["pending", "in_progress", "migrated", "validated"] = "pending"
    priority: int = Field(ge=1, le=5)
    estimated_hours: float = Field(ge=0)
    notes: Optional[str] = Field(default=None, max_length=5000)


class ComponentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    angularjs_path: Optional[str] = Field(default=None, max_length=500)
    component_type: Optional[Literal["vue_component", "vuex_store", "router", "service", "directive"]] = None
    migration_wave: Optional[Literal["foundation", "core_services", "critical_features", "secondary_features", "optimization"]] = None
    status: Optional[Literal["pending", "in_progress", "migrated", "validated"]] = None
    priority: Optional[int] = Field(default=None, ge=1, le=5)
    estimated_hours: Optional[float] = Field(default=None, ge=0)
    actual_hours: Optional[float] = Field(default=None, ge=0)
    notes: Optional[str] = Field(default=None, max_length=5000)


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
    total_pages: int


# TestResult Schemas
class TestResultBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    component_id: str
    test_type: Literal["unit", "integration", "e2e"]
    total_tests: int = Field(ge=0)
    passed_tests: int = Field(ge=0)
    failed_tests: int = Field(ge=0)
    coverage_percent: float = Field(ge=0, le=100)
    run_at: datetime
    execution_time_seconds: float = Field(ge=0)
    error_log: Optional[str] = Field(default=None, max_length=10000)


class TestResultCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    component_id: str
    test_type: Literal["unit", "integration", "e2e"]
    total_tests: int = Field(ge=0)
    passed_tests: int = Field(ge=0)
    failed_tests: int = Field(ge=0)
    coverage_percent: float = Field(ge=0, le=100)
    run_at: datetime
    execution_time_seconds: float = Field(ge=0)
    error_log: Optional[str] = Field(default=None, max_length=10000)


class TestResultResponse(TestResultBase):
    id: str
    component_name: Optional[str] = None
    passed: bool
    created_at: datetime
    updated_at: datetime


class TestResultListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TestResultResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Issue Schemas
class IssueBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    component_id: Optional[str] = None
    title: str = Field(max_length=300)
    description: str = Field(max_length=5000)
    severity: Literal["low", "medium", "high", "critical"]
    issue_status: Literal["open", "in_progress", "resolved", "wont_fix"] = "open"
    resolution_notes: Optional[str] = Field(default=None, max_length=5000)


class IssueCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    component_id: Optional[str] = None
    title: str = Field(max_length=300)
    description: str = Field(max_length=5000)
    severity: Literal["low", "medium", "high", "critical"]
    issue_status: Literal["open", "in_progress", "resolved", "wont_fix"] = "open"


class IssueUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    component_id: Optional[str] = None
    title: Optional[str] = Field(default=None, max_length=300)
    description: Optional[str] = Field(default=None, max_length=5000)
    severity: Optional[Literal["low", "medium", "high", "critical"]] = None
    issue_status: Optional[Literal["open", "in_progress", "resolved", "wont_fix"]] = None
    resolution_notes: Optional[str] = Field(default=None, max_length=5000)


class IssueResponse(IssueBase):
    id: str
    issue_number: str
    component_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class IssueListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[IssueResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Stats Schema
class ComponentsByStatus(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    pending: int = 0
    in_progress: int = 0
    migrated: int = 0
    validated: int = 0


class ComponentsByWave(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    foundation: int = 0
    core_services: int = 0
    critical_features: int = 0
    secondary_features: int = 0
    optimization: int = 0


class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_components: int
    components_by_status: ComponentsByStatus
    components_by_wave: ComponentsByWave
    average_coverage_percent: float
    total_issues: int
    open_issues: int
    critical_issues: int
    total_estimated_hours: float
    total_actual_hours: float