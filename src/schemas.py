"""Pydantic schemas for request/response validation."""
from datetime import datetime, date
from typing import Optional, List, Any, Literal
from pydantic import BaseModel, Field, ConfigDict, EmailStr


# Error Response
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
    phase: Literal["phase_1", "phase_2", "phase_3", "phase_4"]
    status: Literal["not_started", "in_progress", "testing", "completed", "rolled_back"] = "not_started"
    progress: int = Field(default=0, ge=0, le=100)
    assigned_to_id: Optional[str] = None
    target_date: Optional[date] = None


class ModuleCreate(ModuleBase):
    pass


class ModuleUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    phase: Optional[Literal["phase_1", "phase_2", "phase_3", "phase_4"]] = None
    status: Optional[Literal["not_started", "in_progress", "testing", "completed", "rolled_back"]] = None
    progress: Optional[int] = Field(default=None, ge=0, le=100)
    assigned_to_id: Optional[str] = None
    target_date: Optional[date] = None


class ModuleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    phase: Literal["phase_1", "phase_2", "phase_3", "phase_4"]
    status: Literal["not_started", "in_progress", "testing", "completed", "rolled_back"]
    progress: int
    assigned_to_id: Optional[str] = None
    assigned_to_name: Optional[str] = None
    target_date: Optional[date] = None
    created_at: datetime
    updated_at: datetime


class ModuleListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ModuleResponse]
    total: int
    page: int
    page_size: int


# Issue Schemas
class IssueBase(BaseModel):
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    severity: Literal["low", "medium", "high", "critical"]
    status: Literal["open", "in_progress", "resolved", "closed"] = "open"
    module_id: str
    assigned_to_id: Optional[str] = None
    resolution_notes: Optional[str] = Field(default=None, max_length=1000)


class IssueCreate(IssueBase):
    pass


class IssueUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    severity: Optional[Literal["low", "medium", "high", "critical"]] = None
    status: Optional[Literal["open", "in_progress", "resolved", "closed"]] = None
    assigned_to_id: Optional[str] = None
    resolution_notes: Optional[str] = Field(default=None, max_length=1000)


class IssueResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    issue_number: str
    title: str
    description: Optional[str] = None
    severity: Literal["low", "medium", "high", "critical"]
    status: Literal["open", "in_progress", "resolved", "closed"]
    module_id: str
    module_name: Optional[str] = None
    assigned_to_id: Optional[str] = None
    assigned_to_name: Optional[str] = None
    resolution_notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class IssueListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[IssueResponse]
    total: int
    page: int
    page_size: int


# TeamMember Schemas
class TeamMemberBase(BaseModel):
    name: str = Field(..., max_length=100)
    email: str = Field(..., max_length=150)
    role: Literal["senior_developer", "mid_developer", "junior_developer", "qa_engineer", "devops_engineer", "product_owner"]
    is_active: bool = True


class TeamMemberCreate(TeamMemberBase):
    pass


class TeamMemberUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    email: Optional[str] = Field(default=None, max_length=150)
    role: Optional[Literal["senior_developer", "mid_developer", "junior_developer", "qa_engineer", "devops_engineer", "product_owner"]] = None
    is_active: Optional[bool] = None


class TeamMemberResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    role: Literal["senior_developer", "mid_developer", "junior_developer", "qa_engineer", "devops_engineer", "product_owner"]
    is_active: bool
    created_at: datetime
    updated_at: datetime


class TeamMemberListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TeamMemberResponse]
    total: int
    page: int
    page_size: int


# Dashboard Schemas
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_modules: int
    modules_completed: int
    modules_in_progress: int
    overall_progress: int
    open_issues: int
    critical_issues: int
    team_size: int
    phase_1_progress: int
    phase_2_progress: int
    phase_3_progress: int
    phase_4_progress: int


# Health Check
class HealthResponse(BaseModel):
    status: str