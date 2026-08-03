from datetime import datetime, date
from typing import Optional, List, Any
from pydantic import BaseModel, Field, ConfigDict
from typing import Literal


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Module Schemas
class ModuleBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    wave: Literal["pilot", "2a", "2b", "2c", "final"]
    component_count: int = Field(ge=1, le=100)
    target_date: Optional[date] = None
    assigned_engineer: Optional[str] = Field(default=None, max_length=100)


class ModuleCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    wave: Literal["pilot", "2a", "2b", "2c", "final"]
    component_count: int = Field(ge=1, le=100)
    target_date: Optional[date] = None
    assigned_engineer: Optional[str] = Field(default=None, max_length=100)


class ModuleUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    wave: Optional[Literal["pilot", "2a", "2b", "2c", "final"]] = None
    status: Optional[Literal["not_started", "in_progress", "testing", "deployed", "completed"]] = None
    progress_percent: Optional[int] = Field(default=None, ge=0, le=100)
    component_count: Optional[int] = Field(default=None, ge=1, le=100)
    target_date: Optional[date] = None
    assigned_engineer: Optional[str] = Field(default=None, max_length=100)


class ModuleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    wave: Literal["pilot", "2a", "2b", "2c", "final"]
    status: Literal["not_started", "in_progress", "testing", "deployed", "completed"]
    progress_percent: int
    component_count: int
    target_date: Optional[date] = None
    assigned_engineer: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ModuleListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ModuleResponse]
    total: int
    page: int
    page_size: int


# Quality Metric Schemas
class QualityMetricCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    module_id: str
    lighthouse_score: int = Field(ge=0, le=100)
    test_coverage: float = Field(ge=0, le=100)
    bundle_size_kb: int = Field(ge=0)
    tti_ms: int = Field(ge=0)
    accessibility_violations: int = Field(default=0, ge=0)
    security_vulnerabilities: int = Field(default=0, ge=0)
    notes: Optional[str] = Field(default=None, max_length=500)


class QualityMetricResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    module_id: str
    module_name: Optional[str] = None
    lighthouse_score: int
    test_coverage: float
    bundle_size_kb: int
    tti_ms: int
    accessibility_violations: int
    security_vulnerabilities: int
    passes_quality_gate: bool
    notes: Optional[str] = None
    recorded_at: datetime
    created_at: datetime
    updated_at: datetime


class QualityMetricListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[QualityMetricResponse]
    total: int
    page: int
    page_size: int


# Issue Schemas
class IssueCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    module_id: Optional[str] = None
    priority: Literal["p0", "p1", "p2", "p3"]
    assigned_to: Optional[str] = Field(default=None, max_length=100)


class IssueUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    module_id: Optional[str] = None
    priority: Optional[Literal["p0", "p1", "p2", "p3"]] = None
    status: Optional[Literal["open", "in_progress", "resolved", "closed"]] = None
    assigned_to: Optional[str] = Field(default=None, max_length=100)
    resolution_notes: Optional[str] = Field(default=None, max_length=1000)


class IssueResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    issue_number: str
    title: str
    description: Optional[str] = None
    module_id: Optional[str] = None
    module_name: Optional[str] = None
    priority: Literal["p0", "p1", "p2", "p3"]
    status: Literal["open", "in_progress", "resolved", "closed"]
    assigned_to: Optional[str] = None
    resolution_notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class IssueListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[IssueResponse]
    total: int
    page: int
    page_size: int


# Dashboard Summary
class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_modules: int
    completed_modules: int
    in_progress_modules: int
    overall_progress_percent: int
    total_components: int
    open_issues: int
    p0_issues: int
    avg_lighthouse_score: Optional[float] = None
    avg_test_coverage: Optional[float] = None
    modules_passing_quality_gate: int