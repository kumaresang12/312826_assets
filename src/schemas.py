from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict, EmailStr


# Error Response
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
    description: Optional[str] = Field(default=None, max_length=1000)
    start_date: date
    end_date: date
    budget: float = Field(..., ge=0)
    status: Literal["not_started", "in_progress", "completed", "blocked"] = "not_started"
    progress_percent: int = Field(default=0, ge=0, le=100)


class PhaseCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=1000)
    start_date: date
    end_date: date
    budget: float = Field(..., ge=0)
    status: Literal["not_started", "in_progress", "completed", "blocked"] = "not_started"
    progress_percent: int = Field(default=0, ge=0, le=100)


class PhaseUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=1000)
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    budget: Optional[float] = Field(default=None, ge=0)
    status: Optional[Literal["not_started", "in_progress", "completed", "blocked"]] = None
    progress_percent: Optional[int] = Field(default=None, ge=0, le=100)


class PhaseResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    start_date: date
    end_date: date
    budget: float
    status: Literal["not_started", "in_progress", "completed", "blocked"]
    progress_percent: int
    created_at: datetime
    updated_at: datetime


# Milestone Schemas
class MilestoneCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    phase_id: str
    due_date: date
    priority: Literal["low", "medium", "high", "critical"]
    status: Literal["pending", "in_progress", "completed", "at_risk"] = "pending"
    assignee_id: Optional[str] = None
    acceptance_criteria: Optional[str] = Field(default=None, max_length=2000)


class MilestoneUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    phase_id: Optional[str] = None
    due_date: Optional[date] = None
    priority: Optional[Literal["low", "medium", "high", "critical"]] = None
    status: Optional[Literal["pending", "in_progress", "completed", "at_risk"]] = None
    assignee_id: Optional[str] = None
    acceptance_criteria: Optional[str] = Field(default=None, max_length=2000)


class MilestoneResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    description: Optional[str] = None
    phase_id: str
    phase_name: str
    due_date: date
    priority: Literal["low", "medium", "high", "critical"]
    status: Literal["pending", "in_progress", "completed", "at_risk"]
    assignee_id: Optional[str] = None
    assignee_name: Optional[str] = None
    acceptance_criteria: Optional[str] = None
    is_overdue: bool
    created_at: datetime
    updated_at: datetime


class MilestoneListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MilestoneResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# TeamMember Schemas
class TeamMemberCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    email: str = Field(..., max_length=200)
    role: Literal["react_engineer", "angular_engineer", "qa_engineer", "devops_engineer", "ux_designer", "tech_lead"]
    certification_status: Literal["not_started", "in_progress", "certified"] = "not_started"
    skills: Optional[str] = Field(default=None, max_length=500)


class TeamMemberUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    email: Optional[str] = Field(default=None, max_length=200)
    role: Optional[Literal["react_engineer", "angular_engineer", "qa_engineer", "devops_engineer", "ux_designer", "tech_lead"]] = None
    certification_status: Optional[Literal["not_started", "in_progress", "certified"]] = None
    skills: Optional[str] = Field(default=None, max_length=500)


class TeamMemberResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    role: Literal["react_engineer", "angular_engineer", "qa_engineer", "devops_engineer", "ux_designer", "tech_lead"]
    certification_status: Literal["not_started", "in_progress", "certified"]
    skills: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class TeamMemberListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TeamMemberResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Summary
class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_phases: int
    phases_completed: int
    phases_in_progress: int
    total_milestones: int
    milestones_completed: int
    milestones_at_risk: int
    milestones_overdue: int
    total_team_members: int
    certified_members: int
    total_budget: float
    overall_progress_percent: int