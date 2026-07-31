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
    name: str = Field(..., max_length=150)
    description: Optional[str] = Field(default=None, max_length=1000)
    wave: int = Field(..., ge=1, le=5)
    tech_lead: Optional[str] = Field(default=None, max_length=100)
    target_bundle_size_kb: Optional[int] = Field(default=None, ge=1)
    target_lighthouse_score: Optional[int] = Field(default=None, ge=0, le=100)


class ApplicationCreate(ApplicationBase):
    pass


class ApplicationUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=150)
    description: Optional[str] = Field(default=None, max_length=1000)
    wave: Optional[int] = Field(default=None, ge=1, le=5)
    status: Optional[Literal['not_started', 'in_progress', 'testing', 'deployed', 'completed']] = None
    tech_lead: Optional[str] = Field(default=None, max_length=100)
    progress_percent: Optional[int] = Field(default=None, ge=0, le=100)
    target_bundle_size_kb: Optional[int] = Field(default=None, ge=1)
    target_lighthouse_score: Optional[int] = Field(default=None, ge=0, le=100)
    current_bundle_size_kb: Optional[int] = Field(default=None, ge=0)
    current_lighthouse_score: Optional[int] = Field(default=None, ge=0, le=100)
    rollout_percentage: Optional[int] = Field(default=None, ge=0, le=100)


class ApplicationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    wave: int
    status: Literal['not_started', 'in_progress', 'testing', 'deployed', 'completed']
    tech_lead: Optional[str] = None
    progress_percent: int
    target_bundle_size_kb: Optional[int] = None
    target_lighthouse_score: Optional[int] = None
    current_bundle_size_kb: Optional[int] = None
    current_lighthouse_score: Optional[int] = None
    rollout_percentage: int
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
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    priority: Optional[Literal['low', 'medium', 'high', 'critical']] = Field(default='medium')
    assignee: Optional[str] = Field(default=None, max_length=100)
    due_date: Optional[date] = None


class TaskCreate(TaskBase):
    application_id: str


class TaskUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    status: Optional[Literal['pending', 'in_progress', 'blocked', 'completed', 'cancelled']] = None
    priority: Optional[Literal['low', 'medium', 'high', 'critical']] = None
    assignee: Optional[str] = Field(default=None, max_length=100)
    due_date: Optional[date] = None
    notes: Optional[str] = Field(default=None, max_length=2000)


class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_number: str
    application_id: str
    application_name: str
    title: str
    description: Optional[str] = None
    status: Literal['pending', 'in_progress', 'blocked', 'completed', 'cancelled']
    priority: Literal['low', 'medium', 'high', 'critical']
    assignee: Optional[str] = None
    due_date: Optional[date] = None
    is_overdue: bool
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class TaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# TestResult Schemas
class TestResultCreate(BaseModel):
    application_id: str
    test_type: Literal['unit', 'integration', 'e2e', 'performance', 'accessibility']
    status: Literal['passed', 'failed', 'skipped']
    total_tests: int = Field(..., ge=0)
    passed_tests: int = Field(..., ge=0)
    failed_tests: int = Field(..., ge=0)
    skipped_tests: int = Field(default=0, ge=0)
    coverage_percent: Optional[float] = Field(default=None, ge=0, le=100)
    execution_time_seconds: Optional[int] = Field(default=None, ge=0)
    notes: Optional[str] = Field(default=None, max_length=1000)


class TestResultResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    application_id: str
    application_name: str
    test_type: Literal['unit', 'integration', 'e2e', 'performance', 'accessibility']
    status: Literal['passed', 'failed', 'skipped']
    total_tests: int
    passed_tests: int
    failed_tests: int
    skipped_tests: int
    coverage_percent: Optional[float] = None
    execution_time_seconds: Optional[int] = None
    notes: Optional[str] = None
    executed_at: datetime
    created_at: datetime


class TestResultListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TestResultResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class ApplicationsByStatus(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    not_started: int = 0
    in_progress: int = 0
    testing: int = 0
    deployed: int = 0
    completed: int = 0


class TasksByStatus(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    pending: int = 0
    in_progress: int = 0
    blocked: int = 0
    completed: int = 0
    cancelled: int = 0


class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_applications: int
    applications_by_status: ApplicationsByStatus
    total_tasks: int
    tasks_by_status: TasksByStatus
    overdue_tasks: int
    average_progress_percent: float
    recent_test_pass_rate: Optional[float] = None