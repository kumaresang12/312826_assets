from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Wave schemas
class WaveBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    wave_number: int = Field(..., ge=1, le=10)
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(None, max_length=1000)
    start_date: date
    end_date: date
    target_traffic_percentage: int = Field(..., ge=0, le=100)


class WaveCreate(WaveBase):
    status: Optional[Literal['planned', 'in_progress', 'completed', 'blocked']] = 'planned'


class WaveUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(None, max_length=100)
    description: Optional[str] = Field(None, max_length=1000)
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    target_traffic_percentage: Optional[int] = Field(None, ge=0, le=100)
    status: Optional[Literal['planned', 'in_progress', 'completed', 'blocked']] = None
    progress_percentage: Optional[int] = Field(None, ge=0, le=100)


class WaveResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    wave_number: int
    name: str
    description: Optional[str] = None
    start_date: date
    end_date: date
    target_traffic_percentage: int
    status: Literal['planned', 'in_progress', 'completed', 'blocked']
    progress_percentage: int
    feature_count: int
    created_at: datetime
    updated_at: datetime


# Feature schemas
class FeatureBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(None, max_length=2000)
    wave_id: str
    priority: Literal['critical', 'high', 'medium', 'low']


class FeatureCreate(FeatureBase):
    angular_component: Optional[str] = Field(None, max_length=200)
    react_component: Optional[str] = Field(None, max_length=200)
    estimated_hours: Optional[int] = Field(None, ge=1)
    assigned_to: Optional[str] = Field(None, max_length=100)


class FeatureUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(None, max_length=200)
    description: Optional[str] = Field(None, max_length=2000)
    wave_id: Optional[str] = None
    priority: Optional[Literal['critical', 'high', 'medium', 'low']] = None
    status: Optional[Literal['pending', 'in_progress', 'testing', 'completed', 'blocked']] = None
    angular_component: Optional[str] = Field(None, max_length=200)
    react_component: Optional[str] = Field(None, max_length=200)
    estimated_hours: Optional[int] = Field(None, ge=1)
    actual_hours: Optional[int] = Field(None, ge=0)
    assigned_to: Optional[str] = Field(None, max_length=100)
    test_coverage: Optional[int] = Field(None, ge=0, le=100)


class FeatureResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    feature_code: str
    name: str
    description: Optional[str] = None
    wave_id: str
    wave_name: str
    priority: Literal['critical', 'high', 'medium', 'low']
    status: Literal['pending', 'in_progress', 'testing', 'completed', 'blocked']
    angular_component: Optional[str] = None
    react_component: Optional[str] = None
    estimated_hours: Optional[int] = None
    actual_hours: Optional[int] = None
    assigned_to: Optional[str] = None
    test_coverage: int
    defect_count: int
    created_at: datetime
    updated_at: datetime


class FeatureListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[FeatureResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Defect schemas
class DefectBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(None, max_length=4000)
    feature_id: str
    severity: Literal['critical', 'major', 'minor', 'trivial']


class DefectCreate(DefectBase):
    reported_by: Optional[str] = Field(None, max_length=100)
    assigned_to: Optional[str] = Field(None, max_length=100)


class DefectUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(None, max_length=200)
    description: Optional[str] = Field(None, max_length=4000)
    feature_id: Optional[str] = None
    severity: Optional[Literal['critical', 'major', 'minor', 'trivial']] = None
    status: Optional[Literal['open', 'in_progress', 'resolved', 'closed']] = None
    assigned_to: Optional[str] = Field(None, max_length=100)
    resolution_notes: Optional[str] = Field(None, max_length=2000)


class DefectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    defect_code: str
    title: str
    description: Optional[str] = None
    feature_id: str
    feature_name: str
    severity: Literal['critical', 'major', 'minor', 'trivial']
    status: Literal['open', 'in_progress', 'resolved', 'closed']
    reported_by: Optional[str] = None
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


# Dashboard schemas
class ActiveWave(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    progress_percentage: int


class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_waves: int
    active_wave: Optional[ActiveWave] = None
    total_features: int
    features_completed: int
    features_in_progress: int
    features_blocked: int
    total_defects: int
    open_defects: int
    critical_defects: int
    overall_progress_percentage: int
    current_traffic_percentage: int