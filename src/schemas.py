from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Module schemas
class ModuleBase(BaseModel):
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    component_count: int = Field(..., ge=1, le=500)
    phase: Literal["foundation", "module_migration", "feature_completion", "optimization", "stabilization"]
    priority: int = Field(..., ge=1, le=5)
    target_completion_date: Optional[date] = None
    owner: Optional[str] = Field(default=None, max_length=100)


class ModuleCreate(ModuleBase):
    pass


class ModuleUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    component_count: Optional[int] = Field(default=None, ge=1, le=500)
    status: Optional[Literal["pending", "in_progress", "testing", "completed", "blocked"]] = None
    phase: Optional[Literal["foundation", "module_migration", "feature_completion", "optimization", "stabilization"]] = None
    priority: Optional[int] = Field(default=None, ge=1, le=5)
    progress_percent: Optional[int] = Field(default=None, ge=0, le=100)
    target_completion_date: Optional[date] = None
    owner: Optional[str] = Field(default=None, max_length=100)


class ModuleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    component_count: int
    status: Literal["pending", "in_progress", "testing", "completed", "blocked"]
    phase: Literal["foundation", "module_migration", "feature_completion", "optimization", "stabilization"]
    priority: int
    progress_percent: int
    target_completion_date: Optional[date] = None
    owner: Optional[str] = None
    created_at: datetime
    updated_at: datetime


# TestResult schemas
class TestResultCreate(BaseModel):
    module_id: str
    test_type: Literal["unit", "integration", "e2e", "visual", "performance", "accessibility", "security"]
    total_tests: int = Field(..., ge=0)
    passed_tests: int = Field(..., ge=0)
    failed_tests: int = Field(..., ge=0)
    coverage_percent: Optional[float] = Field(default=None, ge=0, le=100)
    lighthouse_score: Optional[int] = Field(default=None, ge=0, le=100)
    bundle_size_kb: Optional[int] = Field(default=None, ge=0)
    notes: Optional[str] = Field(default=None, max_length=1000)


class TestResultResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    module_id: str
    module_name: str
    test_type: Literal["unit", "integration", "e2e", "visual", "performance", "accessibility", "security"]
    total_tests: int
    passed_tests: int
    failed_tests: int
    coverage_percent: Optional[float] = None
    lighthouse_score: Optional[int] = None
    bundle_size_kb: Optional[int] = None
    passed: bool
    notes: Optional[str] = None
    run_date: datetime
    created_at: datetime


# Incident schemas
class IncidentCreate(BaseModel):
    module_id: Optional[str] = None
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    severity: Literal["p0", "p1", "p2", "p3"]
    reported_by: Optional[str] = Field(default=None, max_length=100)


class IncidentUpdate(BaseModel):
    module_id: Optional[str] = None
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    severity: Optional[Literal["p0", "p1", "p2", "p3"]] = None
    status: Optional[Literal["open", "investigating", "resolved", "closed"]] = None
    resolution_notes: Optional[str] = Field(default=None, max_length=2000)
    assigned_to: Optional[str] = Field(default=None, max_length=100)


class IncidentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    incident_number: str
    module_id: Optional[str] = None
    module_name: Optional[str] = None
    title: str
    description: Optional[str] = None
    severity: Literal["p0", "p1", "p2", "p3"]
    status: Literal["open", "investigating", "resolved", "closed"]
    reported_by: Optional[str] = None
    assigned_to: Optional[str] = None
    resolution_notes: Optional[str] = None
    reported_at: datetime
    resolved_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


# Dashboard schemas
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_modules: int
    completed_modules: int
    in_progress_modules: int
    blocked_modules: int
    overall_progress_percent: float
    total_components: int
    migrated_components: int
    average_coverage_percent: float
    open_incidents: int
    p0_incidents: int
    p1_incidents: int
    latest_lighthouse_score: Optional[int] = None


# Pagination response schemas
class PaginatedModuleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ModuleResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedTestResultResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TestResultResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedIncidentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[IncidentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int