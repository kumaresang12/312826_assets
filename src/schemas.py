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


# Application Schemas
class ApplicationBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    wave: Literal["WAVE_0", "WAVE_1", "WAVE_2A", "WAVE_2B", "WAVE_3"]
    status: Literal["not_started", "in_progress", "completed", "blocked"] = "not_started"
    source_environment: str = Field(..., max_length=500)
    target_aws_services: str = Field(..., max_length=500)
    target_completion_date: Optional[date] = None
    owner: Optional[str] = Field(default=None, max_length=100)
    estimated_downtime_hours: Optional[float] = Field(default=None, ge=0)
    notes: Optional[str] = Field(default=None, max_length=2000)


class ApplicationCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    wave: Literal["WAVE_0", "WAVE_1", "WAVE_2A", "WAVE_2B", "WAVE_3"]
    status: Literal["not_started", "in_progress", "completed", "blocked"] = "not_started"
    source_environment: str = Field(..., max_length=500)
    target_aws_services: str = Field(..., max_length=500)
    target_completion_date: Optional[date] = None
    owner: Optional[str] = Field(default=None, max_length=100)
    estimated_downtime_hours: Optional[float] = Field(default=None, ge=0)
    notes: Optional[str] = Field(default=None, max_length=2000)


class ApplicationUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    wave: Optional[Literal["WAVE_0", "WAVE_1", "WAVE_2A", "WAVE_2B", "WAVE_3"]] = None
    status: Optional[Literal["not_started", "in_progress", "completed", "blocked"]] = None
    source_environment: Optional[str] = Field(default=None, max_length=500)
    target_aws_services: Optional[str] = Field(default=None, max_length=500)
    target_completion_date: Optional[date] = None
    owner: Optional[str] = Field(default=None, max_length=100)
    estimated_downtime_hours: Optional[float] = Field(default=None, ge=0)
    notes: Optional[str] = Field(default=None, max_length=2000)


class ApplicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    wave: Literal["WAVE_0", "WAVE_1", "WAVE_2A", "WAVE_2B", "WAVE_3"]
    status: Literal["not_started", "in_progress", "completed", "blocked"]
    source_environment: str
    target_aws_services: str
    target_completion_date: Optional[date] = None
    owner: Optional[str] = None
    estimated_downtime_hours: Optional[float] = None
    notes: Optional[str] = None
    task_count: int = 0
    completed_task_count: int = 0
    created_at: datetime
    updated_at: datetime


class ApplicationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ApplicationResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Task Schemas
class TaskBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(..., max_length=300)
    description: Optional[str] = Field(default=None, max_length=2000)
    application_id: str
    status: Literal["pending", "in_progress", "completed", "blocked"] = "pending"
    priority: Literal["low", "medium", "high", "critical"] = "medium"
    assignee: Optional[str] = Field(default=None, max_length=100)
    due_date: Optional[date] = None
    estimated_hours: Optional[float] = Field(default=None, ge=0)
    actual_hours: Optional[float] = Field(default=None, ge=0)


class TaskCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(..., max_length=300)
    description: Optional[str] = Field(default=None, max_length=2000)
    application_id: str
    status: Literal["pending", "in_progress", "completed", "blocked"] = "pending"
    priority: Literal["low", "medium", "high", "critical"] = "medium"
    assignee: Optional[str] = Field(default=None, max_length=100)
    due_date: Optional[date] = None
    estimated_hours: Optional[float] = Field(default=None, ge=0)
    actual_hours: Optional[float] = Field(default=None, ge=0)


class TaskUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, max_length=300)
    description: Optional[str] = Field(default=None, max_length=2000)
    application_id: Optional[str] = None
    status: Optional[Literal["pending", "in_progress", "completed", "blocked"]] = None
    priority: Optional[Literal["low", "medium", "high", "critical"]] = None
    assignee: Optional[str] = Field(default=None, max_length=100)
    due_date: Optional[date] = None
    estimated_hours: Optional[float] = Field(default=None, ge=0)
    actual_hours: Optional[float] = Field(default=None, ge=0)


class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    description: Optional[str] = None
    application_id: str
    application_name: Optional[str] = None
    status: Literal["pending", "in_progress", "completed", "blocked"]
    priority: Literal["low", "medium", "high", "critical"]
    assignee: Optional[str] = None
    due_date: Optional[date] = None
    estimated_hours: Optional[float] = None
    actual_hours: Optional[float] = None
    is_overdue: bool = False
    created_at: datetime
    updated_at: datetime


class TaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_applications: int
    completed_applications: int
    in_progress_applications: int
    blocked_applications: int
    total_tasks: int
    completed_tasks: int
    overdue_tasks: int
    overall_progress_percentage: float


class WaveProgress(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    wave: Literal["WAVE_0", "WAVE_1", "WAVE_2A", "WAVE_2B", "WAVE_3"]
    wave_label: str
    total_applications: int
    completed_applications: int
    progress_percentage: float