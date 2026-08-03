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
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    wave: Literal["wave_1", "wave_2", "wave_3", "wave_4"]
    status: Literal["pending", "in_progress", "completed", "blocked"] = "pending"
    story_points: int = Field(..., ge=1, le=100)
    priority: Literal["low", "medium", "high", "critical"] = "medium"
    assignee: Optional[str] = Field(default=None, max_length=100)
    angular_path: Optional[str] = Field(default=None, max_length=500)
    react_path: Optional[str] = Field(default=None, max_length=500)
    rollout_percentage: int = Field(default=0, ge=0, le=100)


class ComponentCreate(BaseModel):
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    wave: Literal["wave_1", "wave_2", "wave_3", "wave_4"]
    status: Optional[Literal["pending", "in_progress", "completed", "blocked"]] = "pending"
    story_points: int = Field(..., ge=1, le=100)
    priority: Optional[Literal["low", "medium", "high", "critical"]] = "medium"
    assignee: Optional[str] = Field(default=None, max_length=100)
    angular_path: Optional[str] = Field(default=None, max_length=500)
    react_path: Optional[str] = Field(default=None, max_length=500)
    rollout_percentage: Optional[int] = Field(default=0, ge=0, le=100)


class ComponentUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    wave: Optional[Literal["wave_1", "wave_2", "wave_3", "wave_4"]] = None
    status: Optional[Literal["pending", "in_progress", "completed", "blocked"]] = None
    story_points: Optional[int] = Field(default=None, ge=1, le=100)
    priority: Optional[Literal["low", "medium", "high", "critical"]] = None
    assignee: Optional[str] = Field(default=None, max_length=100)
    angular_path: Optional[str] = Field(default=None, max_length=500)
    react_path: Optional[str] = Field(default=None, max_length=500)
    rollout_percentage: Optional[int] = Field(default=None, ge=0, le=100)


class ComponentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    wave: Literal["wave_1", "wave_2", "wave_3", "wave_4"]
    status: Literal["pending", "in_progress", "completed", "blocked"]
    story_points: int
    priority: Literal["low", "medium", "high", "critical"]
    assignee: Optional[str] = None
    angular_path: Optional[str] = None
    react_path: Optional[str] = None
    rollout_percentage: int
    created_at: datetime
    updated_at: datetime


class ComponentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ComponentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# TestRun Schemas
class TestRunCreate(BaseModel):
    component_id: str
    test_type: Literal["unit", "integration", "e2e", "visual", "accessibility"]
    total_tests: int = Field(..., ge=0)
    passed_tests: int = Field(..., ge=0)
    failed_tests: int = Field(..., ge=0)
    skipped_tests: int = Field(default=0, ge=0)
    coverage_percentage: Optional[float] = Field(default=None, ge=0, le=100)
    duration_seconds: Optional[int] = Field(default=None, ge=0)
    error_log: Optional[str] = Field(default=None, max_length=5000)


class TestRunResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    component_id: str
    component_name: Optional[str] = None
    test_type: Literal["unit", "integration", "e2e", "visual", "accessibility"]
    result: Literal["passed", "failed", "skipped"]
    total_tests: int
    passed_tests: int
    failed_tests: int
    skipped_tests: int
    coverage_percentage: Optional[float] = None
    duration_seconds: Optional[int] = None
    error_log: Optional[str] = None
    executed_at: datetime
    created_at: datetime
    updated_at: datetime


class TestRunListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TestRunResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# QualityMetric Schemas
class QualityMetricCreate(BaseModel):
    component_id: str
    metric_type: Literal["lighthouse", "bundle_size", "coverage", "accessibility"]
    score: float = Field(..., ge=0, le=100)
    target_score: Optional[float] = Field(default=None, ge=0, le=100)
    bundle_size_kb: Optional[int] = Field(default=None, ge=0)
    time_to_interactive_ms: Optional[int] = Field(default=None, ge=0)
    accessibility_violations: Optional[int] = Field(default=None, ge=0)
    notes: Optional[str] = Field(default=None, max_length=1000)


class QualityMetricResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    component_id: str
    component_name: Optional[str] = None
    metric_type: Literal["lighthouse", "bundle_size", "coverage", "accessibility"]
    score: float
    target_score: Optional[float] = None
    meets_target: Optional[bool] = None
    bundle_size_kb: Optional[int] = None
    time_to_interactive_ms: Optional[int] = None
    accessibility_violations: Optional[int] = None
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
    total_pages: int


# Dashboard Schema
class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_components: int
    components_completed: int
    components_in_progress: int
    components_blocked: int
    total_story_points: int
    completed_story_points: int
    average_test_coverage: Optional[float] = None
    average_lighthouse_score: Optional[float] = None
    rollout_progress: Optional[float] = None