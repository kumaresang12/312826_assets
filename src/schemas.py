"""Pydantic schemas for request/response validation."""
from datetime import datetime
from typing import Optional, Literal, Any
from pydantic import BaseModel, ConfigDict, Field


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Module Schemas
class ModuleBase(BaseModel):
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    phase: Literal["phase_0", "phase_1", "phase_2", "phase_3", "phase_4"]
    status: Literal["not_started", "in_progress", "testing", "deployed", "completed"] = "not_started"
    traffic_percentage: int = Field(default=0, ge=0, le=100)
    owner: Optional[str] = Field(default=None, max_length=100)
    target_week: Optional[int] = Field(default=None, ge=1, le=40)


class ModuleCreate(BaseModel):
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    phase: Literal["phase_0", "phase_1", "phase_2", "phase_3", "phase_4"]
    status: Literal["not_started", "in_progress", "testing", "deployed", "completed"] = "not_started"
    traffic_percentage: int = Field(default=0, ge=0, le=100)
    owner: Optional[str] = Field(default=None, max_length=100)
    target_week: Optional[int] = Field(default=None, ge=1, le=40)


class ModuleUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    phase: Optional[Literal["phase_0", "phase_1", "phase_2", "phase_3", "phase_4"]] = None
    status: Optional[Literal["not_started", "in_progress", "testing", "deployed", "completed"]] = None
    traffic_percentage: Optional[int] = Field(default=None, ge=0, le=100)
    owner: Optional[str] = Field(default=None, max_length=100)
    target_week: Optional[int] = Field(default=None, ge=1, le=40)


class ModuleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    phase: Literal["phase_0", "phase_1", "phase_2", "phase_3", "phase_4"]
    status: Literal["not_started", "in_progress", "testing", "deployed", "completed"]
    traffic_percentage: int
    owner: Optional[str] = None
    target_week: Optional[int] = None
    defect_count: int = 0
    created_at: datetime
    updated_at: datetime


class ModuleListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[ModuleResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Defect Schemas
class DefectCreate(BaseModel):
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    module_id: str
    priority: Literal["P0", "P1", "P2", "P3"]
    status: Literal["open", "in_progress", "resolved", "closed"] = "open"
    assignee: Optional[str] = Field(default=None, max_length=100)
    resolution_notes: Optional[str] = Field(default=None, max_length=1000)


class DefectUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    priority: Optional[Literal["P0", "P1", "P2", "P3"]] = None
    status: Optional[Literal["open", "in_progress", "resolved", "closed"]] = None
    assignee: Optional[str] = Field(default=None, max_length=100)
    resolution_notes: Optional[str] = Field(default=None, max_length=1000)


class DefectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    defect_number: str
    title: str
    description: Optional[str] = None
    module_id: str
    module_name: Optional[str] = None
    priority: Literal["P0", "P1", "P2", "P3"]
    status: Literal["open", "in_progress", "resolved", "closed"]
    assignee: Optional[str] = None
    resolution_notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class DefectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[DefectResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Quality Metric Schemas
class QualityMetricCreate(BaseModel):
    module_id: str
    metric_type: Literal["test_coverage", "lighthouse_score", "bundle_size", "fcp", "tti"]
    value: float
    target_value: Optional[float] = None
    notes: Optional[str] = Field(default=None, max_length=500)


class QualityMetricResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    module_id: str
    module_name: Optional[str] = None
    metric_type: Literal["test_coverage", "lighthouse_score", "bundle_size", "fcp", "tti"]
    value: float
    target_value: Optional[float] = None
    passes_threshold: bool = False
    notes: Optional[str] = None
    recorded_at: datetime


class QualityMetricListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[QualityMetricResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class ModulesByStatus(BaseModel):
    not_started: int = 0
    in_progress: int = 0
    testing: int = 0
    deployed: int = 0
    completed: int = 0


class ModulesByPhase(BaseModel):
    phase_0: int = 0
    phase_1: int = 0
    phase_2: int = 0
    phase_3: int = 0
    phase_4: int = 0


class DefectsByPriority(BaseModel):
    P0: int = 0
    P1: int = 0
    P2: int = 0
    P3: int = 0


class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_modules: int = 0
    modules_by_status: ModulesByStatus
    modules_by_phase: ModulesByPhase
    total_defects: int = 0
    open_defects: int = 0
    defects_by_priority: DefectsByPriority
    average_traffic_percentage: float = 0.0
    quality_gates_passed: int = 0
    quality_gates_total: int = 0