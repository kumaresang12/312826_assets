"""Pydantic schemas for request/response validation."""
from datetime import datetime
from typing import Optional, List, Any, Literal
from pydantic import BaseModel, ConfigDict, Field, EmailStr


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Component Schemas
class ComponentBase(BaseModel):
    name: str = Field(max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    angular_path: str = Field(max_length=500)
    react_path: Optional[str] = Field(default=None, max_length=500)
    complexity: Literal["simple", "medium", "complex", "very_complex", "critical"]
    status: Literal["pending", "in_progress", "testing", "completed", "blocked"] = "pending"
    phase: int = Field(ge=1, le=5)
    assignee_id: Optional[str] = None
    test_coverage: Optional[int] = Field(default=None, ge=0, le=100)
    notes: Optional[str] = Field(default=None, max_length=2000)


class ComponentCreate(BaseModel):
    name: str = Field(max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    angular_path: str = Field(max_length=500)
    react_path: Optional[str] = Field(default=None, max_length=500)
    complexity: Literal["simple", "medium", "complex", "very_complex", "critical"]
    status: Literal["pending", "in_progress", "testing", "completed", "blocked"] = "pending"
    phase: int = Field(ge=1, le=5)
    assignee_id: Optional[str] = None
    test_coverage: Optional[int] = Field(default=None, ge=0, le=100)
    notes: Optional[str] = Field(default=None, max_length=2000)


class ComponentUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    angular_path: Optional[str] = Field(default=None, max_length=500)
    react_path: Optional[str] = Field(default=None, max_length=500)
    complexity: Optional[Literal["simple", "medium", "complex", "very_complex", "critical"]] = None
    status: Optional[Literal["pending", "in_progress", "testing", "completed", "blocked"]] = None
    phase: Optional[int] = Field(default=None, ge=1, le=5)
    assignee_id: Optional[str] = None
    test_coverage: Optional[int] = Field(default=None, ge=0, le=100)
    notes: Optional[str] = Field(default=None, max_length=2000)


class ComponentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    angular_path: str
    react_path: Optional[str] = None
    complexity: Literal["simple", "medium", "complex", "very_complex", "critical"]
    status: Literal["pending", "in_progress", "testing", "completed", "blocked"]
    phase: int
    assignee_id: Optional[str] = None
    assignee_name: Optional[str] = None
    test_coverage: Optional[int] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ComponentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ComponentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# TeamMember Schemas
class TeamMemberBase(BaseModel):
    name: str = Field(max_length=200)
    email: str = Field(max_length=255)
    role: Literal["senior_engineer", "mid_level_engineer", "qa_engineer", "devops_engineer"]
    react_proficiency: int = Field(default=1, ge=1, le=5)
    is_active: bool = True


class TeamMemberCreate(BaseModel):
    name: str = Field(max_length=200)
    email: str = Field(max_length=255)
    role: Literal["senior_engineer", "mid_level_engineer", "qa_engineer", "devops_engineer"]
    react_proficiency: int = Field(default=1, ge=1, le=5)
    is_active: bool = True


class TeamMemberUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    email: Optional[str] = Field(default=None, max_length=255)
    role: Optional[Literal["senior_engineer", "mid_level_engineer", "qa_engineer", "devops_engineer"]] = None
    react_proficiency: Optional[int] = Field(default=None, ge=1, le=5)
    is_active: Optional[bool] = None


class TeamMemberResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    role: Literal["senior_engineer", "mid_level_engineer", "qa_engineer", "devops_engineer"]
    react_proficiency: int
    is_active: bool
    assigned_components_count: int = 0
    created_at: datetime
    updated_at: datetime


class TeamMemberListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TeamMemberResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# MigrationIssue Schemas
class MigrationIssueBase(BaseModel):
    title: str = Field(max_length=300)
    description: Optional[str] = Field(default=None, max_length=3000)
    severity: Literal["low", "medium", "high", "critical"]
    status: Literal["open", "in_progress", "resolved", "closed"] = "open"
    component_id: Optional[str] = None
    resolution: Optional[str] = Field(default=None, max_length=2000)


class MigrationIssueCreate(BaseModel):
    title: str = Field(max_length=300)
    description: Optional[str] = Field(default=None, max_length=3000)
    severity: Literal["low", "medium", "high", "critical"]
    status: Literal["open", "in_progress", "resolved", "closed"] = "open"
    component_id: Optional[str] = None
    resolution: Optional[str] = Field(default=None, max_length=2000)


class MigrationIssueUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=300)
    description: Optional[str] = Field(default=None, max_length=3000)
    severity: Optional[Literal["low", "medium", "high", "critical"]] = None
    status: Optional[Literal["open", "in_progress", "resolved", "closed"]] = None
    component_id: Optional[str] = None
    resolution: Optional[str] = Field(default=None, max_length=2000)


class MigrationIssueResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    issue_number: str
    title: str
    description: Optional[str] = None
    severity: Literal["low", "medium", "high", "critical"]
    status: Literal["open", "in_progress", "resolved", "closed"]
    component_id: Optional[str] = None
    component_name: Optional[str] = None
    resolution: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class MigrationIssueListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MigrationIssueResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Stats Schema
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_components: int
    completed_components: int
    in_progress_components: int
    blocked_components: int
    pending_components: int
    testing_components: int
    average_test_coverage: float
    open_issues: int
    critical_issues: int
    team_size: int
    completion_percentage: float