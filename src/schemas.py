"""Pydantic schemas for request/response validation."""
from datetime import date, datetime
from typing import Optional, List, Any, Literal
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
    name: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    start_date: date
    end_date: date
    status: Literal["planned", "in_progress", "completed", "blocked"] = "planned"


class WaveCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    start_date: date
    end_date: date
    status: Literal["planned", "in_progress", "completed", "blocked"] = "planned"


class WaveUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    status: Optional[Literal["planned", "in_progress", "completed", "blocked"]] = None


class WaveResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    start_date: date
    end_date: date
    status: Literal["planned", "in_progress", "completed", "blocked"]
    component_count: int = 0
    completed_count: int = 0
    created_at: datetime
    updated_at: datetime


class WaveListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[WaveResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Component Schemas
class ComponentBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    angular_path: str = Field(..., max_length=255)
    react_path: Optional[str] = Field(default=None, max_length=255)
    complexity: Literal["low", "medium", "high"]
    wave_id: Optional[str] = None
    dependencies: Optional[str] = Field(default=None, max_length=1000)
    status: Literal["pending", "in_progress", "testing", "completed", "blocked"] = "pending"


class ComponentCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    angular_path: str = Field(..., max_length=255)
    react_path: Optional[str] = Field(default=None, max_length=255)
    complexity: Literal["low", "medium", "high"]
    wave_id: Optional[str] = None
    dependencies: Optional[str] = Field(default=None, max_length=1000)
    status: Literal["pending", "in_progress", "testing", "completed", "blocked"] = "pending"


class ComponentUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    angular_path: Optional[str] = Field(default=None, max_length=255)
    react_path: Optional[str] = Field(default=None, max_length=255)
    complexity: Optional[Literal["low", "medium", "high"]] = None
    wave_id: Optional[str] = None
    dependencies: Optional[str] = Field(default=None, max_length=1000)
    status: Optional[Literal["pending", "in_progress", "testing", "completed", "blocked"]] = None
    test_coverage: Optional[float] = Field(default=None, ge=0, le=100)


class ComponentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    angular_path: str
    react_path: Optional[str] = None
    complexity: Literal["low", "medium", "high"]
    wave_id: Optional[str] = None
    wave_name: Optional[str] = None
    dependencies: Optional[str] = None
    status: Literal["pending", "in_progress", "testing", "completed", "blocked"]
    test_coverage: float = 0
    created_at: datetime
    updated_at: datetime


class ComponentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ComponentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Test Result Schemas
class TestResultCreate(BaseModel):
    component_id: str
    test_type: Literal["unit", "integration", "accessibility", "performance"]
    status: Literal["passed", "failed", "skipped"]
    executed_at: datetime
    duration_ms: Optional[int] = Field(default=None, ge=0)
    error_message: Optional[str] = Field(default=None, max_length=2000)
    coverage_percent: Optional[float] = Field(default=None, ge=0, le=100)


class TestResultResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    component_id: str
    component_name: str
    test_type: Literal["unit", "integration", "accessibility", "performance"]
    status: Literal["passed", "failed", "skipped"]
    executed_at: datetime
    duration_ms: Optional[int] = None
    error_message: Optional[str] = None
    coverage_percent: Optional[float] = None
    created_at: datetime


class TestResultListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TestResultResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Stats Schema
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_waves: int = 0
    active_waves: int = 0
    total_components: int = 0
    completed_components: int = 0
    in_progress_components: int = 0
    blocked_components: int = 0
    average_test_coverage: float = 0
    total_tests_run: int = 0
    tests_passed: int = 0
    tests_failed: int = 0