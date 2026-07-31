from datetime import date, datetime
from typing import Optional, Any, Literal
from pydantic import BaseModel, ConfigDict, Field


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Wave Schemas
class WaveBase(BaseModel):
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    start_date: date
    end_date: date
    status: Literal["planned", "in_progress", "completed", "blocked"] = "planned"
    target_component_count: Optional[int] = Field(default=None, ge=1)


class WaveCreate(WaveBase):
    pass


class WaveUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    status: Optional[Literal["planned", "in_progress", "completed", "blocked"]] = None
    target_component_count: Optional[int] = Field(default=None, ge=1)


class WaveResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    start_date: date
    end_date: date
    status: Literal["planned", "in_progress", "completed", "blocked"]
    target_component_count: Optional[int] = None
    migrated_component_count: int = 0
    created_at: datetime
    updated_at: datetime


class WaveListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[WaveResponse]
    total: int
    page: int
    page_size: int


# Component Schemas
class ComponentBase(BaseModel):
    name: str = Field(..., max_length=100)
    angular_path: str = Field(..., max_length=255)
    react_path: Optional[str] = Field(default=None, max_length=255)
    complexity: Literal["low", "medium", "high"]
    status: Literal["pending", "in_progress", "migrated", "testing", "verified"] = "pending"
    wave_id: Optional[str] = None
    estimated_hours: Optional[float] = Field(default=None, ge=0)
    notes: Optional[str] = Field(default=None, max_length=1000)


class ComponentCreate(ComponentBase):
    pass


class ComponentUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    angular_path: Optional[str] = Field(default=None, max_length=255)
    react_path: Optional[str] = Field(default=None, max_length=255)
    complexity: Optional[Literal["low", "medium", "high"]] = None
    status: Optional[Literal["pending", "in_progress", "migrated", "testing", "verified"]] = None
    wave_id: Optional[str] = None
    estimated_hours: Optional[float] = Field(default=None, ge=0)
    actual_hours: Optional[float] = Field(default=None, ge=0)
    notes: Optional[str] = Field(default=None, max_length=1000)


class ComponentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    angular_path: str
    react_path: Optional[str] = None
    complexity: Literal["low", "medium", "high"]
    status: Literal["pending", "in_progress", "migrated", "testing", "verified"]
    wave_id: Optional[str] = None
    wave_name: Optional[str] = None
    estimated_hours: Optional[float] = None
    actual_hours: Optional[float] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ComponentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[ComponentResponse]
    total: int
    page: int
    page_size: int


# TestResult Schemas
class TestResultBase(BaseModel):
    component_id: str
    test_type: Literal["unit", "integration", "e2e", "visual"]
    total_tests: int = Field(..., ge=0)
    passed_tests: int = Field(..., ge=0)
    coverage_percent: Optional[float] = Field(default=None, ge=0, le=100)
    run_date: Optional[datetime] = None
    notes: Optional[str] = Field(default=None, max_length=500)


class TestResultCreate(TestResultBase):
    pass


class TestResultResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    component_id: str
    component_name: Optional[str] = None
    test_type: Literal["unit", "integration", "e2e", "visual"]
    total_tests: int
    passed_tests: int
    failed_tests: int
    coverage_percent: Optional[float] = None
    passed: bool
    run_date: datetime
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class TestResultListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[TestResultResponse]
    total: int
    page: int
    page_size: int


# Dashboard Summary
class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_waves: int
    waves_completed: int
    waves_in_progress: int
    total_components: int
    components_migrated: int
    components_verified: int
    components_pending: int
    overall_progress_percent: float
    avg_unit_coverage: float
    avg_integration_coverage: float
    avg_e2e_coverage: float
    total_estimated_hours: float
    total_actual_hours: float