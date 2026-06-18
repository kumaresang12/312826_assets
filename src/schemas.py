"""Pydantic schemas for request/response validation."""
from datetime import date, datetime
from typing import Optional, List, Any
from pydantic import BaseModel, ConfigDict, Field
from typing import Literal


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
    description: Optional[str] = Field(default=None, max_length=2000)
    priority: Literal["P0", "P1", "P2"]
    user_count: int = Field(..., ge=1)
    complexity: Literal["low", "medium", "high"]
    start_date: date
    target_completion_date: date
    budget_inr: Optional[float] = Field(default=None, ge=0)


class ProjectCreate(ProjectBase):
    pass


class ProjectUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    priority: Optional[Literal["P0", "P1", "P2"]] = None
    status: Optional[Literal["planning", "in_progress", "testing", "completed", "on_hold"]] = None
    user_count: Optional[int] = Field(default=None, ge=1)
    complexity: Optional[Literal["low", "medium", "high"]] = None
    start_date: Optional[date] = None
    target_completion_date: Optional[date] = None
    budget_inr: Optional[float] = Field(default=None, ge=0)
    progress_percentage: Optional[int] = Field(default=None, ge=0, le=100)


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    priority: Literal["P0", "P1", "P2"]
    status: Literal["planning", "in_progress", "testing", "completed", "on_hold"]
    user_count: int
    complexity: Literal["low", "medium", "high"]
    start_date: date
    target_completion_date: date
    budget_inr: Optional[float] = None
    progress_percentage: int
    module_count: int
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProjectResponse]
    total: int
    page: int
    page_size: int


# Module Schemas
class ModuleBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    complexity: Literal["low", "medium", "high"]
    estimated_hours: int = Field(..., ge=1)


class ModuleCreate(ModuleBase):
    project_id: str
    assigned_member_id: Optional[str] = None
    angular_components_count: int = Field(default=0, ge=0)
    react_components_count: int = Field(default=0, ge=0)


class ModuleUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    complexity: Optional[Literal["low", "medium", "high"]] = None
    status: Optional[Literal["not_started", "in_progress", "code_review", "testing", "completed"]] = None
    estimated_hours: Optional[int] = Field(default=None, ge=1)
    actual_hours: Optional[int] = Field(default=None, ge=0)
    assigned_member_id: Optional[str] = None
    angular_components_count: Optional[int] = Field(default=None, ge=0)
    react_components_count: Optional[int] = Field(default=None, ge=0)
    progress_percentage: Optional[int] = Field(default=None, ge=0, le=100)


class ModuleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    project_id: str
    project_name: str
    name: str
    description: Optional[str] = None
    complexity: Literal["low", "medium", "high"]
    status: Literal["not_started", "in_progress", "code_review", "testing", "completed"]
    estimated_hours: int
    actual_hours: Optional[int] = None
    assigned_member_id: Optional[str] = None
    assigned_member_name: Optional[str] = None
    angular_components_count: int
    react_components_count: int
    progress_percentage: int
    created_at: datetime
    updated_at: datetime


class ModuleListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ModuleResponse]
    total: int
    page: int
    page_size: int


# Quality Metric Schemas
class QualityMetricCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    project_id: str
    module_id: Optional[str] = None
    metric_type: Literal["test_coverage", "bundle_size", "fcp_score", "defect_count", "accessibility_score"]
    value: float
    target_value: Optional[float] = None
    notes: Optional[str] = Field(default=None, max_length=1000)


class QualityMetricResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    project_id: str
    project_name: str
    module_id: Optional[str] = None
    module_name: Optional[str] = None
    metric_type: Literal["test_coverage", "bundle_size", "fcp_score", "defect_count", "accessibility_score"]
    value: float
    target_value: Optional[float] = None
    is_passing: bool
    notes: Optional[str] = None
    recorded_at: datetime
    created_at: datetime


class QualityMetricListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[QualityMetricResponse]
    total: int
    page: int
    page_size: int


# Team Member Schemas
class TeamMemberBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=200)
    email: str = Field(..., max_length=255)
    role: Literal["architect", "senior_developer", "qa_engineer", "devops_engineer", "engagement_manager"]
    allocation_percentage: int = Field(..., ge=10, le=100)


class TeamMemberCreate(TeamMemberBase):
    pass


class TeamMemberUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=200)
    email: Optional[str] = Field(default=None, max_length=255)
    role: Optional[Literal["architect", "senior_developer", "qa_engineer", "devops_engineer", "engagement_manager"]] = None
    allocation_percentage: Optional[int] = Field(default=None, ge=10, le=100)
    is_active: Optional[bool] = None


class TeamMemberResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    role: Literal["architect", "senior_developer", "qa_engineer", "devops_engineer", "engagement_manager"]
    allocation_percentage: int
    is_active: bool
    assigned_modules_count: int
    created_at: datetime
    updated_at: datetime


class TeamMemberListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TeamMemberResponse]
    total: int
    page: int
    page_size: int


# Dashboard Summary
class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_projects: int
    projects_in_progress: int
    projects_completed: int
    total_modules: int
    modules_completed: int
    overall_progress_percentage: int
    avg_test_coverage: Optional[float] = None
    avg_bundle_size_kb: Optional[float] = None
    total_defects: int
    active_team_members: int