from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Bundle Schemas
class BundleBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    priority: int = Field(..., ge=1, le=10)
    status: Literal["planned", "active", "completed"] = "planned"
    target_completion_date: Optional[date] = None


class BundleCreate(BundleBase):
    pass


class BundleUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    priority: Optional[int] = Field(default=None, ge=1, le=10)
    status: Optional[Literal["planned", "active", "completed"]] = None
    target_completion_date: Optional[date] = None


class BundleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    priority: int
    status: Literal["planned", "active", "completed"]
    target_completion_date: Optional[date] = None
    component_count: int = 0
    migrated_count: int = 0
    created_at: datetime
    updated_at: datetime


# Component Schemas
class ComponentBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    original_path: str = Field(..., max_length=255)
    target_path: Optional[str] = Field(default=None, max_length=255)
    complexity: Literal["low", "medium", "high"]
    status: Literal["pending", "in_progress", "migrated", "verified"] = "pending"
    bundle_id: Optional[str] = None
    has_memory_leak: bool = False
    orphaned_listeners: int = Field(default=0, ge=0)
    notes: Optional[str] = Field(default=None, max_length=1000)


class ComponentCreate(ComponentBase):
    pass


class ComponentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    target_path: Optional[str] = Field(default=None, max_length=255)
    complexity: Optional[Literal["low", "medium", "high"]] = None
    status: Optional[Literal["pending", "in_progress", "migrated", "verified"]] = None
    bundle_id: Optional[str] = None
    has_memory_leak: Optional[bool] = None
    orphaned_listeners: Optional[int] = Field(default=None, ge=0)
    notes: Optional[str] = Field(default=None, max_length=1000)


class ComponentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    original_path: str
    target_path: Optional[str] = None
    complexity: Literal["low", "medium", "high"]
    status: Literal["pending", "in_progress", "migrated", "verified"]
    bundle_id: Optional[str] = None
    bundle_name: Optional[str] = None
    has_memory_leak: bool
    orphaned_listeners: int
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


# Metric Schemas
class MetricBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    component_id: str
    metric_type: Literal["render_count", "state_latency", "memory_usage", "bundle_size", "load_time"]
    value: float
    unit: Optional[str] = Field(default=None, max_length=20)
    recorded_at: Optional[datetime] = None


class MetricCreate(MetricBase):
    pass


class MetricResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    component_id: str
    component_name: Optional[str] = None
    metric_type: Literal["render_count", "state_latency", "memory_usage", "bundle_size", "load_time"]
    value: float
    unit: Optional[str] = None
    recorded_at: datetime
    created_at: datetime


# Dashboard Summary
class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_components: int
    pending_count: int
    in_progress_count: int
    migrated_count: int
    verified_count: int
    total_bundles: int
    active_bundles: int
    completed_bundles: int
    components_with_memory_leaks: int
    total_orphaned_listeners: int
    migration_progress_percent: float


# Paginated Response Schemas
class PaginatedBundleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[BundleResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedComponentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ComponentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedMetricResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MetricResponse]
    total: int
    page: int
    page_size: int
    total_pages: int