from datetime import datetime, date
from typing import Optional, Literal, Any
from pydantic import BaseModel, ConfigDict, Field, EmailStr


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Module Schemas
class ModuleBase(BaseModel):
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    phase: Literal["phase_1", "phase_2", "phase_3", "phase_4"]
    status: Literal["not_started", "in_progress", "testing", "completed", "blocked"] = "not_started"
    risk_level: Literal["low", "medium", "high"]
    progress_percent: int = Field(default=0, ge=0, le=100)
    target_date: Optional[date] = None
    assigned_member_id: Optional[str] = None
    notes: Optional[str] = Field(default=None, max_length=2000)


class ModuleCreate(BaseModel):
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    phase: Literal["phase_1", "phase_2", "phase_3", "phase_4"]
    status: Literal["not_started", "in_progress", "testing", "completed", "blocked"] = "not_started"
    risk_level: Literal["low", "medium", "high"]
    progress_percent: int = Field(default=0, ge=0, le=100)
    target_date: Optional[date] = None
    assigned_member_id: Optional[str] = None
    notes: Optional[str] = Field(default=None, max_length=2000)


class ModuleUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    phase: Optional[Literal["phase_1", "phase_2", "phase_3", "phase_4"]] = None
    status: Optional[Literal["not_started", "in_progress", "testing", "completed", "blocked"]] = None
    risk_level: Optional[Literal["low", "medium", "high"]] = None
    progress_percent: Optional[int] = Field(default=None, ge=0, le=100)
    target_date: Optional[date] = None
    assigned_member_id: Optional[str] = None
    notes: Optional[str] = Field(default=None, max_length=2000)


class ModuleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    name: str
    description: Optional[str] = None
    phase: Literal["phase_1", "phase_2", "phase_3", "phase_4"]
    status: Literal["not_started", "in_progress", "testing", "completed", "blocked"]
    risk_level: Literal["low", "medium", "high"]
    progress_percent: int
    target_date: Optional[date] = None
    assigned_member_id: Optional[str] = None
    assigned_member_name: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ModuleListResponse(BaseModel):
    items: list[ModuleResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Team Member Schemas
class TeamMemberBase(BaseModel):
    name: str = Field(..., max_length=200)
    email: str = Field(..., max_length=255)
    role: Literal["engineer", "senior_engineer", "tech_lead", "contractor", "architect"]
    availability: Literal["available", "partially_available", "unavailable"] = "available"
    skills: Optional[str] = Field(default=None, max_length=500)
    react_proficiency: Literal["beginner", "intermediate", "advanced", "expert"] = "beginner"
    training_completed: bool = False


class TeamMemberCreate(BaseModel):
    name: str = Field(..., max_length=200)
    email: str = Field(..., max_length=255)
    role: Literal["engineer", "senior_engineer", "tech_lead", "contractor", "architect"]
    availability: Literal["available", "partially_available", "unavailable"] = "available"
    skills: Optional[str] = Field(default=None, max_length=500)
    react_proficiency: Literal["beginner", "intermediate", "advanced", "expert"] = "beginner"
    training_completed: bool = False


class TeamMemberUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    email: Optional[str] = Field(default=None, max_length=255)
    role: Optional[Literal["engineer", "senior_engineer", "tech_lead", "contractor", "architect"]] = None
    availability: Optional[Literal["available", "partially_available", "unavailable"]] = None
    skills: Optional[str] = Field(default=None, max_length=500)
    react_proficiency: Optional[Literal["beginner", "intermediate", "advanced", "expert"]] = None
    training_completed: Optional[bool] = None


class TeamMemberResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    name: str
    email: str
    role: Literal["engineer", "senior_engineer", "tech_lead", "contractor", "architect"]
    availability: Literal["available", "partially_available", "unavailable"]
    skills: Optional[str] = None
    react_proficiency: Literal["beginner", "intermediate", "advanced", "expert"]
    training_completed: bool
    assigned_modules_count: int = 0
    created_at: datetime
    updated_at: datetime


class TeamMemberListResponse(BaseModel):
    items: list[TeamMemberResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Risk Schemas
class RiskBase(BaseModel):
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    severity: Literal["low", "medium", "high", "critical"]
    status: Literal["identified", "mitigating", "resolved", "accepted"] = "identified"
    probability: int = Field(..., ge=1, le=5)
    impact: int = Field(..., ge=1, le=5)
    mitigation_strategy: Optional[str] = Field(default=None, max_length=2000)
    owner_id: Optional[str] = None


class RiskCreate(BaseModel):
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    severity: Literal["low", "medium", "high", "critical"]
    status: Literal["identified", "mitigating", "resolved", "accepted"] = "identified"
    probability: int = Field(..., ge=1, le=5)
    impact: int = Field(..., ge=1, le=5)
    mitigation_strategy: Optional[str] = Field(default=None, max_length=2000)
    owner_id: Optional[str] = None


class RiskUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    severity: Optional[Literal["low", "medium", "high", "critical"]] = None
    status: Optional[Literal["identified", "mitigating", "resolved", "accepted"]] = None
    probability: Optional[int] = Field(default=None, ge=1, le=5)
    impact: Optional[int] = Field(default=None, ge=1, le=5)
    mitigation_strategy: Optional[str] = Field(default=None, max_length=2000)
    owner_id: Optional[str] = None


class RiskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    title: str
    description: Optional[str] = None
    severity: Literal["low", "medium", "high", "critical"]
    status: Literal["identified", "mitigating", "resolved", "accepted"]
    probability: int
    impact: int
    risk_score: int
    mitigation_strategy: Optional[str] = None
    owner_id: Optional[str] = None
    owner_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class RiskListResponse(BaseModel):
    items: list[RiskResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class ModulesByPhase(BaseModel):
    phase_1: int = 0
    phase_2: int = 0
    phase_3: int = 0
    phase_4: int = 0


class DashboardSummary(BaseModel):
    total_modules: int
    modules_completed: int
    modules_in_progress: int
    modules_blocked: int
    overall_progress_percent: int
    total_team_members: int
    available_members: int
    training_completed_count: int
    active_risks: int
    critical_risks: int
    modules_by_phase: ModulesByPhase