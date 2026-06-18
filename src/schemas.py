from datetime import date, datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Wave Schemas
class WaveBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    start_date: date
    end_date: date
    target_test_coverage: float = Field(..., ge=0, le=100)
    status: Literal["planned", "in_progress", "completed", "blocked"] = "planned"


class WaveCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    start_date: date
    end_date: date
    target_test_coverage: float = Field(..., ge=0, le=100)
    status: Literal["planned", "in_progress", "completed", "blocked"] = "planned"


class WaveUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    target_test_coverage: Optional[float] = Field(default=None, ge=0, le=100)
    status: Optional[Literal["planned", "in_progress", "completed", "blocked"]] = None


class WaveResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    start_date: date
    end_date: date
    target_test_coverage: float
    status: Literal["planned", "in_progress", "completed", "blocked"]
    component_count: int = 0
    created_at: datetime
    updated_at: datetime


# Component Schemas
class ComponentBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=150)
    description: Optional[str] = Field(default=None, max_length=1000)
    tier: Literal["tier_1", "tier_2", "tier_3"]
    wave_id: str
    priority: int = Field(default=5, ge=1, le=10)
    status: Literal["pending", "in_progress", "testing", "completed", "blocked"] = "pending"
    angular_path: Optional[str] = Field(default=None, max_length=300)
    react_path: Optional[str] = Field(default=None, max_length=300)
    estimated_hours: Optional[int] = Field(default=None, ge=0)
    assignee: Optional[str] = Field(default=None, max_length=100)


class ComponentCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=150)
    description: Optional[str] = Field(default=None, max_length=1000)
    tier: Literal["tier_1", "tier_2", "tier_3"]
    wave_id: str
    priority: int = Field(default=5, ge=1, le=10)
    status: Literal["pending", "in_progress", "testing", "completed", "blocked"] = "pending"
    angular_path: Optional[str] = Field(default=None, max_length=300)
    react_path: Optional[str] = Field(default=None, max_length=300)
    estimated_hours: Optional[int] = Field(default=None, ge=0)
    assignee: Optional[str] = Field(default=None, max_length=100)


class ComponentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=150)
    description: Optional[str] = Field(default=None, max_length=1000)
    tier: Optional[Literal["tier_1", "tier_2", "tier_3"]] = None
    wave_id: Optional[str] = None
    priority: Optional[int] = Field(default=None, ge=1, le=10)
    status: Optional[Literal["pending", "in_progress", "testing", "completed", "blocked"]] = None
    angular_path: Optional[str] = Field(default=None, max_length=300)
    react_path: Optional[str] = Field(default=None, max_length=300)
    estimated_hours: Optional[int] = Field(default=None, ge=0)
    actual_hours: Optional[int] = Field(default=None, ge=0)
    assignee: Optional[str] = Field(default=None, max_length=100)


class ComponentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    tier: Literal["tier_1", "tier_2", "tier_3"]
    wave_id: str
    wave_name: Optional[str] = None
    priority: int
    status: Literal["pending", "in_progress", "testing", "completed", "blocked"]
    angular_path: Optional[str] = None
    react_path: Optional[str] = None
    estimated_hours: Optional[int] = None
    actual_hours: Optional[int] = None
    assignee: Optional[str] = None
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
    test_coverage: float = Field(..., ge=0, le=100)
    lcp_ms: int = Field(..., ge=0)
    fid_ms: int = Field(..., ge=0)
    cls_score: float = Field(..., ge=0)
    bundle_size_kb: int = Field(..., ge=0)
    accessibility_score: int = Field(..., ge=0, le=100)
    notes: Optional[str] = Field(default=None, max_length=500)


class QualityMetricResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    component_id: str
    component_name: Optional[str] = None
    test_coverage: float
    lcp_ms: int
    fid_ms: int
    cls_score: float
    bundle_size_kb: int
    accessibility_score: int
    passed_gate: bool
    notes: Optional[str] = None
    recorded_at: datetime


class QualityMetricListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[QualityMetricResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_waves: int = 0
    waves_in_progress: int = 0
    waves_completed: int = 0
    total_components: int = 0
    components_completed: int = 0
    components_in_progress: int = 0
    components_blocked: int = 0
    average_test_coverage: Optional[float] = None
    average_lcp_ms: Optional[int] = None
    quality_gates_passed: int = 0
    quality_gates_failed: int = 0