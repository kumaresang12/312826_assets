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


# Application Schemas
class ApplicationBase(BaseModel):
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    wave: Literal["wave_1", "wave_2", "wave_3", "wave_4"]
    category: Literal["customer_portal", "internal_tool", "admin_dashboard", "legacy"]


class ApplicationCreate(ApplicationBase):
    status: Literal["not_started", "in_progress", "testing", "completed", "rolled_back"] = "not_started"
    progress_percentage: int = Field(default=0, ge=0, le=100)
    unit_test_coverage: Optional[float] = Field(default=None, ge=0, le=100)
    integration_test_coverage: Optional[float] = Field(default=None, ge=0, le=100)
    e2e_test_coverage: Optional[float] = Field(default=None, ge=0, le=100)
    bundle_size_kb: Optional[int] = Field(default=None, ge=0)
    tech_lead: Optional[str] = Field(default=None, max_length=100)


class ApplicationUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    wave: Optional[Literal["wave_1", "wave_2", "wave_3", "wave_4"]] = None
    category: Optional[Literal["customer_portal", "internal_tool", "admin_dashboard", "legacy"]] = None
    status: Optional[Literal["not_started", "in_progress", "testing", "completed", "rolled_back"]] = None
    progress_percentage: Optional[int] = Field(default=None, ge=0, le=100)
    unit_test_coverage: Optional[float] = Field(default=None, ge=0, le=100)
    integration_test_coverage: Optional[float] = Field(default=None, ge=0, le=100)
    e2e_test_coverage: Optional[float] = Field(default=None, ge=0, le=100)
    bundle_size_kb: Optional[int] = Field(default=None, ge=0)
    tech_lead: Optional[str] = Field(default=None, max_length=100)


class ApplicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    wave: Literal["wave_1", "wave_2", "wave_3", "wave_4"]
    category: Literal["customer_portal", "internal_tool", "admin_dashboard", "legacy"]
    status: Literal["not_started", "in_progress", "testing", "completed", "rolled_back"]
    progress_percentage: int
    unit_test_coverage: Optional[float] = None
    integration_test_coverage: Optional[float] = None
    e2e_test_coverage: Optional[float] = None
    bundle_size_kb: Optional[int] = None
    tech_lead: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ApplicationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[ApplicationResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Defect Schemas
class DefectBase(BaseModel):
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    priority: Literal["p0_critical", "p1_high", "p2_medium", "p3_low"]


class DefectCreate(DefectBase):
    application_id: str
    status: Literal["open", "in_progress", "resolved", "closed"] = "open"
    assigned_to: Optional[str] = Field(default=None, max_length=100)
    resolution_notes: Optional[str] = Field(default=None, max_length=1000)


class DefectUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    priority: Optional[Literal["p0_critical", "p1_high", "p2_medium", "p3_low"]] = None
    status: Optional[Literal["open", "in_progress", "resolved", "closed"]] = None
    assigned_to: Optional[str] = Field(default=None, max_length=100)
    resolution_notes: Optional[str] = Field(default=None, max_length=1000)


class DefectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    defect_number: str
    title: str
    description: Optional[str] = None
    application_id: str
    application_name: str
    priority: Literal["p0_critical", "p1_high", "p2_medium", "p3_low"]
    status: Literal["open", "in_progress", "resolved", "closed"]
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


# Quality Gate Schemas
class QualityGateBase(BaseModel):
    gate_number: int = Field(..., ge=1, le=10)
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    target_month: int = Field(..., ge=1, le=24)


class QualityGateCreate(QualityGateBase):
    status: Literal["pending", "passed", "failed"] = "pending"
    criteria: Optional[str] = Field(default=None, max_length=1000)
    notes: Optional[str] = Field(default=None, max_length=1000)


class QualityGateUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    target_month: Optional[int] = Field(default=None, ge=1, le=24)
    status: Optional[Literal["pending", "passed", "failed"]] = None
    criteria: Optional[str] = Field(default=None, max_length=1000)
    notes: Optional[str] = Field(default=None, max_length=1000)


class QualityGateResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    gate_number: int
    name: str
    description: Optional[str] = None
    target_month: int
    status: Literal["pending", "passed", "failed"]
    criteria: Optional[str] = None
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


# Dashboard Summary
class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_applications: int
    completed_applications: int
    in_progress_applications: int
    overall_progress_percentage: float
    open_defects: int
    critical_defects: int
    passed_quality_gates: int
    total_quality_gates: int
    avg_unit_test_coverage: Optional[float] = None
    avg_integration_test_coverage: Optional[float] = None
    avg_e2e_test_coverage: Optional[float] = None