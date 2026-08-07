from datetime import datetime, date
from typing import Optional, List, Any
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import Literal


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Onboarding Schemas
class OnboardingBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    employee_name: str = Field(..., max_length=200)
    employee_email: str = Field(..., max_length=255)
    department: str = Field(..., max_length=100)
    job_title: str = Field(..., max_length=200)
    job_family: Optional[str] = Field(default=None, max_length=100)
    start_date: date
    location: str = Field(..., max_length=200)
    manager_name: str = Field(..., max_length=200)
    manager_email: str = Field(..., max_length=255)
    notes: Optional[str] = Field(default=None, max_length=2000)


class OnboardingCreate(OnboardingBase):
    pass


class OnboardingUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    department: Optional[str] = Field(default=None, max_length=100)
    job_title: Optional[str] = Field(default=None, max_length=200)
    job_family: Optional[str] = Field(default=None, max_length=100)
    start_date: Optional[date] = None
    location: Optional[str] = Field(default=None, max_length=200)
    manager_name: Optional[str] = Field(default=None, max_length=200)
    manager_email: Optional[str] = Field(default=None, max_length=255)
    status: Optional[Literal["pending", "in_progress", "completed", "blocked"]] = None
    notes: Optional[str] = Field(default=None, max_length=2000)


class OnboardingResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    onboarding_number: str
    employee_name: str
    employee_email: str
    department: str
    job_title: str
    job_family: Optional[str] = None
    start_date: date
    location: str
    manager_name: str
    manager_email: str
    status: Literal["pending", "in_progress", "completed", "blocked"]
    progress_percent: int = 0
    tasks_total: int = 0
    tasks_completed: int = 0
    exceptions_count: int = 0
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class OnboardingListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[OnboardingResponse]
    total: int
    page: int
    page_size: int


# Task Schemas
class TaskBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(..., max_length=300)
    description: Optional[str] = Field(default=None, max_length=2000)
    owner_type: Literal["HR", "IT", "Facilities", "Compliance", "Manager"]
    assignee_name: Optional[str] = Field(default=None, max_length=200)
    assignee_email: Optional[str] = Field(default=None, max_length=255)
    priority: Literal["low", "medium", "high", "critical"] = "medium"
    due_date: date
    is_blocking: bool = False


class TaskCreate(TaskBase):
    onboarding_id: str
    depends_on_task_id: Optional[str] = None


class TaskUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, max_length=300)
    description: Optional[str] = Field(default=None, max_length=2000)
    owner_type: Optional[Literal["HR", "IT", "Facilities", "Compliance", "Manager"]] = None
    assignee_name: Optional[str] = Field(default=None, max_length=200)
    assignee_email: Optional[str] = Field(default=None, max_length=255)
    priority: Optional[Literal["low", "medium", "high", "critical"]] = None
    status: Optional[Literal["pending", "in_progress", "completed", "blocked", "skipped"]] = None
    due_date: Optional[date] = None
    is_blocking: Optional[bool] = None


class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    onboarding_id: str
    employee_name: Optional[str] = None
    title: str
    description: Optional[str] = None
    owner_type: Literal["HR", "IT", "Facilities", "Compliance", "Manager"]
    assignee_name: Optional[str] = None
    assignee_email: Optional[str] = None
    priority: Literal["low", "medium", "high", "critical"]
    status: Literal["pending", "in_progress", "completed", "blocked", "skipped"]
    due_date: date
    is_overdue: bool = False
    depends_on_task_id: Optional[str] = None
    is_blocking: bool
    completed_at: Optional[datetime] = None
    completion_notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class TaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskResponse]
    total: int
    page: int
    page_size: int


class TaskCompleteRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    completion_notes: Optional[str] = Field(default=None, max_length=1000)


# Exception Schemas
class ExceptionBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(..., max_length=300)
    description: Optional[str] = Field(default=None, max_length=2000)
    category: Literal["background_check", "document", "compliance", "access", "equipment"]
    severity: Literal["P1", "P2", "P3", "P4", "P5"]
    assigned_to_name: Optional[str] = Field(default=None, max_length=200)
    assigned_to_email: Optional[str] = Field(default=None, max_length=255)


class ExceptionCreate(ExceptionBase):
    onboarding_id: str
    task_id: Optional[str] = None


class ExceptionUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, max_length=300)
    description: Optional[str] = Field(default=None, max_length=2000)
    category: Optional[Literal["background_check", "document", "compliance", "access", "equipment"]] = None
    severity: Optional[Literal["P1", "P2", "P3", "P4", "P5"]] = None
    status: Optional[Literal["open", "investigating", "resolved", "escalated"]] = None
    assigned_to_name: Optional[str] = Field(default=None, max_length=200)
    assigned_to_email: Optional[str] = Field(default=None, max_length=255)


class ExceptionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    exception_number: str
    onboarding_id: str
    employee_name: Optional[str] = None
    task_id: Optional[str] = None
    title: str
    description: Optional[str] = None
    category: Literal["background_check", "document", "compliance", "access", "equipment"]
    severity: Literal["P1", "P2", "P3", "P4", "P5"]
    status: Literal["open", "investigating", "resolved", "escalated"]
    assigned_to_name: Optional[str] = None
    assigned_to_email: Optional[str] = None
    resolution_notes: Optional[str] = None
    escalation_reason: Optional[str] = None
    escalated_to: Optional[str] = None
    resolved_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class ExceptionListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ExceptionResponse]
    total: int
    page: int
    page_size: int


class ExceptionResolveRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    resolution_notes: str = Field(..., max_length=2000)


class ExceptionEscalateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    escalation_reason: str = Field(..., max_length=1000)
    escalate_to: Optional[str] = Field(default=None, max_length=200)


# Dashboard Stats
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_onboardings: int
    pending_onboardings: int
    in_progress_onboardings: int
    completed_onboardings: int
    blocked_onboardings: int
    total_tasks: int
    pending_tasks: int
    overdue_tasks: int
    open_exceptions: int
    p1_exceptions: int
    p2_exceptions: int
    upcoming_start_dates: int