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


# Phase Schemas
class PhaseBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    phase_number: int = Field(ge=0, le=10)
    name: str = Field(max_length=100)
    description: str = Field(max_length=1000)
    planned_start_date: date
    planned_end_date: date


class PhaseCreate(PhaseBase):
    status: Optional[Literal["not_started", "in_progress", "completed", "blocked"]] = "not_started"


class PhaseUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=1000)
    planned_start_date: Optional[date] = None
    planned_end_date: Optional[date] = None
    actual_start_date: Optional[date] = None
    actual_end_date: Optional[date] = None
    status: Optional[Literal["not_started", "in_progress", "completed", "blocked"]] = None


class PhaseResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    phase_number: int
    name: str
    description: str
    planned_start_date: date
    planned_end_date: date
    actual_start_date: Optional[date] = None
    actual_end_date: Optional[date] = None
    status: Literal["not_started", "in_progress", "completed", "blocked"]
    module_count: int
    created_at: datetime
    updated_at: datetime


# Module Schemas
class ModuleBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=100)
    phase_id: str
    priority: Literal["low", "medium", "high", "critical"]


class ModuleCreate(ModuleBase):
    description: Optional[str] = Field(default=None, max_length=500)
    angular_loc: Optional[int] = Field(default=0, ge=0)
    status: Optional[Literal["pending", "migrating", "testing", "completed", "rolled_back"]] = "pending"


class ModuleUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    phase_id: Optional[str] = None
    priority: Optional[Literal["low", "medium", "high", "critical"]] = None
    angular_loc: Optional[int] = Field(default=None, ge=0)
    react_loc: Optional[int] = Field(default=None, ge=0)
    test_coverage: Optional[float] = Field(default=None, ge=0, le=100)
    status: Optional[Literal["pending", "migrating", "testing", "completed", "rolled_back"]] = None


class ModuleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    phase_id: str
    phase_name: str
    priority: Literal["low", "medium", "high", "critical"]
    angular_loc: int
    react_loc: int
    test_coverage: float
    status: Literal["pending", "migrating", "testing", "completed", "rolled_back"]
    created_at: datetime
    updated_at: datetime


class ModuleListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ModuleResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# TestRun Schemas
class TestRunBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    module_id: str
    test_type: Literal["unit", "integration", "e2e", "visual", "accessibility", "performance"]
    total_tests: int = Field(ge=0)
    passed_tests: int = Field(ge=0)
    failed_tests: int = Field(ge=0)


class TestRunCreate(TestRunBase):
    skipped_tests: Optional[int] = Field(default=0, ge=0)
    coverage_percent: Optional[float] = Field(default=None, ge=0, le=100)
    duration_seconds: Optional[int] = Field(default=None, ge=0)
    notes: Optional[str] = Field(default=None, max_length=500)


class TestRunResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    module_id: str
    module_name: str
    test_type: Literal["unit", "integration", "e2e", "visual", "accessibility", "performance"]
    total_tests: int
    passed_tests: int
    failed_tests: int
    skipped_tests: int
    coverage_percent: Optional[float] = None
    duration_seconds: Optional[int] = None
    result: Literal["passed", "failed", "skipped"]
    notes: Optional[str] = None
    executed_at: datetime
    created_at: datetime


class TestRunListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TestRunResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Summary
class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_phases: int
    completed_phases: int
    in_progress_phases: int
    total_modules: int
    completed_modules: int
    migrating_modules: int
    average_test_coverage: float
    total_test_runs: int
    passed_test_runs: int
    failed_test_runs: int
    overall_progress_percent: float