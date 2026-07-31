from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Phase Schemas
class PhaseBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    phase_number: int = Field(..., ge=0, le=10)
    description: Optional[str] = Field(default=None, max_length=1000)
    planned_start_date: date
    planned_end_date: date
    target_components: int = Field(default=0, ge=0)


class PhaseCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    phase_number: int = Field(..., ge=0, le=10)
    description: Optional[str] = Field(default=None, max_length=1000)
    planned_start_date: date
    planned_end_date: date
    target_components: int = Field(default=0, ge=0)


class PhaseUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=1000)
    status: Optional[Literal['not_started', 'in_progress', 'completed', 'blocked']] = None
    planned_start_date: Optional[date] = None
    planned_end_date: Optional[date] = None
    actual_start_date: Optional[date] = None
    actual_end_date: Optional[date] = None
    target_components: Optional[int] = Field(default=None, ge=0)
    progress_percent: Optional[int] = Field(default=None, ge=0, le=100)


class PhaseResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    phase_number: int
    description: Optional[str] = None
    status: Literal['not_started', 'in_progress', 'completed', 'blocked']
    planned_start_date: date
    planned_end_date: date
    actual_start_date: Optional[date] = None
    actual_end_date: Optional[date] = None
    target_components: int
    migrated_components: int
    progress_percent: int
    created_at: datetime
    updated_at: datetime


# Component Schemas
class ComponentCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=150)
    angular_path: str = Field(..., max_length=500)
    react_path: Optional[str] = Field(default=None, max_length=500)
    complexity: Literal['low', 'medium', 'high', 'critical']
    phase_id: Optional[str] = None
    description: Optional[str] = Field(default=None, max_length=1000)
    dependencies: List[str] = Field(default_factory=list)
    estimated_hours: Optional[int] = Field(default=None, ge=1, le=500)


class ComponentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=150)
    angular_path: Optional[str] = Field(default=None, max_length=500)
    react_path: Optional[str] = Field(default=None, max_length=500)
    complexity: Optional[Literal['low', 'medium', 'high', 'critical']] = None
    status: Optional[Literal['pending', 'in_progress', 'migrated', 'testing', 'verified']] = None
    phase_id: Optional[str] = None
    description: Optional[str] = Field(default=None, max_length=1000)
    dependencies: Optional[List[str]] = None
    estimated_hours: Optional[int] = Field(default=None, ge=1, le=500)
    actual_hours: Optional[int] = Field(default=None, ge=0)
    test_coverage: Optional[float] = Field(default=None, ge=0, le=100)


class ComponentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    angular_path: str
    react_path: Optional[str] = None
    complexity: Literal['low', 'medium', 'high', 'critical']
    status: Literal['pending', 'in_progress', 'migrated', 'testing', 'verified']
    phase_id: Optional[str] = None
    phase_name: Optional[str] = None
    description: Optional[str] = None
    dependencies: List[str]
    estimated_hours: Optional[int] = None
    actual_hours: Optional[int] = None
    test_coverage: Optional[float] = None
    open_issues_count: int
    created_at: datetime
    updated_at: datetime


class ComponentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ComponentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Issue Schemas
class IssueCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=5000)
    severity: Literal['p0', 'p1', 'p2', 'p3']
    component_id: Optional[str] = None
    phase_id: Optional[str] = None
    assignee: Optional[str] = Field(default=None, max_length=100)
    root_cause: Optional[str] = Field(default=None, max_length=2000)


class IssueUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=5000)
    severity: Optional[Literal['p0', 'p1', 'p2', 'p3']] = None
    status: Optional[Literal['open', 'in_progress', 'resolved', 'closed', 'wont_fix']] = None
    component_id: Optional[str] = None
    phase_id: Optional[str] = None
    assignee: Optional[str] = Field(default=None, max_length=100)
    root_cause: Optional[str] = Field(default=None, max_length=2000)
    resolution: Optional[str] = Field(default=None, max_length=2000)
    resolved_at: Optional[datetime] = None


class IssueResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    issue_number: str
    title: str
    description: Optional[str] = None
    severity: Literal['p0', 'p1', 'p2', 'p3']
    status: Literal['open', 'in_progress', 'resolved', 'closed', 'wont_fix']
    component_id: Optional[str] = None
    component_name: Optional[str] = None
    phase_id: Optional[str] = None
    phase_name: Optional[str] = None
    assignee: Optional[str] = None
    root_cause: Optional[str] = None
    resolution: Optional[str] = None
    resolved_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class IssueListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[IssueResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schema
class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_components: int
    migrated_components: int
    in_progress_components: int
    pending_components: int
    overall_progress_percent: float
    total_phases: int
    completed_phases: int
    current_phase_name: Optional[str] = None
    current_phase_progress: Optional[int] = None
    open_issues_count: int
    p0_issues_count: int
    p1_issues_count: int
    total_estimated_hours: int
    total_actual_hours: int
    average_test_coverage: Optional[float] = None