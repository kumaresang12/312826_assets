from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal
from datetime import datetime, date


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None


# Phase Schemas
class PhaseBase(BaseModel):
    phase_number: int = Field(..., ge=0, le=10)
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=1000)
    duration_weeks: int = Field(..., ge=1, le=52)
    traffic_percent: int = Field(..., ge=0, le=100)
    target_test_coverage: Optional[int] = Field(default=None, ge=0, le=100)
    target_lighthouse_score: Optional[int] = Field(default=None, ge=0, le=100)
    target_accessibility_percent: Optional[int] = Field(default=None, ge=0, le=100)
    start_date: Optional[date] = None
    status: Literal['not_started', 'in_progress', 'completed', 'blocked'] = 'not_started'


class PhaseCreate(PhaseBase):
    pass


class PhaseUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=1000)
    duration_weeks: Optional[int] = Field(default=None, ge=1, le=52)
    traffic_percent: Optional[int] = Field(default=None, ge=0, le=100)
    target_test_coverage: Optional[int] = Field(default=None, ge=0, le=100)
    target_lighthouse_score: Optional[int] = Field(default=None, ge=0, le=100)
    target_accessibility_percent: Optional[int] = Field(default=None, ge=0, le=100)
    start_date: Optional[date] = None
    status: Optional[Literal['not_started', 'in_progress', 'completed', 'blocked']] = None
    progress_percent: Optional[int] = Field(default=None, ge=0, le=100)


class PhaseResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    phase_number: int
    name: str
    description: Optional[str] = None
    duration_weeks: int
    traffic_percent: int
    target_test_coverage: Optional[int] = None
    target_lighthouse_score: Optional[int] = None
    target_accessibility_percent: Optional[int] = None
    start_date: Optional[date] = None
    status: Literal['not_started', 'in_progress', 'completed', 'blocked']
    progress_percent: int
    feature_count: int
    created_at: datetime
    updated_at: datetime


# Feature Schemas
class FeatureBase(BaseModel):
    name: str = Field(..., max_length=150)
    description: Optional[str] = Field(default=None, max_length=2000)
    phase_id: str
    complexity: Literal['low', 'medium', 'high']
    angular_components_count: Optional[int] = Field(default=None, ge=0)
    estimated_hours: Optional[int] = Field(default=None, ge=1)
    assigned_developer: Optional[str] = Field(default=None, max_length=100)
    status: Literal['pending', 'in_progress', 'testing', 'completed', 'rolled_back'] = 'pending'


class FeatureCreate(FeatureBase):
    pass


class FeatureUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=150)
    description: Optional[str] = Field(default=None, max_length=2000)
    phase_id: Optional[str] = None
    complexity: Optional[Literal['low', 'medium', 'high']] = None
    angular_components_count: Optional[int] = Field(default=None, ge=0)
    estimated_hours: Optional[int] = Field(default=None, ge=1)
    actual_hours: Optional[int] = Field(default=None, ge=0)
    assigned_developer: Optional[str] = Field(default=None, max_length=100)
    status: Optional[Literal['pending', 'in_progress', 'testing', 'completed', 'rolled_back']] = None
    test_coverage: Optional[int] = Field(default=None, ge=0, le=100)
    rollout_percent: Optional[int] = Field(default=None, ge=0, le=100)
    notes: Optional[str] = Field(default=None, max_length=2000)


class FeatureResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    name: str
    description: Optional[str] = None
    phase_id: str
    phase_name: str
    complexity: Literal['low', 'medium', 'high']
    angular_components_count: Optional[int] = None
    estimated_hours: Optional[int] = None
    actual_hours: Optional[int] = None
    assigned_developer: Optional[str] = None
    status: Literal['pending', 'in_progress', 'testing', 'completed', 'rolled_back']
    test_coverage: int
    rollout_percent: int
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class FeatureListResponse(BaseModel):
    items: List[FeatureResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Quality Metric Schemas
class QualityMetricBase(BaseModel):
    phase_id: str
    recorded_date: date
    test_coverage: Optional[int] = Field(default=None, ge=0, le=100)
    lighthouse_score: Optional[int] = Field(default=None, ge=0, le=100)
    accessibility_score: Optional[int] = Field(default=None, ge=0, le=100)
    lcp_seconds: Optional[float] = Field(default=None, ge=0)
    bundle_size_kb: Optional[int] = Field(default=None, ge=0)
    build_time_seconds: Optional[int] = Field(default=None, ge=0)
    critical_bugs: Optional[int] = Field(default=None, ge=0)
    notes: Optional[str] = Field(default=None, max_length=1000)


class QualityMetricCreate(QualityMetricBase):
    pass


class QualityMetricUpdate(BaseModel):
    recorded_date: Optional[date] = None
    test_coverage: Optional[int] = Field(default=None, ge=0, le=100)
    lighthouse_score: Optional[int] = Field(default=None, ge=0, le=100)
    accessibility_score: Optional[int] = Field(default=None, ge=0, le=100)
    lcp_seconds: Optional[float] = Field(default=None, ge=0)
    bundle_size_kb: Optional[int] = Field(default=None, ge=0)
    build_time_seconds: Optional[int] = Field(default=None, ge=0)
    critical_bugs: Optional[int] = Field(default=None, ge=0)
    notes: Optional[str] = Field(default=None, max_length=1000)


class QualityMetricResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    phase_id: str
    phase_name: str
    recorded_date: date
    test_coverage: Optional[int] = None
    lighthouse_score: Optional[int] = None
    accessibility_score: Optional[int] = None
    lcp_seconds: Optional[float] = None
    bundle_size_kb: Optional[int] = None
    build_time_seconds: Optional[int] = None
    critical_bugs: Optional[int] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class QualityMetricListResponse(BaseModel):
    items: List[QualityMetricResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Summary
class DashboardSummary(BaseModel):
    total_phases: int
    completed_phases: int
    current_phase: Optional[str] = None
    total_features: int
    features_completed: int
    features_in_progress: int
    features_pending: int
    overall_progress_percent: int
    current_test_coverage: Optional[int] = None
    current_lighthouse_score: Optional[int] = None
    current_accessibility_score: Optional[int] = None