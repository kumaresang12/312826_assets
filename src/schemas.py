from datetime import datetime
from typing import Optional, Literal
from pydantic import BaseModel, ConfigDict, Field


# Module schemas
class ModuleBase(BaseModel):
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    phase: int = Field(..., ge=0, le=4)
    status: Literal["not_started", "in_progress", "testing", "completed", "rolled_back"]
    progress_percent: int = Field(default=0, ge=0, le=100)
    rollout_percent: int = Field(default=0, ge=0, le=100)
    target_start_week: Optional[int] = Field(default=None, ge=1, le=42)
    target_end_week: Optional[int] = Field(default=None, ge=1, le=42)
    assigned_member_id: Optional[str] = None
    test_coverage_percent: int = Field(default=0, ge=0, le=100)
    bundle_size_kb: Optional[int] = Field(default=None, ge=0)
    lighthouse_score: Optional[int] = Field(default=None, ge=0, le=100)


class ModuleCreate(BaseModel):
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    phase: int = Field(..., ge=0, le=4)
    status: Literal["not_started", "in_progress", "testing", "completed", "rolled_back"]
    progress_percent: int = Field(default=0, ge=0, le=100)
    rollout_percent: int = Field(default=0, ge=0, le=100)
    target_start_week: Optional[int] = Field(default=None, ge=1, le=42)
    target_end_week: Optional[int] = Field(default=None, ge=1, le=42)
    assigned_member_id: Optional[str] = None
    test_coverage_percent: int = Field(default=0, ge=0, le=100)
    bundle_size_kb: Optional[int] = Field(default=None, ge=0)
    lighthouse_score: Optional[int] = Field(default=None, ge=0, le=100)


class ModuleUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    phase: Optional[int] = Field(default=None, ge=0, le=4)
    status: Optional[Literal["not_started", "in_progress", "testing", "completed", "rolled_back"]] = None
    progress_percent: Optional[int] = Field(default=None, ge=0, le=100)
    rollout_percent: Optional[int] = Field(default=None, ge=0, le=100)
    target_start_week: Optional[int] = Field(default=None, ge=1, le=42)
    target_end_week: Optional[int] = Field(default=None, ge=1, le=42)
    assigned_member_id: Optional[str] = None
    test_coverage_percent: Optional[int] = Field(default=None, ge=0, le=100)
    bundle_size_kb: Optional[int] = Field(default=None, ge=0)
    lighthouse_score: Optional[int] = Field(default=None, ge=0, le=100)


class ModuleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    phase: int
    status: Literal["not_started", "in_progress", "testing", "completed", "rolled_back"]
    progress_percent: int
    rollout_percent: int
    target_start_week: Optional[int] = None
    target_end_week: Optional[int] = None
    assigned_member_id: Optional[str] = None
    assigned_member_name: Optional[str] = None
    test_coverage_percent: int
    bundle_size_kb: Optional[int] = None
    lighthouse_score: Optional[int] = None
    created_at: datetime
    updated_at: datetime


# TeamMember schemas
class TeamMemberBase(BaseModel):
    name: str = Field(..., max_length=100)
    email: str = Field(..., max_length=150)
    role: Literal["architect", "senior_engineer", "mid_engineer", "junior_engineer", "qa_engineer"]
    skill_level: Literal["angular_only", "learning_react", "react_proficient", "react_expert"]
    allocation_percent: int = Field(default=40, ge=0, le=100)
    pair_programming_hours_week: float = Field(default=6.0, ge=0, le=40)
    training_completed: bool = False
    notes: Optional[str] = Field(default=None, max_length=1000)


class TeamMemberCreate(BaseModel):
    name: str = Field(..., max_length=100)
    email: str = Field(..., max_length=150)
    role: Literal["architect", "senior_engineer", "mid_engineer", "junior_engineer", "qa_engineer"]
    skill_level: Literal["angular_only", "learning_react", "react_proficient", "react_expert"]
    allocation_percent: int = Field(default=40, ge=0, le=100)
    pair_programming_hours_week: float = Field(default=6.0, ge=0, le=40)
    training_completed: bool = False
    notes: Optional[str] = Field(default=None, max_length=1000)


class TeamMemberUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    email: Optional[str] = Field(default=None, max_length=150)
    role: Optional[Literal["architect", "senior_engineer", "mid_engineer", "junior_engineer", "qa_engineer"]] = None
    skill_level: Optional[Literal["angular_only", "learning_react", "react_proficient", "react_expert"]] = None
    allocation_percent: Optional[int] = Field(default=None, ge=0, le=100)
    pair_programming_hours_week: Optional[float] = Field(default=None, ge=0, le=40)
    training_completed: Optional[bool] = None
    notes: Optional[str] = Field(default=None, max_length=1000)


class TeamMemberResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    role: Literal["architect", "senior_engineer", "mid_engineer", "junior_engineer", "qa_engineer"]
    skill_level: Literal["angular_only", "learning_react", "react_proficient", "react_expert"]
    allocation_percent: int
    pair_programming_hours_week: float
    training_completed: bool
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


# Risk schemas
class RiskBase(BaseModel):
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    severity: Literal["low", "medium", "high", "critical"]
    status: Literal["identified", "mitigating", "resolved", "accepted"]
    mitigation_plan: Optional[str] = Field(default=None, max_length=2000)
    module_id: Optional[str] = None
    owner_member_id: Optional[str] = None


class RiskCreate(BaseModel):
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    severity: Literal["low", "medium", "high", "critical"]
    status: Literal["identified", "mitigating", "resolved", "accepted"]
    mitigation_plan: Optional[str] = Field(default=None, max_length=2000)
    module_id: Optional[str] = None
    owner_member_id: Optional[str] = None


class RiskUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    severity: Optional[Literal["low", "medium", "high", "critical"]] = None
    status: Optional[Literal["identified", "mitigating", "resolved", "accepted"]] = None
    mitigation_plan: Optional[str] = Field(default=None, max_length=2000)
    module_id: Optional[str] = None
    owner_member_id: Optional[str] = None


class RiskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    description: Optional[str] = None
    severity: Literal["low", "medium", "high", "critical"]
    status: Literal["identified", "mitigating", "resolved", "accepted"]
    mitigation_plan: Optional[str] = None
    module_id: Optional[str] = None
    module_name: Optional[str] = None
    owner_member_id: Optional[str] = None
    owner_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime


# Pagination schemas
class PaginatedModulesResponse(BaseModel):
    items: list[ModuleResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedTeamMembersResponse(BaseModel):
    items: list[TeamMemberResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedRisksResponse(BaseModel):
    items: list[RiskResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard schema
class DashboardSummary(BaseModel):
    total_modules: int
    modules_completed: int
    modules_in_progress: int
    modules_not_started: int
    overall_progress_percent: int
    current_phase: int
    total_team_members: int
    team_trained_count: int
    average_test_coverage: int
    open_risks_count: int
    critical_risks_count: int


# Error schema
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None