"""Pydantic schemas for request/response validation."""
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
    description: Optional[str] = Field(default=None, max_length=500)
    angular_path: str = Field(..., max_length=255)
    react_path: Optional[str] = Field(default=None, max_length=255)
    wave: int = Field(..., ge=1, le=4)
    complexity: Literal["low", "medium", "high"]
    dependencies: List[str] = Field(default_factory=list)
    notes: Optional[str] = Field(default=None, max_length=1000)


class ComponentCreate(ComponentBase):
    pass


class ComponentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    react_path: Optional[str] = Field(default=None, max_length=255)
    wave: Optional[int] = Field(default=None, ge=1, le=4)
    complexity: Optional[Literal["low", "medium", "high"]] = None
    status: Optional[Literal["pending", "in_progress", "migrated", "verified", "rolled_back"]] = None
    dependencies: Optional[List[str]] = None
    notes: Optional[str] = Field(default=None, max_length=1000)
    test_coverage: Optional[float] = Field(default=None, ge=0, le=100)


class ComponentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    angular_path: str
    react_path: Optional[str] = None
    wave: int
    complexity: Literal["low", "medium", "high"]
    status: Literal["pending", "in_progress", "migrated", "verified", "rolled_back"]
    dependencies: List[str] = Field(default_factory=list)
    notes: Optional[str] = None
    test_coverage: Optional[float] = None
    created_at: datetime
    updated_at: datetime


class ComponentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ComponentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Quality Metric Schemas
class QualityMetricCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    component_id: str
    metric_type: Literal["error_rate", "response_time", "test_coverage", "lighthouse_score", "bundle_size"]
    value: float
    target_value: Optional[float] = None
    unit: Optional[str] = Field(default=None, max_length=20)
    notes: Optional[str] = Field(default=None, max_length=500)


class QualityMetricResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    component_id: str
    component_name: Optional[str] = None
    metric_type: Literal["error_rate", "response_time", "test_coverage", "lighthouse_score", "bundle_size"]
    value: float
    target_value: Optional[float] = None
    unit: Optional[str] = None
    is_passing: bool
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


# Feature Flag Schemas
class FeatureFlagCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    component_id: str
    is_enabled: bool = False
    rollout_percentage: int = Field(default=0, ge=0, le=100)
    targeting_rules: Optional[str] = Field(default=None, max_length=1000)


class FeatureFlagUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    is_enabled: Optional[bool] = None
    rollout_percentage: Optional[int] = Field(default=None, ge=0, le=100)
    targeting_rules: Optional[str] = Field(default=None, max_length=1000)


class FeatureFlagResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    component_id: str
    component_name: Optional[str] = None
    is_enabled: bool
    rollout_percentage: int
    targeting_rules: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class FeatureFlagListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[FeatureFlagResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Summary Schemas
class ComponentsByStatus(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    pending: int = 0
    in_progress: int = 0
    migrated: int = 0
    verified: int = 0
    rolled_back: int = 0


class ComponentsByWave(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    wave_1: int = 0
    wave_2: int = 0
    wave_3: int = 0
    wave_4: int = 0


class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_components: int
    components_by_status: ComponentsByStatus
    components_by_wave: ComponentsByWave
    active_feature_flags: int
    average_test_coverage: float
    quality_gate_pass_rate: float