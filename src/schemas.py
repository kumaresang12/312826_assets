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


# Module Schemas
class ModuleBase(BaseModel):
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    wave: int = Field(..., ge=1, le=4)
    priority: int = Field(..., ge=1, le=10)
    estimated_hours: Optional[int] = Field(default=None, ge=1)
    assigned_engineer: Optional[str] = Field(default=None, max_length=100)
    angular_components_count: Optional[int] = Field(default=0, ge=0)
    notes: Optional[str] = Field(default=None, max_length=2000)


class ModuleCreate(ModuleBase):
    pass


class ModuleUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    wave: Optional[int] = Field(default=None, ge=1, le=4)
    priority: Optional[int] = Field(default=None, ge=1, le=10)
    status: Optional[Literal['pending', 'in_progress', 'testing', 'completed', 'blocked']] = None
    estimated_hours: Optional[int] = Field(default=None, ge=1)
    actual_hours: Optional[int] = Field(default=None, ge=0)
    assigned_engineer: Optional[str] = Field(default=None, max_length=100)
    angular_components_count: Optional[int] = Field(default=None, ge=0)
    react_components_count: Optional[int] = Field(default=None, ge=0)
    rollout_percentage: Optional[int] = Field(default=None, ge=0, le=100)
    notes: Optional[str] = Field(default=None, max_length=2000)


class ModuleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    wave: int
    priority: int
    status: Literal['pending', 'in_progress', 'testing', 'completed', 'blocked']
    estimated_hours: Optional[int] = None
    actual_hours: Optional[int] = None
    assigned_engineer: Optional[str] = None
    angular_components_count: Optional[int] = None
    react_components_count: Optional[int] = None
    rollout_percentage: Optional[int] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ModuleListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[ModuleResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Quality Metric Schemas
class QualityMetricBase(BaseModel):
    module_id: str
    metric_type: Literal['test_coverage', 'performance', 'accessibility', 'bundle_size']
    value: float = Field(..., ge=0)
    target_value: Optional[float] = Field(default=None, ge=0)
    notes: Optional[str] = Field(default=None, max_length=500)


class QualityMetricCreate(QualityMetricBase):
    pass


class QualityMetricUpdate(BaseModel):
    value: Optional[float] = Field(default=None, ge=0)
    target_value: Optional[float] = Field(default=None, ge=0)
    notes: Optional[str] = Field(default=None, max_length=500)


class QualityMetricResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    module_id: str
    module_name: Optional[str] = None
    metric_type: Literal['test_coverage', 'performance', 'accessibility', 'bundle_size']
    value: float
    target_value: Optional[float] = None
    meets_target: Optional[bool] = None
    notes: Optional[str] = None
    recorded_at: datetime
    created_at: datetime
    updated_at: datetime


class QualityMetricListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[QualityMetricResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Incident Schemas
class IncidentBase(BaseModel):
    title: str = Field(..., max_length=300)
    description: Optional[str] = Field(default=None, max_length=3000)
    module_id: Optional[str] = None
    priority: Literal['P0', 'P1', 'P2', 'P3']
    reported_by: Optional[str] = Field(default=None, max_length=100)
    assigned_to: Optional[str] = Field(default=None, max_length=100)


class IncidentCreate(IncidentBase):
    pass


class IncidentUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=300)
    description: Optional[str] = Field(default=None, max_length=3000)
    module_id: Optional[str] = None
    priority: Optional[Literal['P0', 'P1', 'P2', 'P3']] = None
    status: Optional[Literal['open', 'investigating', 'resolved', 'closed']] = None
    assigned_to: Optional[str] = Field(default=None, max_length=100)
    resolution_notes: Optional[str] = Field(default=None, max_length=2000)


class IncidentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    incident_number: str
    title: str
    description: Optional[str] = None
    module_id: Optional[str] = None
    module_name: Optional[str] = None
    priority: Literal['P0', 'P1', 'P2', 'P3']
    status: Literal['open', 'investigating', 'resolved', 'closed']
    reported_by: Optional[str] = None
    assigned_to: Optional[str] = None
    resolution_notes: Optional[str] = None
    resolved_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class IncidentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[IncidentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class ModulesByStatus(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    pending: int = 0
    in_progress: int = 0
    testing: int = 0
    completed: int = 0
    blocked: int = 0


class ModulesByWave(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    wave_1: int = 0
    wave_2: int = 0
    wave_3: int = 0
    wave_4: int = 0


class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_modules: int
    modules_by_status: ModulesByStatus
    modules_by_wave: ModulesByWave
    overall_progress_percent: float
    avg_test_coverage: Optional[float] = None
    avg_performance_score: Optional[float] = None
    open_incidents_count: int
    p0_incidents_count: int