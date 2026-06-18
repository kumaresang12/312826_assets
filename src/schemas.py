from datetime import datetime, date
from typing import Optional, List, Literal, Any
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
    wave_number: int = Field(ge=1, le=10)
    name: str = Field(max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    start_date: date
    end_date: date
    status: Literal["planned", "in_progress", "completed", "blocked"] = "planned"
    target_coverage: Optional[float] = Field(default=None, ge=0, le=100)


class WaveCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    wave_number: int = Field(ge=1, le=10)
    name: str = Field(max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    start_date: date
    end_date: date
    status: Literal["planned", "in_progress", "completed", "blocked"] = "planned"
    target_coverage: Optional[float] = Field(default=None, ge=0, le=100)


class WaveUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    status: Optional[Literal["planned", "in_progress", "completed", "blocked"]] = None
    target_coverage: Optional[float] = Field(default=None, ge=0, le=100)
    actual_coverage: Optional[float] = Field(default=None, ge=0, le=100)


class WaveResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    wave_number: int
    name: str
    description: Optional[str] = None
    start_date: date
    end_date: date
    status: Literal["planned", "in_progress", "completed", "blocked"]
    target_coverage: Optional[float] = None
    actual_coverage: Optional[float] = None
    component_count: int = 0
    created_at: datetime
    updated_at: datetime


# Component Schemas
class ComponentCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=150)
    description: Optional[str] = Field(default=None, max_length=500)
    angular_path: str = Field(max_length=300)
    react_path: Optional[str] = Field(default=None, max_length=300)
    wave_id: Optional[str] = None
    complexity: Literal["low", "medium", "high", "critical"]
    status: Literal["pending", "in_progress", "migrated", "verified", "rollback"] = "pending"
    priority_score: Optional[int] = Field(default=None, ge=1, le=100)
    dependencies: Optional[str] = Field(default=None, max_length=1000)
    test_coverage: Optional[float] = Field(default=None, ge=0, le=100)
    notes: Optional[str] = Field(default=None, max_length=1000)


class ComponentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=150)
    description: Optional[str] = Field(default=None, max_length=500)
    angular_path: Optional[str] = Field(default=None, max_length=300)
    react_path: Optional[str] = Field(default=None, max_length=300)
    wave_id: Optional[str] = None
    complexity: Optional[Literal["low", "medium", "high", "critical"]] = None
    status: Optional[Literal["pending", "in_progress", "migrated", "verified", "rollback"]] = None
    priority_score: Optional[int] = Field(default=None, ge=1, le=100)
    dependencies: Optional[str] = Field(default=None, max_length=1000)
    test_coverage: Optional[float] = Field(default=None, ge=0, le=100)
    notes: Optional[str] = Field(default=None, max_length=1000)


class ComponentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    angular_path: str
    react_path: Optional[str] = None
    wave_id: Optional[str] = None
    wave_name: Optional[str] = None
    complexity: Literal["low", "medium", "high", "critical"]
    status: Literal["pending", "in_progress", "migrated", "verified", "rollback"]
    priority_score: Optional[int] = None
    dependencies: Optional[str] = None
    test_coverage: Optional[float] = None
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


# Quality Gate Schemas
class QualityGateCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    wave_id: str
    name: str = Field(max_length=150)
    description: Optional[str] = Field(default=None, max_length=500)
    metric_type: Literal["test_coverage", "performance_lcp", "bundle_size", "e2e_pass_rate"]
    threshold: float
    current_value: Optional[float] = None
    status: Literal["pending", "passed", "failed"] = "pending"


class QualityGateUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=150)
    description: Optional[str] = Field(default=None, max_length=500)
    metric_type: Optional[Literal["test_coverage", "performance_lcp", "bundle_size", "e2e_pass_rate"]] = None
    threshold: Optional[float] = None
    current_value: Optional[float] = None
    status: Optional[Literal["pending", "passed", "failed"]] = None
    checked_at: Optional[datetime] = None


class QualityGateResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    wave_id: str
    wave_name: Optional[str] = None
    name: str
    description: Optional[str] = None
    metric_type: Literal["test_coverage", "performance_lcp", "bundle_size", "e2e_pass_rate"]
    threshold: float
    current_value: Optional[float] = None
    status: Literal["pending", "passed", "failed"]
    checked_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


# Dashboard Stats Schema
class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_components: int
    migrated_components: int
    in_progress_components: int
    pending_components: int
    overall_progress_percent: float
    average_test_coverage: float
    active_wave_number: Optional[int] = None
    active_wave_name: Optional[str] = None
    quality_gates_passed: int
    quality_gates_failed: int
    quality_gates_pending: int