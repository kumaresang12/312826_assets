"""Pydantic schemas for request/response validation."""
from datetime import datetime
from typing import Optional, Literal, Any
from pydantic import BaseModel, ConfigDict, Field, EmailStr


# Enum types
ComponentStatus = Literal["pending", "in_progress", "testing", "migrated", "decommissioned"]
MigrationWave = Literal["foundation", "coexistence", "acceleration", "completion"]
TrafficCategory = Literal["critical_path", "high_traffic", "medium_traffic", "low_traffic"]
TeamRole = Literal["developer", "tech_lead", "qa_engineer", "devops_engineer"]
Proficiency = Literal["angular_only", "learning_react", "react_proficient", "react_expert"]
IssueSeverity = Literal["critical", "high", "medium", "low"]
IssueStatus = Literal["open", "in_progress", "resolved", "closed"]


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Component Schemas
class ComponentBase(BaseModel):
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    wave: MigrationWave
    category: TrafficCategory
    angular_path: Optional[str] = Field(default=None, max_length=500)
    react_path: Optional[str] = Field(default=None, max_length=500)
    test_coverage: Optional[float] = Field(default=0, ge=0, le=100)
    assigned_to_id: Optional[str] = None


class ComponentCreate(ComponentBase):
    pass


class ComponentUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    status: Optional[ComponentStatus] = None
    wave: Optional[MigrationWave] = None
    category: Optional[TrafficCategory] = None
    angular_path: Optional[str] = Field(default=None, max_length=500)
    react_path: Optional[str] = Field(default=None, max_length=500)
    test_coverage: Optional[float] = Field(default=None, ge=0, le=100)
    rollout_percentage: Optional[int] = Field(default=None, ge=0, le=100)
    assigned_to_id: Optional[str] = None


class ComponentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    name: str
    description: Optional[str] = None
    status: ComponentStatus
    wave: MigrationWave
    category: TrafficCategory
    angular_path: Optional[str] = None
    react_path: Optional[str] = None
    test_coverage: float
    rollout_percentage: int
    assigned_to_id: Optional[str] = None
    assigned_to_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ComponentListResponse(BaseModel):
    items: list[ComponentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Team Member Schemas
class TeamMemberBase(BaseModel):
    name: str = Field(..., max_length=200)
    email: EmailStr = Field(..., max_length=255)
    role: TeamRole


class TeamMemberCreate(TeamMemberBase):
    proficiency: Optional[Proficiency] = "angular_only"
    training_hours: Optional[int] = Field(default=0, ge=0)


class TeamMemberUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    email: Optional[EmailStr] = Field(default=None, max_length=255)
    role: Optional[TeamRole] = None
    proficiency: Optional[Proficiency] = None
    training_hours: Optional[int] = Field(default=None, ge=0)


class TeamMemberResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    name: str
    email: str
    role: TeamRole
    proficiency: Proficiency
    training_hours: int
    components_assigned: int
    created_at: datetime
    updated_at: datetime


class TeamMemberListResponse(BaseModel):
    items: list[TeamMemberResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Issue Schemas
class IssueBase(BaseModel):
    title: str = Field(..., max_length=300)
    description: Optional[str] = Field(default=None, max_length=5000)
    severity: IssueSeverity


class IssueCreate(IssueBase):
    component_id: Optional[str] = None
    assignee_id: Optional[str] = None


class IssueUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=300)
    description: Optional[str] = Field(default=None, max_length=5000)
    severity: Optional[IssueSeverity] = None
    status: Optional[IssueStatus] = None
    component_id: Optional[str] = None
    assignee_id: Optional[str] = None
    resolution_notes: Optional[str] = Field(default=None, max_length=2000)


class IssueResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    issue_number: str
    title: str
    description: Optional[str] = None
    severity: IssueSeverity
    status: IssueStatus
    component_id: Optional[str] = None
    component_name: Optional[str] = None
    assignee_id: Optional[str] = None
    assignee_name: Optional[str] = None
    resolution_notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class IssueListResponse(BaseModel):
    items: list[IssueResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Stats Schema
class ComponentsByWave(BaseModel):
    foundation: int = 0
    coexistence: int = 0
    acceleration: int = 0
    completion: int = 0


class ComponentsByStatus(BaseModel):
    pending: int = 0
    in_progress: int = 0
    testing: int = 0
    migrated: int = 0
    decommissioned: int = 0


class DashboardStats(BaseModel):
    total_components: int
    migrated_components: int
    in_progress_components: int
    pending_components: int
    migration_percentage: float
    average_test_coverage: float
    open_issues: int
    critical_issues: int
    team_size: int
    react_proficient_count: int
    average_training_hours: float
    components_by_wave: ComponentsByWave
    components_by_status: ComponentsByStatus