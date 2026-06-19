"""Pydantic schemas for request/response validation."""
from datetime import datetime, date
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


# Module Schemas
class ModuleBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=200)
    description: str = Field(..., max_length=2000)
    priority: Literal["low", "medium", "high", "critical"]


class ModuleCreate(ModuleBase):
    wave_id: Optional[str] = None
    estimated_hours: Optional[int] = Field(default=None, ge=1)
    dependencies: Optional[str] = Field(default=None, max_length=1000)


class ModuleUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    status: Optional[Literal["pending", "in_progress", "migrated", "failed"]] = None
    priority: Optional[Literal["low", "medium", "high", "critical"]] = None
    wave_id: Optional[str] = None
    estimated_hours: Optional[int] = Field(default=None, ge=1)
    actual_hours: Optional[int] = Field(default=None, ge=0)
    dependencies: Optional[str] = Field(default=None, max_length=1000)
    notes: Optional[str] = Field(default=None, max_length=2000)


class ModuleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: str
    status: Literal["pending", "in_progress", "migrated", "failed"]
    priority: Literal["low", "medium", "high", "critical"]
    wave_id: Optional[str] = None
    wave_name: Optional[str] = None
    estimated_hours: Optional[int] = None
    actual_hours: Optional[int] = None
    dependencies: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


# Wave Schemas
class WaveBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=150)
    start_date: date
    end_date: date


class WaveCreate(WaveBase):
    description: Optional[str] = Field(default=None, max_length=1000)


class WaveUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=150)
    description: Optional[str] = Field(default=None, max_length=1000)
    status: Optional[Literal["planned", "active", "completed", "on_hold"]] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None


class WaveResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    status: Literal["planned", "active", "completed", "on_hold"]
    start_date: date
    end_date: date
    module_count: int = 0
    created_at: datetime
    updated_at: datetime


# Defect Schemas
class DefectBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(..., max_length=300)
    description: str = Field(..., max_length=3000)
    severity: Literal["low", "medium", "high", "critical"]
    module_id: str


class DefectCreate(DefectBase):
    steps_to_reproduce: Optional[str] = Field(default=None, max_length=2000)
    assignee: Optional[str] = Field(default=None, max_length=100)


class DefectUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, max_length=300)
    description: Optional[str] = Field(default=None, max_length=3000)
    status: Optional[Literal["open", "in_progress", "resolved", "closed"]] = None
    severity: Optional[Literal["low", "medium", "high", "critical"]] = None
    module_id: Optional[str] = None
    steps_to_reproduce: Optional[str] = Field(default=None, max_length=2000)
    assignee: Optional[str] = Field(default=None, max_length=100)
    resolution_notes: Optional[str] = Field(default=None, max_length=2000)


class DefectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    defect_number: str
    title: str
    description: str
    status: Literal["open", "in_progress", "resolved", "closed"]
    severity: Literal["low", "medium", "high", "critical"]
    module_id: str
    module_name: str
    steps_to_reproduce: Optional[str] = None
    assignee: Optional[str] = None
    resolution_notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


# Dashboard Stats
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_modules: int
    modules_pending: int
    modules_in_progress: int
    modules_migrated: int
    modules_failed: int
    total_waves: int
    active_waves: int
    open_defects: int
    critical_defects: int


# Paginated Response Schemas
class ModuleListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ModuleResponse]
    total: int
    page: int
    page_size: int


class WaveListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[WaveResponse]
    total: int
    page: int
    page_size: int


class DefectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[DefectResponse]
    total: int
    page: int
    page_size: int