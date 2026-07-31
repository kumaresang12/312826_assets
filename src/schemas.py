from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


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
    wave_number: int = Field(..., ge=1, le=10)
    description: Optional[str] = Field(default=None, max_length=500)
    target_component_count: int = Field(..., ge=1)
    estimated_hours_min: int = Field(..., ge=1)
    estimated_hours_max: int = Field(..., ge=1)
    start_date: Optional[date] = None
    target_end_date: Optional[date] = None


class WaveCreate(WaveBase):
    pass


class WaveUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    status: Optional[Literal['not_started', 'in_progress', 'completed', 'blocked']] = None
    target_component_count: Optional[int] = Field(default=None, ge=1)
    estimated_hours_min: Optional[int] = Field(default=None, ge=1)
    estimated_hours_max: Optional[int] = Field(default=None, ge=1)
    start_date: Optional[date] = None
    target_end_date: Optional[date] = None
    actual_end_date: Optional[date] = None


class WaveResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    wave_number: int
    description: Optional[str] = None
    status: Literal['not_started', 'in_progress', 'completed', 'blocked']
    target_component_count: int
    migrated_component_count: int
    progress_percent: float
    estimated_hours_min: int
    estimated_hours_max: int
    start_date: Optional[date] = None
    target_end_date: Optional[date] = None
    actual_end_date: Optional[date] = None
    created_at: datetime
    updated_at: datetime


# Component Schemas
class ComponentBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=150)
    wave_id: str
    description: Optional[str] = Field(default=None, max_length=500)
    angular_path: str = Field(..., max_length=300)
    react_path: Optional[str] = Field(default=None, max_length=300)
    complexity: Literal['low', 'medium', 'high']
    assignee: Optional[str] = Field(default=None, max_length=100)


class ComponentCreate(ComponentBase):
    pass


class ComponentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=150)
    wave_id: Optional[str] = None
    description: Optional[str] = Field(default=None, max_length=500)
    angular_path: Optional[str] = Field(default=None, max_length=300)
    react_path: Optional[str] = Field(default=None, max_length=300)
    complexity: Optional[Literal['low', 'medium', 'high']] = None
    status: Optional[Literal['pending', 'in_progress', 'migrated', 'testing', 'verified']] = None
    assignee: Optional[str] = Field(default=None, max_length=100)
    notes: Optional[str] = Field(default=None, max_length=1000)


class ComponentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    wave_id: str
    wave_name: str
    description: Optional[str] = None
    angular_path: str
    react_path: Optional[str] = None
    complexity: Literal['low', 'medium', 'high']
    status: Literal['pending', 'in_progress', 'migrated', 'testing', 'verified']
    assignee: Optional[str] = None
    notes: Optional[str] = None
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
class QualityMetricBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    wave_id: str
    metric_type: Literal['unit_coverage', 'integration_coverage', 'e2e_coverage', 'performance', 'accessibility']
    value: float = Field(..., ge=0, le=100)
    target_value: float = Field(..., ge=0, le=100)
    notes: Optional[str] = Field(default=None, max_length=500)


class QualityMetricCreate(QualityMetricBase):
    pass


class QualityMetricResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    wave_id: str
    wave_name: str
    metric_type: Literal['unit_coverage', 'integration_coverage', 'e2e_coverage', 'performance', 'accessibility']
    value: float
    target_value: float
    meets_target: bool
    notes: Optional[str] = None
    recorded_at: datetime
    created_at: datetime


class QualityMetricListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[QualityMetricResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class WaveSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    wave_id: str
    wave_name: str
    wave_number: int
    status: str
    progress_percent: float
    component_count: int


class ComponentsByStatus(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    pending: int = 0
    in_progress: int = 0
    migrated: int = 0
    testing: int = 0
    verified: int = 0


class LatestMetrics(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    unit_coverage: Optional[float] = None
    integration_coverage: Optional[float] = None
    e2e_coverage: Optional[float] = None
    performance: Optional[float] = None
    accessibility: Optional[float] = None


class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_components: int
    migrated_components: int
    overall_progress_percent: float
    waves_summary: List[WaveSummary]
    components_by_status: ComponentsByStatus
    latest_metrics: LatestMetrics