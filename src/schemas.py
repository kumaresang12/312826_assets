from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal
from datetime import datetime, date


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None


# Wave Schemas
class WaveCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    module_name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    total_components: int = Field(..., ge=1)
    duration_weeks: int = Field(..., ge=1)
    risk_level: Literal["low", "medium", "high"]
    start_date: Optional[date] = None
    feature_flag_name: Optional[str] = Field(default=None, max_length=100)


class WaveUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    status: Optional[Literal["pending", "in_progress", "completed", "on_hold"]] = None
    progress_percent: Optional[int] = Field(default=None, ge=0, le=100)
    rollout_percent: Optional[int] = Field(default=None, ge=0, le=100)
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    feature_flag_name: Optional[str] = Field(default=None, max_length=100)


class WaveResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    module_name: str
    description: Optional[str] = None
    total_components: int
    migrated_components: int
    duration_weeks: int
    risk_level: Literal["low", "medium", "high"]
    status: Literal["pending", "in_progress", "completed", "on_hold"]
    progress_percent: int
    rollout_percent: int
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    feature_flag_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime


# Component Schemas
class ComponentCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=150)
    wave_id: str
    angular_path: str = Field(..., max_length=300)
    react_path: Optional[str] = Field(default=None, max_length=300)
    complexity: Optional[Literal["simple", "moderate", "complex"]] = "moderate"
    has_state_management: Optional[bool] = False
    notes: Optional[str] = Field(default=None, max_length=1000)


class ComponentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=150)
    react_path: Optional[str] = Field(default=None, max_length=300)
    status: Optional[Literal["not_started", "in_progress", "migrated", "testing", "verified"]] = None
    complexity: Optional[Literal["simple", "moderate", "complex"]] = None
    has_state_management: Optional[bool] = None
    unit_coverage: Optional[float] = Field(default=None, ge=0, le=100)
    integration_coverage: Optional[float] = Field(default=None, ge=0, le=100)
    e2e_coverage: Optional[float] = Field(default=None, ge=0, le=100)
    lighthouse_score: Optional[int] = Field(default=None, ge=0, le=100)
    notes: Optional[str] = Field(default=None, max_length=1000)


class ComponentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    wave_id: str
    wave_name: str
    angular_path: str
    react_path: Optional[str] = None
    status: Literal["not_started", "in_progress", "migrated", "testing", "verified"]
    complexity: Literal["simple", "moderate", "complex"]
    has_state_management: bool
    unit_coverage: Optional[float] = None
    integration_coverage: Optional[float] = None
    e2e_coverage: Optional[float] = None
    lighthouse_score: Optional[int] = None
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


# Defect Schemas
class DefectCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    component_id: str
    severity: Literal["p1", "p2", "p3", "p4"]
    reporter: Optional[str] = Field(default=None, max_length=100)


class DefectUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    severity: Optional[Literal["p1", "p2", "p3", "p4"]] = None
    status: Optional[Literal["open", "in_progress", "resolved", "closed"]] = None
    assignee: Optional[str] = Field(default=None, max_length=100)
    resolution_notes: Optional[str] = Field(default=None, max_length=2000)


class DefectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    defect_number: str
    title: str
    description: Optional[str] = None
    component_id: str
    component_name: str
    wave_id: str
    wave_name: str
    severity: Literal["p1", "p2", "p3", "p4"]
    status: Literal["open", "in_progress", "resolved", "closed"]
    reporter: Optional[str] = None
    assignee: Optional[str] = None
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


# Dashboard Schemas
class WaveSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    status: str
    progress_percent: int
    risk_level: str


class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_waves: int
    completed_waves: int
    total_components: int
    migrated_components: int
    overall_progress_percent: int
    avg_unit_coverage: float
    avg_integration_coverage: float
    avg_e2e_coverage: float
    avg_lighthouse_score: int
    open_defects_count: int
    p1_defects_count: int
    p2_defects_count: int
    waves_summary: List[WaveSummary]