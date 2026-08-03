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
    description: str = Field(..., max_length=1000)
    start_date: date
    end_date: date
    target_coverage: float = Field(default=80.0, ge=0, le=100)


class WaveCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    wave_number: int = Field(..., ge=1, le=10)
    description: str = Field(..., max_length=1000)
    start_date: date
    end_date: date
    target_coverage: float = Field(default=80.0, ge=0, le=100)


class WaveUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=1000)
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    status: Optional[Literal['planned', 'in_progress', 'completed', 'blocked']] = None
    progress_percentage: Optional[float] = Field(default=None, ge=0, le=100)
    target_coverage: Optional[float] = Field(default=None, ge=0, le=100)


class WaveResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    wave_number: int
    description: str
    start_date: date
    end_date: date
    status: Literal['planned', 'in_progress', 'completed', 'blocked']
    progress_percentage: float
    target_coverage: float
    defect_count: int
    created_at: datetime
    updated_at: datetime


# Defect Schemas
class DefectBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    severity: Literal['P0', 'P1', 'P2', 'P3']
    wave_id: str
    affected_component: Optional[str] = Field(default=None, max_length=100)
    assigned_to: Optional[str] = Field(default=None, max_length=100)


class DefectCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    severity: Literal['P0', 'P1', 'P2', 'P3']
    wave_id: str
    affected_component: Optional[str] = Field(default=None, max_length=100)
    assigned_to: Optional[str] = Field(default=None, max_length=100)


class DefectUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    severity: Optional[Literal['P0', 'P1', 'P2', 'P3']] = None
    status: Optional[Literal['open', 'in_progress', 'resolved', 'closed']] = None
    affected_component: Optional[str] = Field(default=None, max_length=100)
    assigned_to: Optional[str] = Field(default=None, max_length=100)
    resolution_notes: Optional[str] = Field(default=None, max_length=2000)


class DefectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    defect_number: str
    title: str
    description: Optional[str] = None
    severity: Literal['P0', 'P1', 'P2', 'P3']
    status: Literal['open', 'in_progress', 'resolved', 'closed']
    wave_id: str
    wave_name: str
    affected_component: Optional[str] = None
    assigned_to: Optional[str] = None
    resolution_notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class DefectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[DefectResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Metric Schemas
class MetricCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    metric_type: Literal['unit_coverage', 'e2e_coverage', 'lighthouse_score', 'bundle_size', 'load_time']
    value: float
    wave_id: str
    notes: Optional[str] = Field(default=None, max_length=500)


class MetricResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    metric_type: Literal['unit_coverage', 'e2e_coverage', 'lighthouse_score', 'bundle_size', 'load_time']
    value: float
    wave_id: str
    wave_name: str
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


# Dashboard Schemas
class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_waves: int
    completed_waves: int
    in_progress_waves: int
    total_defects: int
    open_defects: int
    p0_defects: int
    p1_defects: int
    current_unit_coverage: float
    current_e2e_coverage: float
    current_lighthouse_score: float
    overall_progress: float