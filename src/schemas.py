from datetime import datetime, date
from typing import Optional, Literal, Any
from pydantic import BaseModel, ConfigDict, Field, EmailStr


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Migration Task Schemas
class MigrationTaskBase(BaseModel):
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(None, max_length=2000)
    component_name: str = Field(..., max_length=100)
    phase: Literal["foundation", "critical_path", "core_features", "advanced_features", "stabilization"]
    priority: Literal["p0", "p1", "p2", "p3"]


class MigrationTaskCreate(MigrationTaskBase):
    status: Literal["not_started", "in_progress", "blocked", "completed"] = "not_started"
    assignee_id: Optional[str] = None
    estimated_hours: Optional[float] = Field(None, ge=0)
    due_date: Optional[date] = None
    blockers: Optional[str] = Field(None, max_length=1000)


class MigrationTaskUpdate(BaseModel):
    title: Optional[str] = Field(None, max_length=200)
    description: Optional[str] = Field(None, max_length=2000)
    component_name: Optional[str] = Field(None, max_length=100)
    phase: Optional[Literal["foundation", "critical_path", "core_features", "advanced_features", "stabilization"]] = None
    status: Optional[Literal["not_started", "in_progress", "blocked", "completed"]] = None
    priority: Optional[Literal["p0", "p1", "p2", "p3"]] = None
    assignee_id: Optional[str] = None
    estimated_hours: Optional[float] = Field(None, ge=0)
    actual_hours: Optional[float] = Field(None, ge=0)
    due_date: Optional[date] = None
    blockers: Optional[str] = Field(None, max_length=1000)


class MigrationTaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    task_number: str
    title: str
    description: Optional[str] = None
    component_name: str
    phase: Literal["foundation", "critical_path", "core_features", "advanced_features", "stabilization"]
    status: Literal["not_started", "in_progress", "blocked", "completed"]
    priority: Literal["p0", "p1", "p2", "p3"]
    assignee_id: Optional[str] = None
    assignee_name: Optional[str] = None
    estimated_hours: Optional[float] = None
    actual_hours: Optional[float] = None
    due_date: Optional[date] = None
    is_overdue: bool = False
    blockers: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class MigrationTaskListResponse(BaseModel):
    items: list[MigrationTaskResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Team Member Schemas
class TeamMemberBase(BaseModel):
    name: str = Field(..., max_length=100)
    email: str = Field(..., max_length=150)
    role: Literal["senior_developer", "mid_developer", "junior_developer", "qa_lead", "consultant"]


class TeamMemberCreate(TeamMemberBase):
    allocation_percentage: int = Field(100, ge=0, le=100)
    start_week: int = Field(..., ge=1, le=26)
    end_week: Optional[int] = Field(None, ge=1, le=26)


class TeamMemberUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    email: Optional[str] = Field(None, max_length=150)
    role: Optional[Literal["senior_developer", "mid_developer", "junior_developer", "qa_lead", "consultant"]] = None
    allocation_percentage: Optional[int] = Field(None, ge=0, le=100)
    start_week: Optional[int] = Field(None, ge=1, le=26)
    end_week: Optional[int] = Field(None, ge=1, le=26)


class TeamMemberResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    name: str
    email: str
    role: Literal["senior_developer", "mid_developer", "junior_developer", "qa_lead", "consultant"]
    allocation_percentage: int
    start_week: int
    end_week: Optional[int] = None
    assigned_tasks_count: int = 0
    created_at: datetime
    updated_at: datetime


class TeamMemberListResponse(BaseModel):
    items: list[TeamMemberResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Quality Metric Schemas
class QualityMetricBase(BaseModel):
    metric_type: Literal["test_coverage", "lighthouse_score", "bundle_size", "load_time", "error_rate", "uptime"]
    current_value: float
    target_value: float


class QualityMetricCreate(QualityMetricBase):
    unit: Optional[str] = Field(None, max_length=20)
    notes: Optional[str] = Field(None, max_length=500)


class QualityMetricResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    metric_type: Literal["test_coverage", "lighthouse_score", "bundle_size", "load_time", "error_rate", "uptime"]
    current_value: float
    target_value: float
    unit: Optional[str] = None
    status: Literal["passing", "warning", "failing"]
    notes: Optional[str] = None
    recorded_at: datetime
    created_at: datetime
    updated_at: datetime


class QualityMetricListResponse(BaseModel):
    items: list[QualityMetricResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Summary
class DashboardSummary(BaseModel):
    total_tasks: int
    tasks_completed: int
    tasks_in_progress: int
    tasks_blocked: int
    tasks_not_started: int
    completion_percentage: float
    tasks_by_phase: dict[str, int]
    team_members_count: int
    overdue_tasks_count: int
    quality_metrics_passing: int
    quality_metrics_failing: int