from datetime import datetime, date
from typing import Optional, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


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
    angular_path: str = Field(..., max_length=255)
    react_path: Optional[str] = Field(default=None, max_length=255)
    phase: int = Field(..., ge=0, le=4)
    priority: Literal["critical", "high", "medium", "low"]
    status: Literal["pending", "in_progress", "testing", "completed", "blocked"] = "pending"
    estimated_hours: Optional[float] = Field(default=None, ge=0)
    actual_hours: Optional[float] = Field(default=None, ge=0)
    assigned_to: Optional[str] = None
    due_date: Optional[date] = None
    test_coverage: Optional[float] = Field(default=None, ge=0, le=100)
    notes: Optional[str] = Field(default=None, max_length=1000)


class ComponentCreate(BaseModel):
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    angular_path: str = Field(..., max_length=255)
    react_path: Optional[str] = Field(default=None, max_length=255)
    phase: int = Field(..., ge=0, le=4)
    priority: Literal["critical", "high", "medium", "low"]
    status: Literal["pending", "in_progress", "testing", "completed", "blocked"] = "pending"
    estimated_hours: Optional[float] = Field(default=None, ge=0)
    actual_hours: Optional[float] = Field(default=None, ge=0)
    assigned_to: Optional[str] = None
    due_date: Optional[date] = None
    test_coverage: Optional[float] = Field(default=None, ge=0, le=100)
    notes: Optional[str] = Field(default=None, max_length=1000)


class ComponentUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    react_path: Optional[str] = Field(default=None, max_length=255)
    phase: Optional[int] = Field(default=None, ge=0, le=4)
    priority: Optional[Literal["critical", "high", "medium", "low"]] = None
    status: Optional[Literal["pending", "in_progress", "testing", "completed", "blocked"]] = None
    estimated_hours: Optional[float] = Field(default=None, ge=0)
    actual_hours: Optional[float] = Field(default=None, ge=0)
    assigned_to: Optional[str] = None
    due_date: Optional[date] = None
    test_coverage: Optional[float] = Field(default=None, ge=0, le=100)
    notes: Optional[str] = Field(default=None, max_length=1000)


class ComponentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    angular_path: str
    react_path: Optional[str] = None
    phase: int
    priority: Literal["critical", "high", "medium", "low"]
    status: Literal["pending", "in_progress", "testing", "completed", "blocked"]
    estimated_hours: Optional[float] = None
    actual_hours: Optional[float] = None
    assigned_to: Optional[str] = None
    assigned_to_name: Optional[str] = None
    due_date: Optional[date] = None
    test_coverage: Optional[float] = None
    notes: Optional[str] = None
    is_overdue: bool = False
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
    role: Literal["migration_lead", "senior_engineer", "mid_engineer", "junior_engineer", "devops_engineer", "qa_engineer"]
    allocation_percentage: int = Field(..., ge=0, le=100)
    skills: Optional[str] = Field(default=None, max_length=500)
    avatar_url: Optional[str] = Field(default=None, max_length=500)


class TeamMemberCreate(BaseModel):
    name: str = Field(..., max_length=100)
    email: str = Field(..., max_length=255)
    role: Literal["migration_lead", "senior_engineer", "mid_engineer", "junior_engineer", "devops_engineer", "qa_engineer"]
    allocation_percentage: int = Field(..., ge=0, le=100)
    skills: Optional[str] = Field(default=None, max_length=500)
    avatar_url: Optional[str] = Field(default=None, max_length=500)


class TeamMemberUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    email: Optional[str] = Field(default=None, max_length=255)
    role: Optional[Literal["migration_lead", "senior_engineer", "mid_engineer", "junior_engineer", "devops_engineer", "qa_engineer"]] = None
    allocation_percentage: Optional[int] = Field(default=None, ge=0, le=100)
    skills: Optional[str] = Field(default=None, max_length=500)
    avatar_url: Optional[str] = Field(default=None, max_length=500)


class TeamMemberResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    role: Literal["migration_lead", "senior_engineer", "mid_engineer", "junior_engineer", "devops_engineer", "qa_engineer"]
    allocation_percentage: int
    skills: Optional[str] = None
    avatar_url: Optional[str] = None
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


# Issue Schemas
class IssueBase(BaseModel):
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    severity: Literal["p0", "p1", "p2", "p3"]
    status: Literal["open", "investigating", "resolved", "closed"] = "open"
    component_id: Optional[str] = None
    assigned_to: Optional[str] = None
    resolution: Optional[str] = Field(default=None, max_length=1000)


class IssueCreate(BaseModel):
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    severity: Literal["p0", "p1", "p2", "p3"]
    status: Literal["open", "investigating", "resolved", "closed"] = "open"
    component_id: Optional[str] = None
    assigned_to: Optional[str] = None
    resolution: Optional[str] = Field(default=None, max_length=1000)


class IssueUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    severity: Optional[Literal["p0", "p1", "p2", "p3"]] = None
    status: Optional[Literal["open", "investigating", "resolved", "closed"]] = None
    component_id: Optional[str] = None
    assigned_to: Optional[str] = None
    resolution: Optional[str] = Field(default=None, max_length=1000)


class IssueResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    issue_number: str
    title: str
    description: Optional[str] = None
    severity: Literal["p0", "p1", "p2", "p3"]
    status: Literal["open", "investigating", "resolved", "closed"]
    component_id: Optional[str] = None
    component_name: Optional[str] = None
    assigned_to: Optional[str] = None
    assigned_to_name: Optional[str] = None
    resolution: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class IssueListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[IssueResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Summary Schema
class ComponentsByStatus(BaseModel):
    pending: int = 0
    in_progress: int = 0
    testing: int = 0
    completed: int = 0
    blocked: int = 0


class ComponentsByPhase(BaseModel):
    phase_0: int = 0
    phase_1: int = 0
    phase_2: int = 0
    phase_3: int = 0
    phase_4: int = 0


class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_components: int = 0
    components_by_status: ComponentsByStatus
    components_by_phase: ComponentsByPhase
    total_issues: int = 0
    open_issues: int = 0
    p0_p1_issues: int = 0
    team_members_count: int = 0
    average_test_coverage: float = 0.0
    overdue_components_count: int = 0
    total_estimated_hours: float = 0.0
    total_actual_hours: float = 0.0