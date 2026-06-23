"""Pydantic schemas for request/response validation."""
from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Wave Schemas
class WaveBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    phase: Literal["foundation", "core_services", "business_logic", "optimization"]
    status: Literal["planned", "in_progress", "completed", "blocked"] = "planned"
    start_date: Optional[date] = None
    target_end_date: Optional[date] = None


class WaveCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    phase: Literal["foundation", "core_services", "business_logic", "optimization"]
    status: Literal["planned", "in_progress", "completed", "blocked"] = "planned"
    start_date: Optional[date] = None
    target_end_date: Optional[date] = None


class WaveUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    phase: Optional[Literal["foundation", "core_services", "business_logic", "optimization"]] = None
    status: Optional[Literal["planned", "in_progress", "completed", "blocked"]] = None
    start_date: Optional[date] = None
    target_end_date: Optional[date] = None
    actual_end_date: Optional[date] = None


class WaveResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    phase: Literal["foundation", "core_services", "business_logic", "optimization"]
    status: Literal["planned", "in_progress", "completed", "blocked"]
    start_date: Optional[date] = None
    target_end_date: Optional[date] = None
    actual_end_date: Optional[date] = None
    component_count: int = 0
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
    name: str = Field(..., max_length=150)
    description: Optional[str] = Field(default=None, max_length=1000)
    wave_id: str
    original_language: str = Field(default="C++", max_length=50)
    target_language: str = Field(default="Python", max_length=50)
    lines_of_code: int = Field(..., ge=1)
    priority: Literal["critical", "high", "medium", "low"] = "medium"
    status: Literal["pending", "in_progress", "testing", "validated", "deployed", "decommissioned"] = "pending"
    assigned_team: Optional[str] = Field(default=None, max_length=100)
    repository_url: Optional[str] = Field(default=None, max_length=500)


class ComponentCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=150)
    description: Optional[str] = Field(default=None, max_length=1000)
    wave_id: str
    original_language: str = Field(default="C++", max_length=50)
    target_language: str = Field(default="Python", max_length=50)
    lines_of_code: int = Field(..., ge=1)
    priority: Literal["critical", "high", "medium", "low"] = "medium"
    status: Literal["pending", "in_progress", "testing", "validated", "deployed", "decommissioned"] = "pending"
    assigned_team: Optional[str] = Field(default=None, max_length=100)
    repository_url: Optional[str] = Field(default=None, max_length=500)


class ComponentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=150)
    description: Optional[str] = Field(default=None, max_length=1000)
    wave_id: Optional[str] = None
    lines_of_code: Optional[int] = Field(default=None, ge=1)
    priority: Optional[Literal["critical", "high", "medium", "low"]] = None
    status: Optional[Literal["pending", "in_progress", "testing", "validated", "deployed", "decommissioned"]] = None
    assigned_team: Optional[str] = Field(default=None, max_length=100)
    repository_url: Optional[str] = Field(default=None, max_length=500)
    code_coverage: Optional[float] = Field(default=None, ge=0, le=100)
    performance_variance: Optional[float] = Field(default=None, ge=-100, le=100)


class ComponentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    wave_id: str
    wave_name: Optional[str] = None
    original_language: str
    target_language: str
    lines_of_code: int
    priority: Literal["critical", "high", "medium", "low"]
    status: Literal["pending", "in_progress", "testing", "validated", "deployed", "decommissioned"]
    assigned_team: Optional[str] = None
    repository_url: Optional[str] = None
    code_coverage: Optional[float] = None
    performance_variance: Optional[float] = None
    meets_coverage_target: bool = False
    meets_performance_target: bool = False
    created_at: datetime
    updated_at: datetime


class ComponentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ComponentResponse]
    total: int
    page: int
    page_size: int


# Quality Report Schemas
class QualityReportBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    component_id: str
    report_date: date
    report_type: Literal["weekly", "milestone", "final"]
    code_coverage: float = Field(..., ge=0, le=100)
    tests_passed: int = Field(..., ge=0)
    tests_failed: int = Field(..., ge=0)
    security_vulnerabilities: int = Field(default=0, ge=0)
    performance_score: Optional[float] = Field(default=None, ge=0, le=100)
    notes: Optional[str] = Field(default=None, max_length=2000)


class QualityReportCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    component_id: str
    report_date: date
    report_type: Literal["weekly", "milestone", "final"]
    code_coverage: float = Field(..., ge=0, le=100)
    tests_passed: int = Field(..., ge=0)
    tests_failed: int = Field(..., ge=0)
    security_vulnerabilities: int = Field(default=0, ge=0)
    performance_score: Optional[float] = Field(default=None, ge=0, le=100)
    notes: Optional[str] = Field(default=None, max_length=2000)


class QualityReportUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    report_date: Optional[date] = None
    report_type: Optional[Literal["weekly", "milestone", "final"]] = None
    code_coverage: Optional[float] = Field(default=None, ge=0, le=100)
    tests_passed: Optional[int] = Field(default=None, ge=0)
    tests_failed: Optional[int] = Field(default=None, ge=0)
    security_vulnerabilities: Optional[int] = Field(default=None, ge=0)
    performance_score: Optional[float] = Field(default=None, ge=0, le=100)
    notes: Optional[str] = Field(default=None, max_length=2000)


class QualityReportResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    component_id: str
    component_name: Optional[str] = None
    report_date: date
    report_type: Literal["weekly", "milestone", "final"]
    code_coverage: float
    tests_passed: int
    tests_failed: int
    security_vulnerabilities: int
    performance_score: Optional[float] = None
    notes: Optional[str] = None
    passed_quality_gate: bool = False
    created_at: datetime
    updated_at: datetime


class QualityReportListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[QualityReportResponse]
    total: int
    page: int
    page_size: int


# Dashboard Summary
class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_waves: int = 0
    waves_completed: int = 0
    waves_in_progress: int = 0
    total_components: int = 0
    components_deployed: int = 0
    components_in_progress: int = 0
    average_code_coverage: Optional[float] = None
    components_meeting_coverage: int = 0
    components_meeting_performance: int = 0
    total_security_vulnerabilities: int = 0