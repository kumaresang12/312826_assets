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


# Application Schemas
class ApplicationBase(BaseModel):
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    tier: Literal[1, 2, 3]
    repository_url: Optional[str] = Field(default=None, max_length=255)
    target_bundle_size_kb: int = Field(default=250, ge=1, le=500)
    target_tti_ms: int = Field(default=1800, ge=100, le=5000)


class ApplicationCreate(BaseModel):
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    tier: Literal[1, 2, 3]
    repository_url: Optional[str] = Field(default=None, max_length=255)
    target_bundle_size_kb: int = Field(default=250, ge=1, le=500)
    target_tti_ms: int = Field(default=1800, ge=100, le=5000)


class ApplicationUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    status: Optional[Literal['not_started', 'in_progress', 'completed', 'blocked']] = None
    repository_url: Optional[str] = Field(default=None, max_length=255)
    progress_percent: Optional[int] = Field(default=None, ge=0, le=100)
    target_bundle_size_kb: Optional[int] = Field(default=None, ge=1, le=500)
    target_tti_ms: Optional[int] = Field(default=None, ge=100, le=5000)


class ApplicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    tier: Literal[1, 2, 3]
    status: Literal['not_started', 'in_progress', 'completed', 'blocked']
    repository_url: Optional[str] = None
    progress_percent: int
    target_bundle_size_kb: int
    target_tti_ms: int
    component_count: int
    created_at: datetime
    updated_at: datetime


class ApplicationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ApplicationResponse]
    total: int
    page: int
    page_size: int


# Component Schemas
class ComponentCreate(BaseModel):
    application_id: str
    name: str = Field(..., max_length=100)
    angular_path: Optional[str] = Field(default=None, max_length=255)
    vue_path: Optional[str] = Field(default=None, max_length=255)
    migration_pattern: Literal['direct_port', 'smart_composable', 'state_migration', 'incremental']
    complexity: Optional[Literal['low', 'medium', 'high']] = Field(default='medium')
    notes: Optional[str] = Field(default=None, max_length=1000)


class ComponentUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    angular_path: Optional[str] = Field(default=None, max_length=255)
    vue_path: Optional[str] = Field(default=None, max_length=255)
    migration_pattern: Optional[Literal['direct_port', 'smart_composable', 'state_migration', 'incremental']] = None
    migration_status: Optional[Literal['pending', 'in_progress', 'migrated', 'validated']] = None
    complexity: Optional[Literal['low', 'medium', 'high']] = None
    notes: Optional[str] = Field(default=None, max_length=1000)


class ComponentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_id: str
    application_name: str
    name: str
    angular_path: Optional[str] = None
    vue_path: Optional[str] = None
    migration_pattern: Literal['direct_port', 'smart_composable', 'state_migration', 'incremental']
    migration_status: Literal['pending', 'in_progress', 'migrated', 'validated']
    complexity: Literal['low', 'medium', 'high']
    notes: Optional[str] = None
    latest_coverage_percent: Optional[float] = None
    created_at: datetime
    updated_at: datetime


class ComponentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ComponentResponse]
    total: int
    page: int
    page_size: int


# Test Result Schemas
class TestResultCreate(BaseModel):
    component_id: str
    test_type: Literal['unit', 'component', 'integration', 'e2e']
    tests_passed: int = Field(..., ge=0)
    tests_failed: int = Field(..., ge=0)
    coverage_percent: float = Field(..., ge=0, le=100)
    execution_time_ms: Optional[int] = Field(default=None, ge=0)
    error_log: Optional[str] = Field(default=None, max_length=5000)


class TestResultResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    component_id: str
    component_name: str
    test_type: Literal['unit', 'component', 'integration', 'e2e']
    tests_passed: int
    tests_failed: int
    coverage_percent: float
    passed: bool
    execution_time_ms: Optional[int] = None
    error_log: Optional[str] = None
    executed_at: datetime
    created_at: datetime


class TestResultListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TestResultResponse]
    total: int
    page: int
    page_size: int


# Dashboard Schemas
class TierProgress(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    tier: int
    total_apps: int
    completed_apps: int
    progress_percent: float


class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_applications: int
    applications_completed: int
    applications_in_progress: int
    applications_blocked: int
    total_components: int
    components_migrated: int
    components_validated: int
    average_coverage_percent: float
    tier_progress: List[TierProgress]