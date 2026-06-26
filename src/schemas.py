from datetime import datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Component Schemas
class ComponentBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    angular_path: str = Field(..., max_length=500)
    vue_path: str = Field(..., max_length=500)
    wave: Literal["wave_1", "wave_2", "wave_3"]
    component_type: Literal["smart", "presentational", "layout", "utility"]
    priority: int = Field(default=3, ge=1, le=5)
    dependencies: List[str] = Field(default_factory=list)
    notes: Optional[str] = Field(default=None, max_length=2000)


class ComponentCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    angular_path: str = Field(..., max_length=500)
    vue_path: str = Field(..., max_length=500)
    wave: Literal["wave_1", "wave_2", "wave_3"]
    component_type: Literal["smart", "presentational", "layout", "utility"]
    priority: int = Field(default=3, ge=1, le=5)
    dependencies: List[str] = Field(default_factory=list)
    notes: Optional[str] = Field(default=None, max_length=2000)


class ComponentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    angular_path: Optional[str] = Field(default=None, max_length=500)
    vue_path: Optional[str] = Field(default=None, max_length=500)
    wave: Optional[Literal["wave_1", "wave_2", "wave_3"]] = None
    component_type: Optional[Literal["smart", "presentational", "layout", "utility"]] = None
    status: Optional[Literal["pending", "in_progress", "testing", "completed", "blocked"]] = None
    priority: Optional[int] = Field(default=None, ge=1, le=5)
    dependencies: Optional[List[str]] = None
    notes: Optional[str] = Field(default=None, max_length=2000)


class ComponentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    angular_path: str
    vue_path: str
    wave: Literal["wave_1", "wave_2", "wave_3"]
    component_type: Literal["smart", "presentational", "layout", "utility"]
    status: Literal["pending", "in_progress", "testing", "completed", "blocked"]
    priority: int
    dependencies: List[str]
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ComponentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ComponentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# TestSuite Schemas
class TestSuiteBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=200)
    component_id: str
    test_type: Literal["unit", "integration", "e2e"]
    test_count: int = Field(default=0, ge=0)
    passing_count: int = Field(default=0, ge=0)
    coverage_percent: float = Field(default=0.0, ge=0.0, le=100.0)
    notes: Optional[str] = Field(default=None, max_length=1000)


class TestSuiteCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=200)
    component_id: str
    test_type: Literal["unit", "integration", "e2e"]
    test_count: int = Field(default=0, ge=0)
    passing_count: int = Field(default=0, ge=0)
    coverage_percent: float = Field(default=0.0, ge=0.0, le=100.0)
    notes: Optional[str] = Field(default=None, max_length=1000)


class TestSuiteUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=200)
    test_type: Optional[Literal["unit", "integration", "e2e"]] = None
    test_count: Optional[int] = Field(default=None, ge=0)
    passing_count: Optional[int] = Field(default=None, ge=0)
    coverage_percent: Optional[float] = Field(default=None, ge=0.0, le=100.0)
    notes: Optional[str] = Field(default=None, max_length=1000)


class TestSuiteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    component_id: str
    component_name: str
    test_type: Literal["unit", "integration", "e2e"]
    test_count: int
    passing_count: int
    failing_count: int
    coverage_percent: float
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class TestSuiteListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TestSuiteResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Deployment Schemas
class DeploymentBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    version: str = Field(..., max_length=50)
    environment: Literal["development", "staging", "production"]
    component_ids: List[str] = Field(default_factory=list)
    release_notes: Optional[str] = Field(default=None, max_length=2000)


class DeploymentCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    version: str = Field(..., max_length=50)
    environment: Literal["development", "staging", "production"]
    component_ids: List[str] = Field(default_factory=list)
    release_notes: Optional[str] = Field(default=None, max_length=2000)


class DeploymentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Optional[Literal["pending", "in_progress", "canary", "rolling_out", "completed", "rolled_back", "failed"]] = None
    rollout_percentage: Optional[int] = Field(default=None, ge=0, le=100)
    release_notes: Optional[str] = Field(default=None, max_length=2000)


class DeploymentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    version: str
    environment: Literal["development", "staging", "production"]
    status: Literal["pending", "in_progress", "canary", "rolling_out", "completed", "rolled_back", "failed"]
    rollout_percentage: int
    component_ids: List[str]
    release_notes: Optional[str] = None
    rollback_reason: Optional[str] = None
    deployed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class DeploymentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[DeploymentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class RollbackRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    reason: str = Field(..., max_length=500)


# Dashboard Summary
class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_components: int
    completed_components: int
    in_progress_components: int
    blocked_components: int
    overall_progress_percent: float
    wave_1_progress: float
    wave_2_progress: float
    wave_3_progress: float
    average_test_coverage: float
    total_test_suites: int
    passing_test_suites: int
    recent_deployments: List[DeploymentResponse]