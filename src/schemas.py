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


# Component Schemas
class ComponentBase(BaseModel):
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    angular_path: str = Field(..., max_length=500)
    react_path: Optional[str] = Field(default=None, max_length=500)
    status: Literal["pending", "in_progress", "migrated", "testing", "completed"] = "pending"
    priority: Literal["P0", "P1", "P2", "P3"]
    phase: int = Field(..., ge=0, le=4)
    estimated_hours: float = Field(..., ge=0)
    actual_hours: Optional[float] = Field(default=None, ge=0)
    assigned_to_id: Optional[str] = None
    test_coverage: Optional[float] = Field(default=None, ge=0, le=100)
    lighthouse_score: Optional[int] = Field(default=None, ge=0, le=100)
    notes: Optional[str] = Field(default=None, max_length=2000)


class ComponentCreate(BaseModel):
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    angular_path: str = Field(..., max_length=500)
    react_path: Optional[str] = Field(default=None, max_length=500)
    status: Literal["pending", "in_progress", "migrated", "testing", "completed"] = "pending"
    priority: Literal["P0", "P1", "P2", "P3"]
    phase: int = Field(..., ge=0, le=4)
    estimated_hours: float = Field(..., ge=0)
    assigned_to_id: Optional[str] = None
    notes: Optional[str] = Field(default=None, max_length=2000)


class ComponentUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    angular_path: Optional[str] = Field(default=None, max_length=500)
    react_path: Optional[str] = Field(default=None, max_length=500)
    status: Optional[Literal["pending", "in_progress", "migrated", "testing", "completed"]] = None
    priority: Optional[Literal["P0", "P1", "P2", "P3"]] = None
    phase: Optional[int] = Field(default=None, ge=0, le=4)
    estimated_hours: Optional[float] = Field(default=None, ge=0)
    actual_hours: Optional[float] = Field(default=None, ge=0)
    assigned_to_id: Optional[str] = None
    test_coverage: Optional[float] = Field(default=None, ge=0, le=100)
    lighthouse_score: Optional[int] = Field(default=None, ge=0, le=100)
    notes: Optional[str] = Field(default=None, max_length=2000)


class ComponentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    angular_path: str
    react_path: Optional[str] = None
    status: Literal["pending", "in_progress", "migrated", "testing", "completed"]
    priority: Literal["P0", "P1", "P2", "P3"]
    phase: int
    estimated_hours: float
    actual_hours: Optional[float] = None
    assigned_to_id: Optional[str] = None
    assigned_to_name: Optional[str] = None
    test_coverage: Optional[float] = None
    lighthouse_score: Optional[int] = None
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


# Team Member Schemas
class TeamMemberBase(BaseModel):
    name: str = Field(..., max_length=200)
    email: str = Field(..., max_length=255)
    role: Literal["architect", "senior_developer", "mid_developer", "junior_developer", "qa_lead", "product_manager"]
    skill_level: float = Field(..., ge=0, le=10)
    fte_allocation: float = Field(..., ge=0, le=1)


class TeamMemberCreate(TeamMemberBase):
    pass


class TeamMemberUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    email: Optional[str] = Field(default=None, max_length=255)
    role: Optional[Literal["architect", "senior_developer", "mid_developer", "junior_developer", "qa_lead", "product_manager"]] = None
    skill_level: Optional[float] = Field(default=None, ge=0, le=10)
    fte_allocation: Optional[float] = Field(default=None, ge=0, le=1)


class TeamMemberResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    role: Literal["architect", "senior_developer", "mid_developer", "junior_developer", "qa_lead", "product_manager"]
    skill_level: float
    fte_allocation: float
    components_assigned: int
    components_completed: int
    created_at: datetime
    updated_at: datetime


class TeamMemberListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TeamMemberResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Phase Schemas
class PhaseBase(BaseModel):
    phase_number: int = Field(..., ge=0, le=4)
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    status: Literal["not_started", "in_progress", "completed", "blocked"] = "not_started"
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    budget_allocated: float = Field(..., ge=0)
    budget_spent: float = Field(default=0, ge=0)
    target_components: int = Field(..., ge=0)
    test_coverage: Optional[float] = Field(default=None, ge=0, le=100)
    lighthouse_score: Optional[int] = Field(default=None, ge=0, le=100)


class PhaseUpdate(BaseModel):
    status: Optional[Literal["not_started", "in_progress", "completed", "blocked"]] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    budget_spent: Optional[float] = Field(default=None, ge=0)
    test_coverage: Optional[float] = Field(default=None, ge=0, le=100)
    lighthouse_score: Optional[int] = Field(default=None, ge=0, le=100)


class PhaseResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    phase_number: int
    name: str
    description: Optional[str] = None
    status: Literal["not_started", "in_progress", "completed", "blocked"]
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    budget_allocated: float
    budget_spent: float
    target_components: int
    completed_components: int
    test_coverage: Optional[float] = None
    lighthouse_score: Optional[int] = None
    created_at: datetime
    updated_at: datetime


class PhaseListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[PhaseResponse]


# Dashboard Stats Schema
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_components: int
    completed_components: int
    in_progress_components: int
    pending_components: int
    completion_percentage: float
    current_phase: int
    total_budget: float
    budget_spent: float
    budget_remaining: float
    average_lighthouse_score: Optional[float] = None
    average_test_coverage: Optional[float] = None
    team_size: int
    average_skill_level: float
    components_by_status: dict[str, int]
    components_by_priority: dict[str, int]