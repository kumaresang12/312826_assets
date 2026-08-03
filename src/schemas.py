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
    phase_number: int = Field(..., ge=1, le=10)
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=1000)
    start_month: int = Field(..., ge=1, le=24)
    end_month: int = Field(..., ge=1, le=24)
    status: Literal["not_started", "in_progress", "completed", "blocked"] = "not_started"
    progress_percent: int = Field(default=0, ge=0, le=100)
    objectives: Optional[str] = Field(default=None, max_length=2000)


class PhaseCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    phase_number: int = Field(..., ge=1, le=10)
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=1000)
    start_month: int = Field(..., ge=1, le=24)
    end_month: int = Field(..., ge=1, le=24)
    status: Literal["not_started", "in_progress", "completed", "blocked"] = "not_started"
    progress_percent: int = Field(default=0, ge=0, le=100)
    objectives: Optional[str] = Field(default=None, max_length=2000)


class PhaseUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=1000)
    start_month: Optional[int] = Field(default=None, ge=1, le=24)
    end_month: Optional[int] = Field(default=None, ge=1, le=24)
    status: Optional[Literal["not_started", "in_progress", "completed", "blocked"]] = None
    progress_percent: Optional[int] = Field(default=None, ge=0, le=100)
    objectives: Optional[str] = Field(default=None, max_length=2000)


class PhaseResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    phase_number: int
    name: str
    description: Optional[str] = None
    start_month: int
    end_month: int
    status: Literal["not_started", "in_progress", "completed", "blocked"]
    progress_percent: int
    objectives: Optional[str] = None
    task_count: int
    created_at: datetime
    updated_at: datetime


# Task Schemas
class TaskCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    phase_id: str
    status: Literal["todo", "in_progress", "review", "completed", "blocked"] = "todo"
    priority: Literal["low", "medium", "high", "critical"] = "medium"
    assignee: Optional[str] = Field(default=None, max_length=100)
    due_date: Optional[date] = None
    estimated_hours: Optional[float] = Field(default=None, ge=0)
    actual_hours: Optional[float] = Field(default=None, ge=0)
    tags: Optional[str] = Field(default=None, max_length=500)


class TaskUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    phase_id: Optional[str] = None
    status: Optional[Literal["todo", "in_progress", "review", "completed", "blocked"]] = None
    priority: Optional[Literal["low", "medium", "high", "critical"]] = None
    assignee: Optional[str] = Field(default=None, max_length=100)
    due_date: Optional[date] = None
    estimated_hours: Optional[float] = Field(default=None, ge=0)
    actual_hours: Optional[float] = Field(default=None, ge=0)
    tags: Optional[str] = Field(default=None, max_length=500)


class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_number: str
    title: str
    description: Optional[str] = None
    phase_id: str
    phase_name: str
    status: Literal["todo", "in_progress", "review", "completed", "blocked"]
    priority: Literal["low", "medium", "high", "critical"]
    assignee: Optional[str] = None
    due_date: Optional[date] = None
    estimated_hours: Optional[float] = None
    actual_hours: Optional[float] = None
    tags: Optional[str] = None
    is_overdue: bool
    created_at: datetime
    updated_at: datetime


class TaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Risk Schemas
class RiskCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    type: Literal["risk", "assumption", "issue", "dependency"]
    severity: Literal["low", "medium", "high", "critical"]
    status: Literal["open", "mitigated", "closed", "accepted"] = "open"
    owner: Optional[str] = Field(default=None, max_length=100)
    mitigation_plan: Optional[str] = Field(default=None, max_length=2000)
    impact: Optional[str] = Field(default=None, max_length=1000)


class RiskUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    type: Optional[Literal["risk", "assumption", "issue", "dependency"]] = None
    severity: Optional[Literal["low", "medium", "high", "critical"]] = None
    status: Optional[Literal["open", "mitigated", "closed", "accepted"]] = None
    owner: Optional[str] = Field(default=None, max_length=100)
    mitigation_plan: Optional[str] = Field(default=None, max_length=2000)
    impact: Optional[str] = Field(default=None, max_length=1000)


class RiskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    risk_number: str
    title: str
    description: Optional[str] = None
    type: Literal["risk", "assumption", "issue", "dependency"]
    severity: Literal["low", "medium", "high", "critical"]
    status: Literal["open", "mitigated", "closed", "accepted"]
    owner: Optional[str] = None
    mitigation_plan: Optional[str] = None
    impact: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class RiskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[RiskResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schema
class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_phases: int
    completed_phases: int
    overall_progress_percent: int
    total_tasks: int
    tasks_completed: int
    tasks_in_progress: int
    tasks_blocked: int
    tasks_overdue: int
    open_risks: int
    critical_risks: int
    current_phase_name: Optional[str] = None
    current_phase_progress: Optional[int] = None