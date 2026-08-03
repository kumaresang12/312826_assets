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
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    angular_path: Optional[str] = Field(default=None, max_length=500)
    react_path: Optional[str] = Field(default=None, max_length=500)
    phase: Literal["foundation", "pilot", "parallel_runtime", "cutover"]
    priority: int = Field(..., ge=1, le=5)
    estimated_hours: Optional[int] = Field(default=None, ge=0)
    assigned_developer: Optional[str] = Field(default=None, max_length=100)


class ComponentCreate(ComponentBase):
    pass


class ComponentUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    angular_path: Optional[str] = Field(default=None, max_length=500)
    react_path: Optional[str] = Field(default=None, max_length=500)
    phase: Optional[Literal["foundation", "pilot", "parallel_runtime", "cutover"]] = None
    status: Optional[Literal["pending", "in_progress", "testing", "completed", "rolled_back"]] = None
    priority: Optional[int] = Field(default=None, ge=1, le=5)
    estimated_hours: Optional[int] = Field(default=None, ge=0)
    actual_hours: Optional[int] = Field(default=None, ge=0)
    assigned_developer: Optional[str] = Field(default=None, max_length=100)
    rollout_percentage: Optional[int] = Field(default=None, ge=0, le=100)


class ComponentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    angular_path: Optional[str] = None
    react_path: Optional[str] = None
    phase: Literal["foundation", "pilot", "parallel_runtime", "cutover"]
    status: Literal["pending", "in_progress", "testing", "completed", "rolled_back"]
    priority: int
    estimated_hours: Optional[int] = None
    actual_hours: Optional[int] = None
    assigned_developer: Optional[str] = None
    rollout_percentage: int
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
    component_id: str
    test_type: Literal["unit", "integration", "e2e", "visual", "accessibility"]
    total_tests: int = Field(..., ge=0)
    passed_tests: int = Field(..., ge=0)
    failed_tests: int = Field(..., ge=0)
    skipped_tests: Optional[int] = Field(default=0, ge=0)
    coverage_percent: Optional[float] = Field(default=None, ge=0, le=100)
    duration_seconds: Optional[int] = Field(default=None, ge=0)
    notes: Optional[str] = Field(default=None, max_length=2000)


class TestResultResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    component_id: str
    component_name: str
    test_type: Literal["unit", "integration", "e2e", "visual", "accessibility"]
    total_tests: int
    passed_tests: int
    failed_tests: int
    skipped_tests: int
    coverage_percent: Optional[float] = None
    duration_seconds: Optional[int] = None
    passed: bool
    notes: Optional[str] = None
    run_date: datetime
    created_at: datetime


class TestResultListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TestResultResponse]
    total: int
    page: int
    page_size: int


# Incident Schemas
class IncidentCreate(BaseModel):
    title: str = Field(..., max_length=300)
    description: Optional[str] = Field(default=None, max_length=5000)
    component_id: Optional[str] = None
    severity: Literal["P0", "P1", "P2", "P3"]
    reported_by: Optional[str] = Field(default=None, max_length=100)


class IncidentUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=300)
    description: Optional[str] = Field(default=None, max_length=5000)
    component_id: Optional[str] = None
    severity: Optional[Literal["P0", "P1", "P2", "P3"]] = None
    status: Optional[Literal["open", "investigating", "resolved", "closed"]] = None
    resolution_notes: Optional[str] = Field(default=None, max_length=5000)
    assigned_to: Optional[str] = Field(default=None, max_length=100)


class IncidentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    incident_number: str
    title: str
    description: Optional[str] = None
    component_id: Optional[str] = None
    component_name: Optional[str] = None
    severity: Literal["P0", "P1", "P2", "P3"]
    status: Literal["open", "investigating", "resolved", "closed"]
    reported_by: Optional[str] = None
    assigned_to: Optional[str] = None
    resolution_notes: Optional[str] = None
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


# Dashboard Stats Schema
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_components: int
    components_completed: int
    components_in_progress: int
    components_pending: int
    overall_progress_percent: float
    avg_coverage_percent: float
    open_incidents: int
    p0_incidents: int
    total_test_runs: int
    recent_test_pass_rate: float