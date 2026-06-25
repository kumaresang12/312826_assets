from datetime import datetime, date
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
    name: str = Field(max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    source_library: str = Field(max_length=100)
    angular_path: str = Field(max_length=255)
    react_path: Optional[str] = Field(default=None, max_length=255)
    status: Literal["pending", "in_progress", "migrated", "verified"] = "pending"
    wave_number: int = Field(ge=1, le=5)
    wave_id: Optional[str] = None
    complexity: Literal["low", "medium", "high"] = "medium"
    test_coverage: Optional[float] = Field(default=None, ge=0, le=100)
    visual_parity_score: Optional[float] = Field(default=None, ge=0, le=100)
    notes: Optional[str] = Field(default=None, max_length=1000)


class ComponentCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    source_library: str = Field(max_length=100)
    angular_path: str = Field(max_length=255)
    react_path: Optional[str] = Field(default=None, max_length=255)
    status: Literal["pending", "in_progress", "migrated", "verified"] = "pending"
    wave_number: int = Field(ge=1, le=5)
    wave_id: Optional[str] = None
    complexity: Literal["low", "medium", "high"] = "medium"
    notes: Optional[str] = Field(default=None, max_length=1000)


class ComponentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    react_path: Optional[str] = Field(default=None, max_length=255)
    status: Optional[Literal["pending", "in_progress", "migrated", "verified"]] = None
    wave_number: Optional[int] = Field(default=None, ge=1, le=5)
    wave_id: Optional[str] = None
    complexity: Optional[Literal["low", "medium", "high"]] = None
    test_coverage: Optional[float] = Field(default=None, ge=0, le=100)
    visual_parity_score: Optional[float] = Field(default=None, ge=0, le=100)
    notes: Optional[str] = Field(default=None, max_length=1000)


class ComponentResponse(ComponentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime


class ComponentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ComponentResponse]
    total: int
    page: int
    page_size: int


# TestRun Schemas
class TestRunBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    component_id: str
    test_type: Literal["unit", "visual", "e2e", "accessibility"]
    result: Literal["passed", "failed", "skipped"]
    coverage_percent: Optional[float] = Field(default=None, ge=0, le=100)
    pixel_diff_percent: Optional[float] = Field(default=None, ge=0, le=100)
    tests_passed: int = Field(default=0, ge=0)
    tests_failed: int = Field(default=0, ge=0)
    tests_skipped: int = Field(default=0, ge=0)
    run_date: datetime
    duration_seconds: Optional[int] = Field(default=None, ge=0)
    error_log: Optional[str] = Field(default=None, max_length=5000)


class TestRunCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    component_id: str
    test_type: Literal["unit", "visual", "e2e", "accessibility"]
    result: Literal["passed", "failed", "skipped"]
    coverage_percent: Optional[float] = Field(default=None, ge=0, le=100)
    pixel_diff_percent: Optional[float] = Field(default=None, ge=0, le=100)
    tests_passed: int = Field(default=0, ge=0)
    tests_failed: int = Field(default=0, ge=0)
    tests_skipped: int = Field(default=0, ge=0)
    duration_seconds: Optional[int] = Field(default=None, ge=0)
    error_log: Optional[str] = Field(default=None, max_length=5000)


class TestRunResponse(TestRunBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    component_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class TestRunListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TestRunResponse]
    total: int
    page: int
    page_size: int


# Wave Schemas
class WaveBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    wave_number: int = Field(ge=1, le=5)
    name: str = Field(max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    status: Literal["planned", "active", "completed"] = "planned"
    start_date: date
    target_end_date: Optional[date] = None
    actual_end_date: Optional[date] = None


class WaveCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    wave_number: int = Field(ge=1, le=5)
    name: str = Field(max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    status: Literal["planned", "active", "completed"] = "planned"
    start_date: date
    target_end_date: Optional[date] = None


class WaveUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    status: Optional[Literal["planned", "active", "completed"]] = None
    start_date: Optional[date] = None
    target_end_date: Optional[date] = None
    actual_end_date: Optional[date] = None


class WaveResponse(WaveBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    component_count: int = 0
    migrated_count: int = 0
    created_at: datetime
    updated_at: datetime


class WaveListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[WaveResponse]
    total: int


# Dashboard Schemas
class WaveSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    wave_number: int
    name: str
    status: str
    total: int
    migrated: int
    progress_percent: float


class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_components: int
    migrated_components: int
    verified_components: int
    in_progress_components: int
    pending_components: int
    average_coverage: float
    average_visual_parity: float
    coverage_target_met: Optional[bool] = None
    waves_summary: List[WaveSummary]