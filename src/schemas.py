"""Pydantic schemas for request/response validation."""
from datetime import datetime
from typing import Optional, List, Any, Literal
from pydantic import BaseModel, Field, ConfigDict


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Subsystem Schemas
class SubsystemBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    layer: Literal["io", "device", "network"]
    source_file_path: Optional[str] = Field(default=None, max_length=255)
    target_header_path: Optional[str] = Field(default=None, max_length=255)
    lines_of_code: Optional[int] = Field(default=None, ge=0)
    notes: Optional[str] = Field(default=None, max_length=2000)


class SubsystemCreate(SubsystemBase):
    status: Optional[Literal["pending", "in_progress", "completed", "blocked"]] = "pending"


class SubsystemUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    layer: Optional[Literal["io", "device", "network"]] = None
    status: Optional[Literal["pending", "in_progress", "completed", "blocked"]] = None
    source_file_path: Optional[str] = Field(default=None, max_length=255)
    target_header_path: Optional[str] = Field(default=None, max_length=255)
    lines_of_code: Optional[int] = Field(default=None, ge=0)
    progress_percent: Optional[int] = Field(default=None, ge=0, le=100)
    notes: Optional[str] = Field(default=None, max_length=2000)


class SubsystemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    layer: Literal["io", "device", "network"]
    status: Literal["pending", "in_progress", "completed", "blocked"]
    source_file_path: Optional[str] = None
    target_header_path: Optional[str] = None
    lines_of_code: Optional[int] = None
    progress_percent: int
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


# Test Suite Schemas
class TestSuiteBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    test_type: Literal["unit", "integration", "performance", "memory_safety"]
    test_file_path: Optional[str] = Field(default=None, max_length=255)
    expected_coverage_percent: Optional[int] = Field(default=None, ge=0, le=100)


class TestSuiteCreate(TestSuiteBase):
    subsystem_id: str


class TestSuiteUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    test_type: Optional[Literal["unit", "integration", "performance", "memory_safety"]] = None
    test_file_path: Optional[str] = Field(default=None, max_length=255)
    status: Optional[Literal["passing", "failing", "skipped", "not_run"]] = None
    coverage_percent: Optional[int] = Field(default=None, ge=0, le=100)
    expected_coverage_percent: Optional[int] = Field(default=None, ge=0, le=100)
    tests_passed: Optional[int] = Field(default=None, ge=0)
    tests_failed: Optional[int] = Field(default=None, ge=0)
    tests_skipped: Optional[int] = Field(default=None, ge=0)


class TestSuiteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    subsystem_id: str
    subsystem_name: Optional[str] = None
    test_type: Literal["unit", "integration", "performance", "memory_safety"]
    test_file_path: Optional[str] = None
    status: Literal["passing", "failing", "skipped", "not_run"]
    coverage_percent: int
    expected_coverage_percent: Optional[int] = None
    tests_passed: int
    tests_failed: int
    tests_skipped: int
    last_run_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


# Build Config Schemas
class BuildConfigBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    compiler: Literal["clang", "gcc", "msvc"]
    compiler_version: Optional[str] = Field(default=None, max_length=20)
    cpp_standard: Literal["cpp20", "cpp23"]
    cmake_flags: Optional[str] = Field(default=None, max_length=1000)


class BuildConfigCreate(BuildConfigBase):
    sanitizers_enabled: Optional[bool] = False
    is_active: Optional[bool] = True


class BuildConfigUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    compiler: Optional[Literal["clang", "gcc", "msvc"]] = None
    compiler_version: Optional[str] = Field(default=None, max_length=20)
    cpp_standard: Optional[Literal["cpp20", "cpp23"]] = None
    cmake_flags: Optional[str] = Field(default=None, max_length=1000)
    sanitizers_enabled: Optional[bool] = None
    is_active: Optional[bool] = None


class BuildConfigResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    compiler: Literal["clang", "gcc", "msvc"]
    compiler_version: Optional[str] = None
    cpp_standard: Literal["cpp20", "cpp23"]
    cmake_flags: Optional[str] = None
    sanitizers_enabled: bool
    is_active: bool
    created_at: datetime
    updated_at: datetime


# Paginated Response Schemas
class SubsystemListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[SubsystemResponse]
    total: int
    page: int
    page_size: int


class TestSuiteListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TestSuiteResponse]
    total: int
    page: int
    page_size: int


class BuildConfigListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[BuildConfigResponse]
    total: int
    page: int
    page_size: int


# Dashboard Schemas
class LayerSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    layer: str
    total: int
    completed: int
    progress_percent: float


class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_subsystems: int
    completed_subsystems: int
    in_progress_subsystems: int
    blocked_subsystems: int
    overall_progress_percent: float
    total_test_suites: int
    passing_test_suites: int
    failing_test_suites: int
    average_coverage_percent: float
    active_build_configs: int
    layers_summary: List[LayerSummary]