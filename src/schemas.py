"""Pydantic schemas for request/response validation."""
from datetime import date, datetime
from typing import Optional, List, Any
from pydantic import BaseModel, Field, ConfigDict
from typing import Literal


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Migration Wave Schemas
class MigrationWaveBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    start_date: date
    target_end_date: date
    status: Literal["planned", "in_progress", "completed", "on_hold"] = "planned"
    risk_level: Literal["low", "medium", "high", "critical"] = "medium"


class MigrationWaveCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    start_date: date
    target_end_date: date
    status: Literal["planned", "in_progress", "completed", "on_hold"] = "planned"
    risk_level: Literal["low", "medium", "high", "critical"] = "medium"


class MigrationWaveUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    start_date: Optional[date] = None
    target_end_date: Optional[date] = None
    actual_end_date: Optional[date] = None
    status: Optional[Literal["planned", "in_progress", "completed", "on_hold"]] = None
    risk_level: Optional[Literal["low", "medium", "high", "critical"]] = None


class MigrationWaveResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    start_date: date
    target_end_date: date
    actual_end_date: Optional[date] = None
    status: Literal["planned", "in_progress", "completed", "on_hold"]
    risk_level: Literal["low", "medium", "high", "critical"]
    component_count: int = 0
    created_at: datetime
    updated_at: datetime


class MigrationWaveListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MigrationWaveResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Component Schemas
class ComponentBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    component_type: Literal["page", "widget", "form", "table", "modal", "navigation"]
    legacy_path: Optional[str] = Field(default=None, max_length=500)
    wave_id: str
    status: Literal["pending", "in_progress", "testing", "completed", "blocked"] = "pending"
    priority: int = Field(default=3, ge=1, le=5)
    analytics_integrated: bool = False


class ComponentCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    component_type: Literal["page", "widget", "form", "table", "modal", "navigation"]
    legacy_path: Optional[str] = Field(default=None, max_length=500)
    wave_id: str
    status: Literal["pending", "in_progress", "testing", "completed", "blocked"] = "pending"
    priority: int = Field(default=3, ge=1, le=5)
    analytics_integrated: bool = False


class ComponentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    component_type: Optional[Literal["page", "widget", "form", "table", "modal", "navigation"]] = None
    legacy_path: Optional[str] = Field(default=None, max_length=500)
    wave_id: Optional[str] = None
    status: Optional[Literal["pending", "in_progress", "testing", "completed", "blocked"]] = None
    priority: Optional[int] = Field(default=None, ge=1, le=5)
    analytics_integrated: Optional[bool] = None
    notes: Optional[str] = Field(default=None, max_length=2000)


class ComponentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    component_type: Literal["page", "widget", "form", "table", "modal", "navigation"]
    legacy_path: Optional[str] = None
    wave_id: str
    wave_name: str
    status: Literal["pending", "in_progress", "testing", "completed", "blocked"]
    priority: int
    analytics_integrated: bool
    notes: Optional[str] = None
    defect_count: int = 0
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
class DefectBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(..., max_length=300)
    description: Optional[str] = Field(default=None, max_length=5000)
    component_id: str
    severity: Literal["low", "medium", "high", "critical"]
    status: Literal["open", "in_progress", "resolved", "closed", "wont_fix"] = "open"
    reported_by: Optional[str] = Field(default=None, max_length=200)


class DefectCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(..., max_length=300)
    description: Optional[str] = Field(default=None, max_length=5000)
    component_id: str
    severity: Literal["low", "medium", "high", "critical"]
    status: Literal["open", "in_progress", "resolved", "closed", "wont_fix"] = "open"
    reported_by: Optional[str] = Field(default=None, max_length=200)


class DefectUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, max_length=300)
    description: Optional[str] = Field(default=None, max_length=5000)
    component_id: Optional[str] = None
    severity: Optional[Literal["low", "medium", "high", "critical"]] = None
    status: Optional[Literal["open", "in_progress", "resolved", "closed", "wont_fix"]] = None
    reported_by: Optional[str] = Field(default=None, max_length=200)
    resolution_notes: Optional[str] = Field(default=None, max_length=2000)


class DefectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    defect_number: str
    title: str
    description: Optional[str] = None
    component_id: str
    component_name: str
    severity: Literal["low", "medium", "high", "critical"]
    status: Literal["open", "in_progress", "resolved", "closed", "wont_fix"]
    reported_by: Optional[str] = None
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


# Dashboard Summary Schema
class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_waves: int = 0
    waves_in_progress: int = 0
    waves_completed: int = 0
    total_components: int = 0
    components_completed: int = 0
    components_blocked: int = 0
    analytics_integrated_count: int = 0
    total_defects: int = 0
    open_defects: int = 0
    critical_defects: int = 0
    high_risk_waves: int = 0