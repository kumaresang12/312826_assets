"""Pydantic schemas for request/response validation."""
from datetime import datetime, date
from typing import Optional, List, Any, Literal
from pydantic import BaseModel, ConfigDict, Field, EmailStr, field_validator


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Module Schemas
class ModuleBase(BaseModel):
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    phase: Literal["foundation", "core_features", "advanced_features", "optimization"]
    priority: Literal["critical", "high", "medium", "low"]
    estimated_hours: Optional[int] = Field(default=None, ge=1, le=1000)
    target_start_date: Optional[date] = None
    target_end_date: Optional[date] = None


class ModuleCreate(ModuleBase):
    pass


class ModuleUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    phase: Optional[Literal["foundation", "core_features", "advanced_features", "optimization"]] = None
    status: Optional[Literal["not_started", "in_progress", "testing", "completed", "blocked"]] = None
    priority: Optional[Literal["critical", "high", "medium", "low"]] = None
    progress: Optional[int] = Field(default=None, ge=0, le=100)
    estimated_hours: Optional[int] = Field(default=None, ge=1, le=1000)
    actual_hours: Optional[int] = Field(default=None, ge=0)
    target_start_date: Optional[date] = None
    target_end_date: Optional[date] = None
    notes: Optional[str] = Field(default=None, max_length=5000)


class ModuleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    phase: Literal["foundation", "core_features", "advanced_features", "optimization"]
    status: Literal["not_started", "in_progress", "testing", "completed", "blocked"]
    priority: Literal["critical", "high", "medium", "low"]
    progress: int
    estimated_hours: Optional[int] = None
    actual_hours: int
    target_start_date: Optional[date] = None
    target_end_date: Optional[date] = None
    notes: Optional[str] = None
    task_count: int
    created_at: datetime
    updated_at: datetime


class ModuleListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ModuleResponse]
    total: int
    page: int
    page_size: int


# Team Member Schemas
class TeamMemberBase(BaseModel):
    name: str = Field(..., max_length=200)
    email: str = Field(..., max_length=255)
    role: Literal["program_manager", "tech_lead", "frontend_developer", "qa_engineer", "devops_engineer", "business_analyst"]
    allocation: int = Field(default=100, ge=0, le=100)
    skills: Optional[str] = Field(default=None, max_length=1000)

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: str) -> str:
        if "@" not in v or "." not in v.split("@")[-1]:
            raise ValueError("Invalid email format")
        return v.lower()


class TeamMemberCreate(TeamMemberBase):
    pass


class TeamMemberUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    email: Optional[str] = Field(default=None, max_length=255)
    role: Optional[Literal["program_manager", "tech_lead", "frontend_developer", "qa_engineer", "devops_engineer", "business_analyst"]] = None
    allocation: Optional[int] = Field(default=None, ge=0, le=100)
    availability: Optional[Literal["available", "partially_available", "unavailable"]] = None
    skills: Optional[str] = Field(default=None, max_length=1000)

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return v
        if "@" not in v or "." not in v.split("@")[-1]:
            raise ValueError("Invalid email format")
        return v.lower()


class TeamMemberResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    role: Literal["program_manager", "tech_lead", "frontend_developer", "qa_engineer", "devops_engineer", "business_analyst"]
    allocation: int
    availability: Literal["available", "partially_available", "unavailable"]
    skills: Optional[str] = None
    assigned_task_count: int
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
    title: str = Field(..., max_length=300)
    description: Optional[str] = Field(default=None, max_length=5000)
    module_id: str
    assignee_id: Optional[str] = None
    priority: Literal["critical", "high", "medium", "low"] = "medium"
    estimated_hours: Optional[int] = Field(default=None, ge=1, le=200)
    due_date: Optional[date] = None


class TaskCreate(TaskBase):
    pass


class TaskUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=300)
    description: Optional[str] = Field(default=None, max_length=5000)
    module_id: Optional[str] = None
    assignee_id: Optional[str] = None
    status: Optional[Literal["todo", "in_progress", "in_review", "completed", "blocked"]] = None
    priority: Optional[Literal["critical", "high", "medium", "low"]] = None
    estimated_hours: Optional[int] = Field(default=None, ge=1, le=200)
    actual_hours: Optional[int] = Field(default=None, ge=0)
    due_date: Optional[date] = None
    completed_at: Optional[datetime] = None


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
    status: Literal["todo", "in_progress", "in_review", "completed", "blocked"]
    priority: Literal["critical", "high", "medium", "low"]
    estimated_hours: Optional[int] = None
    actual_hours: int
    due_date: Optional[date] = None
    is_overdue: bool
    completed_at: Optional[datetime] = None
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
    total_tasks: int
    completed_tasks: int
    overdue_tasks: int
    total_team_members: int
    available_team_members: int
    overall_progress: int
    total_estimated_hours: int
    total_actual_hours: int


# Health Check Schema
class HealthResponse(BaseModel):
    status: str