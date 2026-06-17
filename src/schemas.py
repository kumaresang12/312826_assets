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
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    react_path: str = Field(..., max_length=255)
    angular_path: Optional[str] = Field(default=None, max_length=255)
    priority: Literal["critical", "high", "medium", "low"]
    description: Optional[str] = Field(default=None, max_length=500)
    estimated_hours: Optional[float] = Field(default=None, ge=0)
    assigned_to: Optional[str] = Field(default=None, max_length=100)


class ComponentCreate(ComponentBase):
    status: Literal["pending", "in_progress", "migrated", "verified"] = "pending"


class ComponentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    react_path: Optional[str] = Field(default=None, max_length=255)
    angular_path: Optional[str] = Field(default=None, max_length=255)
    priority: Optional[Literal["critical", "high", "medium", "low"]] = None
    status: Optional[Literal["pending", "in_progress", "migrated", "verified"]] = None
    description: Optional[str] = Field(default=None, max_length=500)
    estimated_hours: Optional[float] = Field(default=None, ge=0)
    actual_hours: Optional[float] = Field(default=None, ge=0)
    assigned_to: Optional[str] = Field(default=None, max_length=100)


class ComponentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    react_path: str
    angular_path: Optional[str] = None
    priority: Literal["critical", "high", "medium", "low"]
    status: Literal["pending", "in_progress", "migrated", "verified"]
    description: Optional[str] = None
    estimated_hours: Optional[float] = None
    actual_hours: Optional[float] = None
    assigned_to: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ComponentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ComponentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Metric Schemas
class MetricBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    component_id: str
    metric_type: Literal["fcp", "lcp", "bundle_size", "a11y_score", "test_coverage"]
    value: float
    target_value: Optional[float] = None
    unit: Optional[str] = Field(default=None, max_length=20)
    notes: Optional[str] = Field(default=None, max_length=500)


class MetricCreate(MetricBase):
    pass


class MetricResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    component_id: str
    component_name: str
    metric_type: Literal["fcp", "lcp", "bundle_size", "a11y_score", "test_coverage"]
    value: float
    target_value: Optional[float] = None
    unit: Optional[str] = None
    meets_target: bool
    notes: Optional[str] = None
    recorded_at: datetime
    created_at: datetime


class MetricListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MetricResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Quality Gate Schemas
class QualityGateBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    component_id: str
    gate_type: Literal["performance", "accessibility", "test_coverage", "bundle_size"]
    passed: bool
    threshold: Optional[float] = None
    actual_value: Optional[float] = None
    failure_reason: Optional[str] = Field(default=None, max_length=500)
    checked_by: Optional[str] = Field(default=None, max_length=100)


class QualityGateCreate(QualityGateBase):
    pass


class QualityGateResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    component_id: str
    component_name: str
    gate_type: Literal["performance", "accessibility", "test_coverage", "bundle_size"]
    passed: bool
    threshold: Optional[float] = None
    actual_value: Optional[float] = None
    failure_reason: Optional[str] = None
    checked_by: Optional[str] = None
    checked_at: datetime
    created_at: datetime


class QualityGateListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[QualityGateResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Summary
class DashboardSummaryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_components: int
    pending_count: int
    in_progress_count: int
    migrated_count: int
    verified_count: int
    completion_percentage: float
    quality_gates_passed: int
    quality_gates_failed: int
    avg_fcp: Optional[float] = None
    avg_lcp: Optional[float] = None
    avg_bundle_size: Optional[float] = None
    avg_a11y_score: Optional[float] = None