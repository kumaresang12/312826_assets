from datetime import datetime
from typing import Optional, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Component Schemas
class ComponentBase(BaseModel):
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    priority: Literal["P0", "P1", "P2", "P3"]
    status: Literal["pending", "in_progress", "testing", "deployed", "completed"] = "pending"
    original_bundle_size_kb: Optional[float] = Field(default=None, ge=0)
    target_bundle_size_kb: Optional[float] = Field(default=None, ge=0)
    assigned_team: Optional[str] = Field(default=None, max_length=100)
    rollout_percentage: int = Field(default=0, ge=0, le=100)


class ComponentCreate(BaseModel):
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    priority: Literal["P0", "P1", "P2", "P3"]
    status: Literal["pending", "in_progress", "testing", "deployed", "completed"] = "pending"
    original_bundle_size_kb: Optional[float] = Field(default=None, ge=0)
    target_bundle_size_kb: Optional[float] = Field(default=None, ge=0)
    assigned_team: Optional[str] = Field(default=None, max_length=100)
    rollout_percentage: int = Field(default=0, ge=0, le=100)


class ComponentUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    priority: Optional[Literal["P0", "P1", "P2", "P3"]] = None
    status: Optional[Literal["pending", "in_progress", "testing", "deployed", "completed"]] = None
    original_bundle_size_kb: Optional[float] = Field(default=None, ge=0)
    target_bundle_size_kb: Optional[float] = Field(default=None, ge=0)
    current_bundle_size_kb: Optional[float] = Field(default=None, ge=0)
    assigned_team: Optional[str] = Field(default=None, max_length=100)
    rollout_percentage: Optional[int] = Field(default=None, ge=0, le=100)
    lighthouse_score: Optional[int] = Field(default=None, ge=0, le=100)
    test_coverage_percent: Optional[float] = Field(default=None, ge=0, le=100)


class ComponentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    priority: Literal["P0", "P1", "P2", "P3"]
    status: Literal["pending", "in_progress", "testing", "deployed", "completed"]
    original_bundle_size_kb: Optional[float] = None
    target_bundle_size_kb: Optional[float] = None
    current_bundle_size_kb: Optional[float] = None
    assigned_team: Optional[str] = None
    rollout_percentage: int
    lighthouse_score: Optional[int] = None
    test_coverage_percent: Optional[float] = None
    quality_gates_passed: int
    quality_gates_total: int
    created_at: datetime
    updated_at: datetime


class ComponentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[ComponentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class StatusCount(BaseModel):
    pending: int = 0
    in_progress: int = 0
    testing: int = 0
    deployed: int = 0
    completed: int = 0


class PriorityCount(BaseModel):
    P0: int = 0
    P1: int = 0
    P2: int = 0
    P3: int = 0


class ComponentStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_components: int
    by_status: StatusCount
    by_priority: PriorityCount
    avg_test_coverage: Optional[float] = None
    avg_lighthouse_score: Optional[float] = None


# Quality Gate Schemas
class QualityGateCreate(BaseModel):
    component_id: str
    gate_type: Literal["functional_parity", "test_coverage", "accessibility", "performance", "security", "bundle_size", "e2e_tests", "code_review"]
    score: float = Field(..., ge=0)
    threshold: float = Field(..., ge=0)
    passed: bool
    notes: Optional[str] = Field(default=None, max_length=2000)


class QualityGateResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    component_id: str
    component_name: Optional[str] = None
    gate_type: Literal["functional_parity", "test_coverage", "accessibility", "performance", "security", "bundle_size", "e2e_tests", "code_review"]
    score: float
    threshold: float
    passed: bool
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class QualityGateListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[QualityGateResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Defect Schemas
class DefectCreate(BaseModel):
    title: str = Field(..., max_length=300)
    description: Optional[str] = Field(default=None, max_length=5000)
    component_id: str
    severity: Literal["critical", "major", "minor", "trivial"]
    status: Literal["open", "in_progress", "resolved", "closed"] = "open"
    reported_by: Optional[str] = Field(default=None, max_length=100)
    assigned_to: Optional[str] = Field(default=None, max_length=100)


class DefectUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=300)
    description: Optional[str] = Field(default=None, max_length=5000)
    severity: Optional[Literal["critical", "major", "minor", "trivial"]] = None
    status: Optional[Literal["open", "in_progress", "resolved", "closed"]] = None
    assigned_to: Optional[str] = Field(default=None, max_length=100)
    resolution_notes: Optional[str] = Field(default=None, max_length=2000)


class DefectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    defect_number: str
    title: str
    description: Optional[str] = None
    component_id: str
    component_name: Optional[str] = None
    severity: Literal["critical", "major", "minor", "trivial"]
    status: Literal["open", "in_progress", "resolved", "closed"]
    reported_by: Optional[str] = None
    assigned_to: Optional[str] = None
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


class SeverityCount(BaseModel):
    critical: int = 0
    major: int = 0
    minor: int = 0
    trivial: int = 0


class DefectStatusCount(BaseModel):
    open: int = 0
    in_progress: int = 0
    resolved: int = 0
    closed: int = 0


class DefectStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_defects: int
    open_defects: int
    by_severity: SeverityCount
    by_status: DefectStatusCount
    escape_rate_percent: float