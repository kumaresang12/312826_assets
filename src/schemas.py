from datetime import datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Component Schemas
class ComponentBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    phase: Literal["foundation", "core_migration", "feature_migration", "optimization", "decommission"]
    priority: Literal["critical", "high", "medium", "low"]
    estimated_hours: Optional[float] = Field(default=None, ge=0)
    assigned_to: Optional[str] = Field(default=None, max_length=100)
    unit_test_coverage: Optional[float] = Field(default=None, ge=0, le=100)
    notes: Optional[str] = Field(default=None, max_length=2000)


class ComponentCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    phase: Literal["foundation", "core_migration", "feature_migration", "optimization", "decommission"]
    priority: Literal["critical", "high", "medium", "low"]
    estimated_hours: Optional[float] = Field(default=None, ge=0)
    assigned_to: Optional[str] = Field(default=None, max_length=100)
    unit_test_coverage: Optional[float] = Field(default=None, ge=0, le=100)
    notes: Optional[str] = Field(default=None, max_length=2000)


class ComponentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    status: Optional[Literal["not_started", "in_progress", "code_review", "qa_testing", "completed"]] = None
    phase: Optional[Literal["foundation", "core_migration", "feature_migration", "optimization", "decommission"]] = None
    priority: Optional[Literal["critical", "high", "medium", "low"]] = None
    estimated_hours: Optional[float] = Field(default=None, ge=0)
    actual_hours: Optional[float] = Field(default=None, ge=0)
    assigned_to: Optional[str] = Field(default=None, max_length=100)
    unit_test_coverage: Optional[float] = Field(default=None, ge=0, le=100)
    notes: Optional[str] = Field(default=None, max_length=2000)


class ComponentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    status: Literal["not_started", "in_progress", "code_review", "qa_testing", "completed"]
    phase: Literal["foundation", "core_migration", "feature_migration", "optimization", "decommission"]
    priority: Literal["critical", "high", "medium", "low"]
    estimated_hours: Optional[float] = None
    actual_hours: Optional[float] = None
    assigned_to: Optional[str] = None
    unit_test_coverage: Optional[float] = None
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
    title: str = Field(..., max_length=300)
    description: Optional[str] = Field(default=None, max_length=3000)
    severity: Literal["p0_critical", "p1_high", "p2_medium", "p3_low"]
    component_id: str
    assigned_to: Optional[str] = Field(default=None, max_length=100)
    steps_to_reproduce: Optional[str] = Field(default=None, max_length=2000)


class DefectUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, max_length=300)
    description: Optional[str] = Field(default=None, max_length=3000)
    severity: Optional[Literal["p0_critical", "p1_high", "p2_medium", "p3_low"]] = None
    status: Optional[Literal["open", "in_progress", "resolved", "closed"]] = None
    assigned_to: Optional[str] = Field(default=None, max_length=100)
    resolution_notes: Optional[str] = Field(default=None, max_length=2000)
    steps_to_reproduce: Optional[str] = Field(default=None, max_length=2000)


class DefectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    defect_number: str
    title: str
    description: Optional[str] = None
    severity: Literal["p0_critical", "p1_high", "p2_medium", "p3_low"]
    status: Literal["open", "in_progress", "resolved", "closed"]
    component_id: str
    component_name: Optional[str] = None
    assigned_to: Optional[str] = None
    steps_to_reproduce: Optional[str] = None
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


# Quality Gate Schemas
class QualityGateCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    component_id: str
    gate_type: Literal["pre_migration", "code_complete", "pre_merge", "production_readiness"]
    passed: bool
    unit_test_coverage: Optional[float] = Field(default=None, ge=0, le=100)
    integration_test_coverage: Optional[float] = Field(default=None, ge=0, le=100)
    lighthouse_score: Optional[int] = Field(default=None, ge=0, le=100)
    bundle_size_kb: Optional[int] = Field(default=None, ge=0)
    notes: Optional[str] = Field(default=None, max_length=2000)


class QualityGateResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    component_id: str
    component_name: Optional[str] = None
    gate_type: Literal["pre_migration", "code_complete", "pre_merge", "production_readiness"]
    passed: bool
    unit_test_coverage: Optional[float] = None
    integration_test_coverage: Optional[float] = None
    lighthouse_score: Optional[int] = None
    bundle_size_kb: Optional[int] = None
    notes: Optional[str] = None
    checked_at: datetime
    created_at: datetime
    updated_at: datetime


class QualityGateListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[QualityGateResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Stats Schema
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_components: int
    components_completed: int
    components_in_progress: int
    components_not_started: int
    total_defects: int
    open_defects: int
    critical_defects: int
    quality_gates_passed: int
    quality_gates_failed: int
    avg_unit_test_coverage: Optional[float] = None