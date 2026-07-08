from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal
from datetime import datetime, date
from decimal import Decimal

# Migration Project schemas
class MigrationProjectBase(BaseModel):
    name: str = Field(max_length=200)
    description: str
    status: Literal["planning", "in-progress", "testing", "completed", "on-hold"] = "planning"
    target_bundle_size_kb: int = Field(ge=100, le=5000)
    target_load_time_ms: int = Field(ge=100, le=10000)
    current_bundle_size_kb: Optional[int] = Field(default=None, ge=0)
    current_load_time_ms: Optional[int] = Field(default=None, ge=0)
    start_date: Optional[date] = None
    end_date: Optional[date] = None

class MigrationProjectRequest(MigrationProjectBase):
    model_config = ConfigDict(from_attributes=True)

class MigrationProjectUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = None
    status: Optional[Literal["planning", "in-progress", "testing", "completed", "on-hold"]] = None
    target_bundle_size_kb: Optional[int] = Field(default=None, ge=100, le=5000)
    target_load_time_ms: Optional[int] = Field(default=None, ge=100, le=10000)
    current_bundle_size_kb: Optional[int] = Field(default=None, ge=0)
    current_load_time_ms: Optional[int] = Field(default=None, ge=0)
    start_date: Optional[date] = None
    end_date: Optional[date] = None

class MigrationProjectResponse(MigrationProjectBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    progress_percentage: Decimal = Field(ge=0, le=100)
    created_at: datetime
    updated_at: datetime

# Component schemas
class ComponentBase(BaseModel):
    project_id: str
    name: str = Field(max_length=200)
    angular_file_path: str = Field(max_length=500)
    react_file_path: Optional[str] = Field(default=None, max_length=500)
    complexity: Literal["low", "medium", "high"]
    estimated_hours: Decimal = Field(ge=0.5, le=100)
    actual_hours: Optional[Decimal] = Field(default=None, ge=0)
    status: Literal["not-started", "in-progress", "completed", "blocked"] = "not-started"
    assignee: Optional[str] = Field(default=None, max_length=100)
    notes: Optional[str] = None

class ComponentRequest(ComponentBase):
    model_config = ConfigDict(from_attributes=True)

class ComponentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    project_id: Optional[str] = None
    name: Optional[str] = Field(default=None, max_length=200)
    angular_file_path: Optional[str] = Field(default=None, max_length=500)
    react_file_path: Optional[str] = Field(default=None, max_length=500)
    complexity: Optional[Literal["low", "medium", "high"]] = None
    estimated_hours: Optional[Decimal] = Field(default=None, ge=0.5, le=100)
    actual_hours: Optional[Decimal] = Field(default=None, ge=0)
    status: Optional[Literal["not-started", "in-progress", "completed", "blocked"]] = None
    assignee: Optional[str] = Field(default=None, max_length=100)
    notes: Optional[str] = None

class ComponentResponse(ComponentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    project_name: str
    test_coverage_percentage: Optional[Decimal] = Field(default=None, ge=0, le=100)
    created_at: datetime
    updated_at: datetime

# Test Case schemas
class TestCaseBase(BaseModel):
    component_id: str
    name: str = Field(max_length=300)
    description: Optional[str] = None
    test_type: Literal["unit", "integration", "e2e"]
    test_code: Optional[str] = None
    expected_result: Optional[str] = None
    status: Literal["pending", "passed", "failed", "skipped"] = "pending"
    error_message: Optional[str] = None

class TestCaseRequest(TestCaseBase):
    model_config = ConfigDict(from_attributes=True)

class TestCaseUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    component_id: Optional[str] = None
    name: Optional[str] = Field(default=None, max_length=300)
    description: Optional[str] = None
    test_type: Optional[Literal["unit", "integration", "e2e"]] = None
    test_code: Optional[str] = None
    expected_result: Optional[str] = None
    status: Optional[Literal["pending", "passed", "failed", "skipped"]] = None
    error_message: Optional[str] = None

class TestCaseResponse(TestCaseBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    component_name: str
    project_name: str
    last_run_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

# Dashboard schemas
class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_projects: int
    active_projects: int
    completed_projects: int
    total_components: int
    completed_components: int
    average_component_completion_time: Optional[Decimal] = None
    total_test_cases: int
    passed_test_cases: int
    overall_test_coverage: Optional[Decimal] = Field(default=None, ge=0, le=100)
    average_bundle_size_reduction: Optional[Decimal] = None

# Error schemas
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None