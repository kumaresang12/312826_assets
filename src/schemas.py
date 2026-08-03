from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Wave schemas
class WaveBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    complexity: Literal["low", "medium", "high", "critical"]
    duration_months: int = Field(..., ge=1, le=12)
    start_date: Optional[date] = None
    status: Literal["not_started", "in_progress", "completed", "blocked"] = "not_started"


class WaveCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    complexity: Literal["low", "medium", "high", "critical"]
    duration_months: int = Field(..., ge=1, le=12)
    start_date: Optional[date] = None
    status: Literal["not_started", "in_progress", "completed", "blocked"] = "not_started"


class WaveUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    complexity: Optional[Literal["low", "medium", "high", "critical"]] = None
    duration_months: Optional[int] = Field(default=None, ge=1, le=12)
    start_date: Optional[date] = None
    status: Optional[Literal["not_started", "in_progress", "completed", "blocked"]] = None
    progress_percent: Optional[int] = Field(default=None, ge=0, le=100)


class WaveResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    complexity: Literal["low", "medium", "high", "critical"]
    duration_months: int
    start_date: Optional[date] = None
    status: Literal["not_started", "in_progress", "completed", "blocked"]
    progress_percent: int
    application_count: int
    created_at: datetime
    updated_at: datetime


class WaveListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[WaveResponse]
    total: int
    page: int
    page_size: int


# Application schemas
class ApplicationBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    wave_id: str
    repository_url: Optional[str] = Field(default=None, max_length=255)


class ApplicationCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    wave_id: str
    repository_url: Optional[str] = Field(default=None, max_length=255)
    target_bundle_size_kb: int = Field(default=200, ge=1)
    target_lighthouse_score: int = Field(default=90, ge=0, le=100)


class ApplicationUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    wave_id: Optional[str] = None
    repository_url: Optional[str] = Field(default=None, max_length=255)
    status: Optional[Literal["pending", "migrating", "testing", "deployed", "rolled_back"]] = None
    test_coverage: Optional[float] = Field(default=None, ge=0, le=100)
    lighthouse_score: Optional[int] = Field(default=None, ge=0, le=100)
    bundle_size_kb: Optional[int] = Field(default=None, ge=0)
    target_bundle_size_kb: Optional[int] = Field(default=None, ge=1)
    target_lighthouse_score: Optional[int] = Field(default=None, ge=0, le=100)
    rollout_percent: Optional[int] = Field(default=None, ge=0, le=100)


class ApplicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    wave_id: str
    wave_name: Optional[str] = None
    repository_url: Optional[str] = None
    status: Literal["pending", "migrating", "testing", "deployed", "rolled_back"]
    test_coverage: float
    lighthouse_score: Optional[int] = None
    bundle_size_kb: Optional[int] = None
    target_bundle_size_kb: int
    target_lighthouse_score: int
    rollout_percent: int
    created_at: datetime
    updated_at: datetime


class ApplicationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ApplicationResponse]
    total: int
    page: int
    page_size: int


# TestResult schemas
class TestResultCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    application_id: str
    test_type: Literal["unit", "integration", "e2e", "visual", "performance", "accessibility", "security"]
    tests_passed: int = Field(..., ge=0)
    tests_failed: int = Field(..., ge=0)
    coverage_percent: Optional[float] = Field(default=None, ge=0, le=100)
    run_duration_seconds: Optional[int] = Field(default=None, ge=0)
    notes: Optional[str] = Field(default=None, max_length=1000)


class TestResultResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_id: str
    application_name: Optional[str] = None
    test_type: Literal["unit", "integration", "e2e", "visual", "performance", "accessibility", "security"]
    tests_passed: int
    tests_failed: int
    tests_total: int
    pass_rate: float
    coverage_percent: Optional[float] = None
    run_duration_seconds: Optional[int] = None
    run_date: datetime
    notes: Optional[str] = None
    created_at: datetime


class TestResultListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TestResultResponse]
    total: int
    page: int
    page_size: int


# Dashboard schemas
class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_waves: int
    waves_completed: int
    waves_in_progress: int
    total_applications: int
    applications_deployed: int
    applications_testing: int
    applications_migrating: int
    average_test_coverage: float
    average_lighthouse_score: float
    recent_test_results: List[TestResultResponse]