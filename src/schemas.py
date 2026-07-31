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
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    angular_path: Optional[str] = Field(default=None, max_length=500)
    react_path: Optional[str] = Field(default=None, max_length=500)
    phase: Literal["foundation", "pilot", "core_features", "complex_features", "optimization"]
    status: Literal["not_started", "in_progress", "testing", "completed"] = "not_started"
    complexity: Optional[Literal["low", "medium", "high"]] = None
    assignee: Optional[str] = Field(default=None, max_length=100)
    estimated_hours: Optional[int] = Field(default=None, ge=0)
    actual_hours: Optional[int] = Field(default=None, ge=0)
    notes: Optional[str] = Field(default=None, max_length=2000)


class ComponentCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    angular_path: Optional[str] = Field(default=None, max_length=500)
    react_path: Optional[str] = Field(default=None, max_length=500)
    phase: Literal["foundation", "pilot", "core_features", "complex_features", "optimization"]
    status: Optional[Literal["not_started", "in_progress", "testing", "completed"]] = "not_started"
    complexity: Optional[Literal["low", "medium", "high"]] = None
    assignee: Optional[str] = Field(default=None, max_length=100)
    estimated_hours: Optional[int] = Field(default=None, ge=0)
    actual_hours: Optional[int] = Field(default=None, ge=0)
    notes: Optional[str] = Field(default=None, max_length=2000)


class ComponentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    angular_path: Optional[str] = Field(default=None, max_length=500)
    react_path: Optional[str] = Field(default=None, max_length=500)
    phase: Optional[Literal["foundation", "pilot", "core_features", "complex_features", "optimization"]] = None
    status: Optional[Literal["not_started", "in_progress", "testing", "completed"]] = None
    complexity: Optional[Literal["low", "medium", "high"]] = None
    assignee: Optional[str] = Field(default=None, max_length=100)
    estimated_hours: Optional[int] = Field(default=None, ge=0)
    actual_hours: Optional[int] = Field(default=None, ge=0)
    notes: Optional[str] = Field(default=None, max_length=2000)


class ComponentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    angular_path: Optional[str] = None
    react_path: Optional[str] = None
    phase: Literal["foundation", "pilot", "core_features", "complex_features", "optimization"]
    status: Literal["not_started", "in_progress", "testing", "completed"]
    complexity: Optional[Literal["low", "medium", "high"]] = None
    assignee: Optional[str] = None
    estimated_hours: Optional[int] = None
    actual_hours: Optional[int] = None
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


# Defect Schemas
class DefectCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(..., max_length=300)
    description: Optional[str] = Field(default=None, max_length=5000)
    priority: Literal["P0", "P1", "P2", "P3"]
    status: Optional[Literal["open", "in_progress", "resolved", "closed"]] = "open"
    component_id: Optional[str] = None
    assignee: Optional[str] = Field(default=None, max_length=100)
    steps_to_reproduce: Optional[str] = Field(default=None, max_length=3000)
    expected_behavior: Optional[str] = Field(default=None, max_length=1000)
    actual_behavior: Optional[str] = Field(default=None, max_length=1000)
    resolution_notes: Optional[str] = Field(default=None, max_length=2000)


class DefectUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, max_length=300)
    description: Optional[str] = Field(default=None, max_length=5000)
    priority: Optional[Literal["P0", "P1", "P2", "P3"]] = None
    status: Optional[Literal["open", "in_progress", "resolved", "closed"]] = None
    component_id: Optional[str] = None
    assignee: Optional[str] = Field(default=None, max_length=100)
    steps_to_reproduce: Optional[str] = Field(default=None, max_length=3000)
    expected_behavior: Optional[str] = Field(default=None, max_length=1000)
    actual_behavior: Optional[str] = Field(default=None, max_length=1000)
    resolution_notes: Optional[str] = Field(default=None, max_length=2000)


class DefectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    defect_number: str
    title: str
    description: Optional[str] = None
    priority: Literal["P0", "P1", "P2", "P3"]
    status: Literal["open", "in_progress", "resolved", "closed"]
    component_id: Optional[str] = None
    component_name: Optional[str] = None
    assignee: Optional[str] = None
    steps_to_reproduce: Optional[str] = None
    expected_behavior: Optional[str] = None
    actual_behavior: Optional[str] = None
    resolution_notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class DefectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[DefectResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Metric Schemas
class MetricCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    metric_type: Literal["test_coverage", "performance", "build_time", "error_rate"]
    value: float
    target_value: Optional[float] = None
    unit: Optional[str] = Field(default=None, max_length=50)
    notes: Optional[str] = Field(default=None, max_length=1000)


class MetricResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    metric_type: Literal["test_coverage", "performance", "build_time", "error_rate"]
    value: float
    target_value: Optional[float] = None
    unit: Optional[str] = None
    notes: Optional[str] = None
    recorded_at: datetime
    created_at: datetime


class MetricListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[MetricResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Summary
class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_components: int
    completed_components: int
    in_progress_components: int
    open_defects: int
    p0_p1_defects: int
    latest_test_coverage: Optional[float] = None
    latest_performance_score: Optional[float] = None
    migration_progress_percent: float