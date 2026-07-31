from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Module Schemas
class ModuleBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    phase: Literal["phase_2", "phase_3"]
    target_date: date
    assigned_lead: str = Field(max_length=100)
    notes: Optional[str] = Field(default=None, max_length=1000)


class ModuleCreate(ModuleBase):
    total_components: int = Field(ge=1)


class ModuleUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    status: Optional[Literal["pending", "in_progress", "testing", "completed", "rolled_back"]] = None
    total_components: Optional[int] = Field(default=None, ge=1)
    migrated_components: Optional[int] = Field(default=None, ge=0)
    target_date: Optional[date] = None
    assigned_lead: Optional[str] = Field(default=None, max_length=100)
    notes: Optional[str] = Field(default=None, max_length=1000)


class ModuleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    phase: Literal["phase_2", "phase_3"]
    status: Literal["pending", "in_progress", "testing", "completed", "rolled_back"]
    total_components: int
    migrated_components: int
    progress_percent: float
    target_date: date
    assigned_lead: str
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ModuleListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ModuleResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Defect Schemas
class DefectBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(max_length=200)
    description: str = Field(max_length=2000)
    priority: Literal["p0", "p1", "p2", "p3"]
    reporter: str = Field(max_length=100)
    assignee: Optional[str] = Field(default=None, max_length=100)


class DefectCreate(DefectBase):
    module_id: str


class DefectUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    priority: Optional[Literal["p0", "p1", "p2", "p3"]] = None
    status: Optional[Literal["open", "in_progress", "resolved", "closed"]] = None
    assignee: Optional[str] = Field(default=None, max_length=100)
    resolution_notes: Optional[str] = Field(default=None, max_length=1000)


class DefectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    defect_number: str
    module_id: str
    module_name: str
    title: str
    description: str
    priority: Literal["p0", "p1", "p2", "p3"]
    status: Literal["open", "in_progress", "resolved", "closed"]
    reporter: str
    assignee: Optional[str] = None
    resolution_notes: Optional[str] = None
    resolved_at: Optional[datetime] = None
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
class MetricBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    unit_test_coverage: float = Field(ge=0, le=100)
    integration_test_coverage: float = Field(ge=0, le=100)
    e2e_test_coverage: float = Field(ge=0, le=100)
    lighthouse_score: int = Field(ge=0, le=100)
    bundle_size_kb: int = Field(ge=0)
    build_time_seconds: int = Field(ge=0)


class MetricCreate(MetricBase):
    module_id: str


class MetricResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    module_id: str
    module_name: str
    unit_test_coverage: float
    integration_test_coverage: float
    e2e_test_coverage: float
    lighthouse_score: int
    bundle_size_kb: int
    build_time_seconds: int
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
    total_modules: int
    completed_modules: int
    in_progress_modules: int
    overall_progress_percent: float
    total_components: int
    migrated_components: int
    open_defects: int
    critical_defects: int
    avg_unit_test_coverage: float
    avg_lighthouse_score: int