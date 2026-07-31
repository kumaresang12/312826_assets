"""Pydantic schemas for request/response validation."""
from datetime import datetime, date
from typing import Optional, Literal, Any
from pydantic import BaseModel, ConfigDict, Field, field_validator, EmailStr
import re


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Component Schemas
class ComponentBase(BaseModel):
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    component_type: Literal["utility", "leaf", "container", "feature", "root"]
    wave: int = Field(..., ge=0, le=5)
    status: Literal["not_started", "in_progress", "testing", "completed", "blocked"] = "not_started"
    priority: int = Field(default=3, ge=1, le=5)
    angular_path: str = Field(..., max_length=255)
    react_path: Optional[str] = Field(default=None, max_length=255)
    estimated_hours: float = Field(..., ge=0)
    actual_hours: Optional[float] = Field(default=None, ge=0)
    assigned_to_id: Optional[str] = None
    notes: Optional[str] = Field(default=None, max_length=1000)


class ComponentCreate(ComponentBase):
    pass


class ComponentUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    component_type: Optional[Literal["utility", "leaf", "container", "feature", "root"]] = None
    wave: Optional[int] = Field(default=None, ge=0, le=5)
    status: Optional[Literal["not_started", "in_progress", "testing", "completed", "blocked"]] = None
    priority: Optional[int] = Field(default=None, ge=1, le=5)
    angular_path: Optional[str] = Field(default=None, max_length=255)
    react_path: Optional[str] = Field(default=None, max_length=255)
    estimated_hours: Optional[float] = Field(default=None, ge=0)
    actual_hours: Optional[float] = Field(default=None, ge=0)
    assigned_to_id: Optional[str] = None
    notes: Optional[str] = Field(default=None, max_length=1000)


class ComponentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    component_type: Literal["utility", "leaf", "container", "feature", "root"]
    wave: int
    status: Literal["not_started", "in_progress", "testing", "completed", "blocked"]
    priority: int
    angular_path: str
    react_path: Optional[str] = None
    estimated_hours: float
    actual_hours: Optional[float] = None
    assigned_to_id: Optional[str] = None
    assigned_to_name: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ComponentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[ComponentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Team Member Schemas
class TeamMemberBase(BaseModel):
    name: str = Field(..., max_length=100)
    email: str = Field(..., max_length=255)
    role: Literal["lead", "senior_developer", "mid_developer", "qa_engineer", "devops"]
    proficiency_score: float = Field(default=4.5, ge=1, le=10)
    training_hours_completed: int = Field(default=0, ge=0)
    is_active: bool = True

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: str) -> str:
        email_pattern = r"^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$"
        if not re.match(email_pattern, v):
            raise ValueError("Invalid email format")
        return v


class TeamMemberCreate(TeamMemberBase):
    pass


class TeamMemberUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    email: Optional[str] = Field(default=None, max_length=255)
    role: Optional[Literal["lead", "senior_developer", "mid_developer", "qa_engineer", "devops"]] = None
    proficiency_score: Optional[float] = Field(default=None, ge=1, le=10)
    training_hours_completed: Optional[int] = Field(default=None, ge=0)
    is_active: Optional[bool] = None

    @field_validator("email")
    @classmethod
    def validate_email(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return v
        email_pattern = r"^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$"
        if not re.match(email_pattern, v):
            raise ValueError("Invalid email format")
        return v


class TeamMemberResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    role: Literal["lead", "senior_developer", "mid_developer", "qa_engineer", "devops"]
    proficiency_score: float
    training_hours_completed: int
    is_active: bool
    assigned_components_count: int = 0
    created_at: datetime
    updated_at: datetime


class TeamMemberListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[TeamMemberResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Migration Task Schemas
class MigrationTaskBase(BaseModel):
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    component_id: str
    assignee_id: Optional[str] = None
    status: Literal["pending", "in_progress", "review", "completed", "blocked"] = "pending"
    priority: Literal["low", "medium", "high", "critical"] = "medium"
    due_date: Optional[date] = None
    estimated_hours: Optional[float] = Field(default=None, ge=0)
    actual_hours: Optional[float] = Field(default=None, ge=0)


class MigrationTaskCreate(MigrationTaskBase):
    pass


class MigrationTaskUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    component_id: Optional[str] = None
    assignee_id: Optional[str] = None
    status: Optional[Literal["pending", "in_progress", "review", "completed", "blocked"]] = None
    priority: Optional[Literal["low", "medium", "high", "critical"]] = None
    due_date: Optional[date] = None
    estimated_hours: Optional[float] = Field(default=None, ge=0)
    actual_hours: Optional[float] = Field(default=None, ge=0)


class MigrationTaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_number: str
    title: str
    description: Optional[str] = None
    component_id: str
    component_name: str
    assignee_id: Optional[str] = None
    assignee_name: Optional[str] = None
    status: Literal["pending", "in_progress", "review", "completed", "blocked"]
    priority: Literal["low", "medium", "high", "critical"]
    due_date: Optional[date] = None
    is_overdue: bool = False
    estimated_hours: Optional[float] = None
    actual_hours: Optional[float] = None
    created_at: datetime
    updated_at: datetime


class MigrationTaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[MigrationTaskResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class ComponentsByStatus(BaseModel):
    not_started: int = 0
    in_progress: int = 0
    testing: int = 0
    completed: int = 0
    blocked: int = 0


class ComponentsByWave(BaseModel):
    wave_0: int = 0
    wave_1: int = 0
    wave_2: int = 0
    wave_3: int = 0
    wave_4: int = 0
    wave_5: int = 0


class TasksByStatus(BaseModel):
    pending: int = 0
    in_progress: int = 0
    review: int = 0
    completed: int = 0
    blocked: int = 0


class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_components: int
    components_by_status: ComponentsByStatus
    components_by_wave: ComponentsByWave
    completion_percentage: float
    total_tasks: int
    tasks_by_status: TasksByStatus
    overdue_tasks_count: int
    team_members_count: int
    average_proficiency_score: float