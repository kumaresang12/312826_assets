from datetime import datetime, date
from typing import Optional, Literal, Any
from pydantic import BaseModel, ConfigDict, Field, field_validator
import re


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Migration Task Schemas
class MigrationTaskBase(BaseModel):
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    component_name: str = Field(..., max_length=100)
    phase: Literal["phase_1", "phase_2", "phase_3", "phase_4"]
    priority: Literal["critical", "high", "medium", "low"]


class MigrationTaskCreate(MigrationTaskBase):
    status: Literal["not_started", "in_progress", "testing", "completed", "blocked"] = "not_started"
    estimated_hours: Optional[float] = Field(default=None, ge=0)
    due_date: Optional[date] = None
    assignee_id: Optional[str] = None


class MigrationTaskUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    component_name: Optional[str] = Field(default=None, max_length=100)
    phase: Optional[Literal["phase_1", "phase_2", "phase_3", "phase_4"]] = None
    priority: Optional[Literal["critical", "high", "medium", "low"]] = None
    status: Optional[Literal["not_started", "in_progress", "testing", "completed", "blocked"]] = None
    estimated_hours: Optional[float] = Field(default=None, ge=0)
    actual_hours: Optional[float] = Field(default=None, ge=0)
    due_date: Optional[date] = None
    assignee_id: Optional[str] = None


class MigrationTaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_number: str
    name: str
    description: Optional[str] = None
    component_name: str
    phase: Literal["phase_1", "phase_2", "phase_3", "phase_4"]
    priority: Literal["critical", "high", "medium", "low"]
    status: Literal["not_started", "in_progress", "testing", "completed", "blocked"]
    estimated_hours: Optional[float] = None
    actual_hours: Optional[float] = None
    due_date: Optional[date] = None
    is_overdue: bool
    assignee_id: Optional[str] = None
    assignee_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class MigrationTaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[MigrationTaskResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Team Member Schemas
class TeamMemberBase(BaseModel):
    name: str = Field(..., max_length=100)
    email: str = Field(..., max_length=150)
    role: Literal["architect", "frontend_engineer", "qa_engineer", "devops_engineer", "design_consultant", "backend_support"]
    fte_allocation: float = Field(..., ge=0.1, le=1.0)
    skills: Optional[str] = Field(default=None, max_length=500)

    @field_validator('email')
    @classmethod
    def validate_email(cls, v: str) -> str:
        email_pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
        if not re.match(email_pattern, v):
            raise ValueError('Invalid email format')
        return v


class TeamMemberCreate(TeamMemberBase):
    pass


class TeamMemberUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    email: Optional[str] = Field(default=None, max_length=150)
    role: Optional[Literal["architect", "frontend_engineer", "qa_engineer", "devops_engineer", "design_consultant", "backend_support"]] = None
    fte_allocation: Optional[float] = Field(default=None, ge=0.1, le=1.0)
    skills: Optional[str] = Field(default=None, max_length=500)

    @field_validator('email')
    @classmethod
    def validate_email(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return v
        email_pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
        if not re.match(email_pattern, v):
            raise ValueError('Invalid email format')
        return v


class TeamMemberResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    role: Literal["architect", "frontend_engineer", "qa_engineer", "devops_engineer", "design_consultant", "backend_support"]
    fte_allocation: float
    skills: Optional[str] = None
    assigned_task_count: int
    created_at: datetime
    updated_at: datetime


class TeamMemberListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[TeamMemberResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Quality Metric Schemas
class QualityMetricBase(BaseModel):
    phase: Literal["phase_1", "phase_2", "phase_3", "phase_4"]
    metric_type: Literal["test_coverage", "bundle_size", "load_time", "lighthouse_score"]
    value: float
    target_value: float
    notes: Optional[str] = Field(default=None, max_length=500)


class QualityMetricCreate(QualityMetricBase):
    pass


class QualityMetricResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    phase: Literal["phase_1", "phase_2", "phase_3", "phase_4"]
    metric_type: Literal["test_coverage", "bundle_size", "load_time", "lighthouse_score"]
    value: float
    target_value: float
    is_target_met: bool
    notes: Optional[str] = None
    recorded_at: datetime
    created_at: datetime
    updated_at: datetime


class QualityMetricListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[QualityMetricResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Summary Schemas
class TasksByPhase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    phase_1: int = 0
    phase_2: int = 0
    phase_3: int = 0
    phase_4: int = 0


class LatestMetrics(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    test_coverage: Optional[float] = None
    bundle_size: Optional[float] = None
    load_time: Optional[float] = None
    lighthouse_score: Optional[float] = None


class DashboardSummaryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_tasks: int
    completed_tasks: int
    in_progress_tasks: int
    blocked_tasks: int
    overdue_tasks: int
    completion_percentage: float
    total_team_members: int
    total_fte: float
    tasks_by_phase: TasksByPhase
    latest_metrics: LatestMetrics