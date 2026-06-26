from datetime import datetime, date
from typing import Optional, List, Any, Literal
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
    name: str = Field(max_length=100)
    description: str = Field(max_length=500)
    start_date: date
    target_end_date: date


class WaveCreate(WaveBase):
    status: Literal["planned", "in_progress", "completed", "blocked"] = "planned"


class WaveUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    start_date: Optional[date] = None
    target_end_date: Optional[date] = None
    status: Optional[Literal["planned", "in_progress", "completed", "blocked"]] = None
    progress: Optional[int] = Field(default=None, ge=0, le=100)


class WaveResponse(WaveBase):
    id: str
    status: Literal["planned", "in_progress", "completed", "blocked"]
    progress: int = Field(ge=0, le=100)
    component_count: int = Field(ge=0)
    created_at: datetime
    updated_at: datetime


class WaveListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[WaveResponse]
    total: int
    page: int
    page_size: int


# Component Schemas
class ComponentBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=150)
    angular_path: str = Field(max_length=300)
    component_type: Literal["presentational", "container", "service", "directive", "pipe"]


class ComponentCreate(ComponentBase):
    react_path: Optional[str] = Field(default=None, max_length=300)
    wave_id: str
    status: Literal["pending", "in_progress", "migrated", "verified"] = "pending"
    test_coverage: float = Field(default=0, ge=0, le=100)
    notes: Optional[str] = Field(default=None, max_length=1000)


class ComponentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=150)
    angular_path: Optional[str] = Field(default=None, max_length=300)
    react_path: Optional[str] = Field(default=None, max_length=300)
    component_type: Optional[Literal["presentational", "container", "service", "directive", "pipe"]] = None
    wave_id: Optional[str] = None
    status: Optional[Literal["pending", "in_progress", "migrated", "verified"]] = None
    test_coverage: Optional[float] = Field(default=None, ge=0, le=100)
    notes: Optional[str] = Field(default=None, max_length=1000)


class ComponentResponse(ComponentBase):
    id: str
    react_path: Optional[str] = None
    wave_id: str
    wave_name: str
    status: Literal["pending", "in_progress", "migrated", "verified"]
    test_coverage: float = Field(ge=0, le=100)
    notes: Optional[str] = None
    defect_count: int = Field(ge=0)
    created_at: datetime
    updated_at: datetime


class ComponentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ComponentResponse]
    total: int
    page: int
    page_size: int


# Defect Schemas
class DefectBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(max_length=200)
    description: str = Field(max_length=2000)
    severity: Literal["critical", "high", "medium", "low"]


class DefectCreate(DefectBase):
    component_id: str
    status: Literal["open", "in_progress", "resolved", "closed"] = "open"
    resolution_notes: Optional[str] = Field(default=None, max_length=1000)


class DefectUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    severity: Optional[Literal["critical", "high", "medium", "low"]] = None
    component_id: Optional[str] = None
    status: Optional[Literal["open", "in_progress", "resolved", "closed"]] = None
    resolution_notes: Optional[str] = Field(default=None, max_length=1000)


class DefectResponse(DefectBase):
    id: str
    defect_number: str
    component_id: str
    component_name: str
    status: Literal["open", "in_progress", "resolved", "closed"]
    resolution_notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class DefectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[DefectResponse]
    total: int
    page: int
    page_size: int


# Dashboard Schemas
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_waves: int = Field(ge=0)
    active_waves: int = Field(ge=0)
    total_components: int = Field(ge=0)
    migrated_components: int = Field(ge=0)
    verified_components: int = Field(ge=0)
    overall_progress: float = Field(ge=0, le=100)
    average_test_coverage: float = Field(ge=0, le=100)
    open_defects: int = Field(ge=0)
    critical_defects: int = Field(ge=0)