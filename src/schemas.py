from datetime import datetime, date
from typing import Optional, List, Any
from pydantic import BaseModel, Field, ConfigDict
from typing import Literal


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
    description: Optional[str] = Field(default=None, max_length=1000)
    sequence_number: int = Field(..., ge=1)
    start_date: date
    end_date: date
    entry_criteria: Optional[str] = Field(default=None, max_length=2000)
    exit_criteria: Optional[str] = Field(default=None, max_length=2000)


class WaveCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=1000)
    sequence_number: int = Field(..., ge=1)
    start_date: date
    end_date: date
    entry_criteria: Optional[str] = Field(default=None, max_length=2000)
    exit_criteria: Optional[str] = Field(default=None, max_length=2000)


class WaveUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=1000)
    sequence_number: Optional[int] = Field(default=None, ge=1)
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    status: Optional[Literal["planned", "in_progress", "completed", "blocked"]] = None
    entry_criteria: Optional[str] = Field(default=None, max_length=2000)
    exit_criteria: Optional[str] = Field(default=None, max_length=2000)


class WaveResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    sequence_number: int
    start_date: date
    end_date: date
    status: Literal["planned", "in_progress", "completed", "blocked"]
    entry_criteria: Optional[str] = None
    exit_criteria: Optional[str] = None
    application_count: int = 0
    created_at: datetime
    updated_at: datetime


class WaveListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[WaveResponse]
    total: int
    page: int
    page_size: int


# Application Schemas
class ApplicationBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=150)
    description: Optional[str] = Field(default=None, max_length=2000)
    wave_id: str
    complexity: Literal["low", "medium", "high", "critical"]
    cpp_lines_of_code: int = Field(..., ge=1)
    dependencies: Optional[str] = Field(default=None, max_length=2000)
    owner: Optional[str] = Field(default=None, max_length=100)


class ApplicationCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=150)
    description: Optional[str] = Field(default=None, max_length=2000)
    wave_id: str
    complexity: Literal["low", "medium", "high", "critical"]
    cpp_lines_of_code: int = Field(..., ge=1)
    dependencies: Optional[str] = Field(default=None, max_length=2000)
    owner: Optional[str] = Field(default=None, max_length=100)


class ApplicationUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=150)
    description: Optional[str] = Field(default=None, max_length=2000)
    wave_id: Optional[str] = None
    complexity: Optional[Literal["low", "medium", "high", "critical"]] = None
    cpp_lines_of_code: Optional[int] = Field(default=None, ge=1)
    status: Optional[Literal["pending", "in_progress", "testing", "completed", "failed"]] = None
    dependencies: Optional[str] = Field(default=None, max_length=2000)
    owner: Optional[str] = Field(default=None, max_length=100)
    test_coverage: Optional[float] = Field(default=None, ge=0, le=100)
    performance_variance: Optional[float] = Field(default=None, ge=-100, le=100)


class ApplicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    wave_id: str
    wave_name: Optional[str] = None
    complexity: Literal["low", "medium", "high", "critical"]
    cpp_lines_of_code: int
    status: Literal["pending", "in_progress", "testing", "completed", "failed"]
    dependencies: Optional[str] = None
    owner: Optional[str] = None
    test_coverage: Optional[float] = None
    performance_variance: Optional[float] = None
    quality_gate_passed: Optional[bool] = None
    created_at: datetime
    updated_at: datetime


class ApplicationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ApplicationResponse]
    total: int
    page: int
    page_size: int


# Quality Metric Schemas
class QualityMetricBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    application_id: str
    test_coverage: float = Field(..., ge=0, le=100)
    critical_defects: int = Field(..., ge=0)
    high_defects: int = Field(..., ge=0)
    performance_variance: Optional[float] = Field(default=None, ge=-100, le=100)
    cyclomatic_complexity: Optional[float] = Field(default=None, ge=0)
    linting_score: Optional[float] = Field(default=None, ge=0, le=10)
    security_issues: Optional[int] = Field(default=None, ge=0)
    notes: Optional[str] = Field(default=None, max_length=2000)


class QualityMetricCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    application_id: str
    test_coverage: float = Field(..., ge=0, le=100)
    critical_defects: int = Field(..., ge=0)
    high_defects: int = Field(..., ge=0)
    performance_variance: Optional[float] = Field(default=None, ge=-100, le=100)
    cyclomatic_complexity: Optional[float] = Field(default=None, ge=0)
    linting_score: Optional[float] = Field(default=None, ge=0, le=10)
    security_issues: Optional[int] = Field(default=None, ge=0)
    notes: Optional[str] = Field(default=None, max_length=2000)


class QualityMetricUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    test_coverage: Optional[float] = Field(default=None, ge=0, le=100)
    critical_defects: Optional[int] = Field(default=None, ge=0)
    high_defects: Optional[int] = Field(default=None, ge=0)
    performance_variance: Optional[float] = Field(default=None, ge=-100, le=100)
    cyclomatic_complexity: Optional[float] = Field(default=None, ge=0)
    linting_score: Optional[float] = Field(default=None, ge=0, le=10)
    security_issues: Optional[int] = Field(default=None, ge=0)
    notes: Optional[str] = Field(default=None, max_length=2000)


class QualityMetricResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_id: str
    application_name: Optional[str] = None
    test_coverage: float
    critical_defects: int
    high_defects: int
    performance_variance: Optional[float] = None
    cyclomatic_complexity: Optional[float] = None
    linting_score: Optional[float] = None
    security_issues: Optional[int] = None
    gate_status: Literal["passed", "failed", "pending"]
    notes: Optional[str] = None
    recorded_at: datetime
    created_at: datetime
    updated_at: datetime


class QualityMetricListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[QualityMetricResponse]
    total: int
    page: int
    page_size: int


# Dashboard Summary
class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_waves: int = 0
    waves_in_progress: int = 0
    waves_completed: int = 0
    total_applications: int = 0
    applications_completed: int = 0
    applications_in_progress: int = 0
    applications_failed: int = 0
    average_test_coverage: Optional[float] = None
    average_performance_variance: Optional[float] = None
    quality_gates_passed: int = 0
    quality_gates_failed: int = 0