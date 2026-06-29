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


# Project Schemas
class ProjectBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    angular_version: str = Field(..., max_length=20)
    vue_version: str = Field(..., max_length=20)
    target_date: Optional[date] = None
    repository_url: Optional[str] = Field(default=None, max_length=500)


class ProjectCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    angular_version: str = Field(..., max_length=20)
    vue_version: str = Field(..., max_length=20)
    target_date: Optional[date] = None
    repository_url: Optional[str] = Field(default=None, max_length=500)


class ProjectUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    status: Optional[Literal['planning', 'in_progress', 'testing', 'completed', 'on_hold']] = None
    target_date: Optional[date] = None
    repository_url: Optional[str] = Field(default=None, max_length=500)
    notes: Optional[str] = Field(default=None, max_length=2000)


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    angular_version: str
    vue_version: str
    status: Literal['planning', 'in_progress', 'testing', 'completed', 'on_hold']
    progress_percent: int = Field(ge=0, le=100)
    target_date: Optional[date] = None
    repository_url: Optional[str] = None
    notes: Optional[str] = None
    total_components: int = Field(ge=0)
    migrated_components: int = Field(ge=0)
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProjectResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Component Schemas
class ComponentCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    project_id: str
    name: str = Field(..., max_length=200)
    component_type: Literal['page', 'component', 'service', 'directive', 'pipe']
    angular_path: str = Field(..., max_length=500)
    vue_path: Optional[str] = Field(default=None, max_length=500)
    complexity: Optional[Literal['low', 'medium', 'high']] = None
    dependencies: Optional[str] = Field(default=None, max_length=1000)
    notes: Optional[str] = Field(default=None, max_length=2000)


class ComponentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=200)
    vue_path: Optional[str] = Field(default=None, max_length=500)
    status: Optional[Literal['pending', 'in_progress', 'migrated', 'tested', 'verified']] = None
    complexity: Optional[Literal['low', 'medium', 'high']] = None
    dependencies: Optional[str] = Field(default=None, max_length=1000)
    notes: Optional[str] = Field(default=None, max_length=2000)
    assigned_to: Optional[str] = Field(default=None, max_length=100)


class ComponentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    project_id: str
    project_name: str
    name: str
    component_type: Literal['page', 'component', 'service', 'directive', 'pipe']
    angular_path: str
    vue_path: Optional[str] = None
    status: Literal['pending', 'in_progress', 'migrated', 'tested', 'verified']
    complexity: Optional[Literal['low', 'medium', 'high']] = None
    dependencies: Optional[str] = None
    notes: Optional[str] = None
    assigned_to: Optional[str] = None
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
    model_config = ConfigDict(from_attributes=True)
    project_id: str
    component_id: Optional[str] = None
    test_type: Literal['unit', 'integration', 'e2e', 'visual_regression']
    total_tests: int = Field(..., ge=0)
    passed_tests: int = Field(..., ge=0)
    failed_tests: Optional[int] = Field(default=None, ge=0)
    coverage_percent: Optional[float] = Field(default=None, ge=0, le=100)
    duration_seconds: Optional[int] = Field(default=None, ge=0)
    error_log: Optional[str] = Field(default=None, max_length=5000)


class TestResultResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    project_id: str
    project_name: str
    component_id: Optional[str] = None
    component_name: Optional[str] = None
    test_type: Literal['unit', 'integration', 'e2e', 'visual_regression']
    total_tests: int
    passed_tests: int
    failed_tests: int
    coverage_percent: Optional[float] = None
    duration_seconds: Optional[int] = None
    passed: bool
    error_log: Optional[str] = None
    run_at: datetime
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
    total_projects: int
    active_projects: int
    completed_projects: int
    total_components: int
    migrated_components: int
    pending_components: int
    average_coverage: float
    recent_test_results: List[TestResultResponse]