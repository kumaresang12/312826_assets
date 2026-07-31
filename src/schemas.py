"""Pydantic schemas for request/response validation."""
from datetime import datetime, date
from typing import Optional, Literal, Any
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
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    angular_path: str = Field(max_length=500)
    react_path: Optional[str] = Field(default=None, max_length=500)
    phase: Literal["phase_1", "phase_2a", "phase_2b", "phase_2c", "phase_3a", "phase_3b"]
    complexity: Literal["low", "medium", "high", "critical"]
    story_points: int = Field(ge=1, le=100)
    assignee_id: Optional[str] = None
    due_date: Optional[date] = None
    notes: Optional[str] = Field(default=None, max_length=5000)


class ComponentCreate(ComponentBase):
    pass


class ComponentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    angular_path: Optional[str] = Field(default=None, max_length=500)
    react_path: Optional[str] = Field(default=None, max_length=500)
    phase: Optional[Literal["phase_1", "phase_2a", "phase_2b", "phase_2c", "phase_3a", "phase_3b"]] = None
    status: Optional[Literal["pending", "in_progress", "testing", "completed", "blocked"]] = None
    complexity: Optional[Literal["low", "medium", "high", "critical"]] = None
    story_points: Optional[int] = Field(default=None, ge=1, le=100)
    assignee_id: Optional[str] = None
    due_date: Optional[date] = None
    notes: Optional[str] = Field(default=None, max_length=5000)
    test_coverage: Optional[float] = Field(default=None, ge=0, le=100)


class ComponentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    angular_path: str
    react_path: Optional[str] = None
    phase: Literal["phase_1", "phase_2a", "phase_2b", "phase_2c", "phase_3a", "phase_3b"]
    status: Literal["pending", "in_progress", "testing", "completed", "blocked"]
    complexity: Literal["low", "medium", "high", "critical"]
    story_points: int
    assignee_id: Optional[str] = None
    assignee_name: Optional[str] = None
    due_date: Optional[date] = None
    notes: Optional[str] = None
    test_coverage: Optional[float] = None
    is_overdue: bool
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
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=200)
    email: str = Field(max_length=255)
    role: Literal["engineer", "contractor", "consultant", "lead"]
    react_experience: bool = False
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    skills: Optional[str] = Field(default=None, max_length=1000)


class TeamMemberCreate(TeamMemberBase):
    pass


class TeamMemberUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=200)
    email: Optional[str] = Field(default=None, max_length=255)
    role: Optional[Literal["engineer", "contractor", "consultant", "lead"]] = None
    react_experience: Optional[bool] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    skills: Optional[str] = Field(default=None, max_length=1000)


class TeamMemberResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    role: Literal["engineer", "contractor", "consultant", "lead"]
    react_experience: bool
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    skills: Optional[str] = None
    assigned_components_count: int
    completed_story_points: int
    created_at: datetime
    updated_at: datetime


class TeamMemberListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[TeamMemberResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Defect Schemas
class DefectBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(max_length=300)
    description: Optional[str] = Field(default=None, max_length=5000)
    severity: Literal["p0", "p1", "p2", "p3"]
    component_id: str
    assignee_id: Optional[str] = None
    steps_to_reproduce: Optional[str] = Field(default=None, max_length=5000)
    expected_behavior: Optional[str] = Field(default=None, max_length=2000)
    actual_behavior: Optional[str] = Field(default=None, max_length=2000)


class DefectCreate(DefectBase):
    pass


class DefectUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, max_length=300)
    description: Optional[str] = Field(default=None, max_length=5000)
    severity: Optional[Literal["p0", "p1", "p2", "p3"]] = None
    status: Optional[Literal["open", "investigating", "in_progress", "resolved", "closed"]] = None
    component_id: Optional[str] = None
    assignee_id: Optional[str] = None
    steps_to_reproduce: Optional[str] = Field(default=None, max_length=5000)
    expected_behavior: Optional[str] = Field(default=None, max_length=2000)
    actual_behavior: Optional[str] = Field(default=None, max_length=2000)
    resolution_notes: Optional[str] = Field(default=None, max_length=5000)


class DefectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    defect_number: str
    title: str
    description: Optional[str] = None
    severity: Literal["p0", "p1", "p2", "p3"]
    status: Literal["open", "investigating", "in_progress", "resolved", "closed"]
    component_id: str
    component_name: str
    assignee_id: Optional[str] = None
    assignee_name: Optional[str] = None
    steps_to_reproduce: Optional[str] = None
    expected_behavior: Optional[str] = None
    actual_behavior: Optional[str] = None
    resolution_notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class DefectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: list[DefectResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class ComponentsByStatus(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    pending: int = 0
    in_progress: int = 0
    testing: int = 0
    completed: int = 0
    blocked: int = 0


class ComponentsByPhase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    phase_1: int = 0
    phase_2a: int = 0
    phase_2b: int = 0
    phase_2c: int = 0
    phase_3a: int = 0
    phase_3b: int = 0


class DefectsBySeverity(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    p0: int = 0
    p1: int = 0
    p2: int = 0
    p3: int = 0


class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_components: int
    components_by_status: ComponentsByStatus
    components_by_phase: ComponentsByPhase
    total_story_points: int
    completed_story_points: int
    completion_percentage: float
    total_defects: int
    open_defects: int
    defects_by_severity: DefectsBySeverity
    team_members_count: int
    overdue_components_count: int
    average_test_coverage: Optional[float] = None