from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict, EmailStr


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Module Schemas
class ModuleBase(BaseModel):
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    phase: int = Field(..., ge=1, le=4)
    priority: int = Field(..., ge=1, le=10)
    start_week: int = Field(..., ge=1, le=26)
    end_week: int = Field(..., ge=1, le=26)
    status: Literal["not_started", "in_progress", "testing", "completed", "blocked"] = "not_started"
    progress: int = Field(default=0, ge=0, le=100)
    test_coverage: Optional[float] = Field(default=None, ge=0, le=100)
    notes: Optional[str] = Field(default=None, max_length=1000)


class ModuleCreate(BaseModel):
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    phase: int = Field(..., ge=1, le=4)
    priority: int = Field(..., ge=1, le=10)
    start_week: int = Field(..., ge=1, le=26)
    end_week: int = Field(..., ge=1, le=26)
    status: Literal["not_started", "in_progress", "testing", "completed", "blocked"] = "not_started"
    progress: int = Field(default=0, ge=0, le=100)
    test_coverage: Optional[float] = Field(default=None, ge=0, le=100)
    notes: Optional[str] = Field(default=None, max_length=1000)


class ModuleUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    phase: Optional[int] = Field(default=None, ge=1, le=4)
    priority: Optional[int] = Field(default=None, ge=1, le=10)
    start_week: Optional[int] = Field(default=None, ge=1, le=26)
    end_week: Optional[int] = Field(default=None, ge=1, le=26)
    status: Optional[Literal["not_started", "in_progress", "testing", "completed", "blocked"]] = None
    progress: Optional[int] = Field(default=None, ge=0, le=100)
    test_coverage: Optional[float] = Field(default=None, ge=0, le=100)
    notes: Optional[str] = Field(default=None, max_length=1000)


class ModuleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    phase: int
    priority: int
    start_week: int
    end_week: int
    status: Literal["not_started", "in_progress", "testing", "completed", "blocked"]
    progress: int
    test_coverage: Optional[float] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ModuleListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ModuleResponse]
    total: int
    page: int
    page_size: int


# TeamMember Schemas
class TeamMemberBase(BaseModel):
    name: str = Field(..., max_length=100)
    email: str = Field(..., max_length=255)
    role: Literal["architect", "tech_lead", "frontend_engineer", "qa_lead", "consultant"]
    availability: Literal["available", "busy", "on_leave"] = "available"
    skills: Optional[List[str]] = Field(default=None, max_length=10)
    allocation_percent: int = Field(default=100, ge=0, le=100)


class TeamMemberCreate(BaseModel):
    name: str = Field(..., max_length=100)
    email: str = Field(..., max_length=255)
    role: Literal["architect", "tech_lead", "frontend_engineer", "qa_lead", "consultant"]
    availability: Literal["available", "busy", "on_leave"] = "available"
    skills: Optional[List[str]] = Field(default=None)
    allocation_percent: int = Field(default=100, ge=0, le=100)


class TeamMemberUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    email: Optional[str] = Field(default=None, max_length=255)
    role: Optional[Literal["architect", "tech_lead", "frontend_engineer", "qa_lead", "consultant"]] = None
    availability: Optional[Literal["available", "busy", "on_leave"]] = None
    skills: Optional[List[str]] = Field(default=None)
    allocation_percent: Optional[int] = Field(default=None, ge=0, le=100)


class TeamMemberResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    role: Literal["architect", "tech_lead", "frontend_engineer", "qa_lead", "consultant"]
    availability: Literal["available", "busy", "on_leave"]
    skills: Optional[List[str]] = None
    allocation_percent: int
    created_at: datetime
    updated_at: datetime


class TeamMemberListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TeamMemberResponse]
    total: int
    page: int
    page_size: int


# Task Schemas
class TaskBase(BaseModel):
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    module_id: str
    assignee_id: Optional[str] = None
    status: Literal["todo", "in_progress", "review", "done", "blocked"] = "todo"
    priority: Literal["low", "medium", "high", "critical"] = "medium"
    due_date: Optional[date] = None
    estimated_hours: Optional[float] = Field(default=None, ge=0, le=999)


class TaskCreate(BaseModel):
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    module_id: str
    assignee_id: Optional[str] = None
    status: Literal["todo", "in_progress", "review", "done", "blocked"] = "todo"
    priority: Literal["low", "medium", "high", "critical"] = "medium"
    due_date: Optional[date] = None
    estimated_hours: Optional[float] = Field(default=None, ge=0, le=999)


class TaskUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    module_id: Optional[str] = None
    assignee_id: Optional[str] = None
    status: Optional[Literal["todo", "in_progress", "review", "done", "blocked"]] = None
    priority: Optional[Literal["low", "medium", "high", "critical"]] = None
    due_date: Optional[date] = None
    estimated_hours: Optional[float] = Field(default=None, ge=0, le=999)
    actual_hours: Optional[float] = Field(default=None, ge=0, le=999)


class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_number: str
    title: str
    description: Optional[str] = None
    module_id: str
    module_name: str
    assignee_id: Optional[str] = None
    assignee_name: Optional[str] = None
    status: Literal["todo", "in_progress", "review", "done", "blocked"]
    priority: Literal["low", "medium", "high", "critical"]
    due_date: Optional[date] = None
    is_overdue: bool
    estimated_hours: Optional[float] = None
    actual_hours: Optional[float] = None
    created_at: datetime
    updated_at: datetime


class TaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskResponse]
    total: int
    page: int
    page_size: int


# Dashboard Schemas
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_modules: int
    completed_modules: int
    in_progress_modules: int
    blocked_modules: int
    overall_progress: int
    total_tasks: int
    completed_tasks: int
    overdue_tasks: int
    team_members_count: int
    available_members: int
    current_week: int
    current_phase: int
    average_test_coverage: float