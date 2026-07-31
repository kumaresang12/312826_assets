"""Pydantic schemas for request/response validation."""
from datetime import datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, ConfigDict, Field, field_validator, EmailStr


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
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    angular_path: str = Field(..., max_length=500)
    react_path: Optional[str] = Field(default=None, max_length=500)
    status: Literal["pending", "in_progress", "migrated", "verified"] = "pending"
    priority: Literal["critical", "high", "medium", "low"]
    phase: int = Field(..., ge=2, le=5)
    complexity_score: int = Field(..., ge=1, le=10)
    test_coverage: Optional[float] = Field(default=None, ge=0, le=100)
    assigned_to_id: Optional[str] = None
    notes: Optional[str] = Field(default=None, max_length=2000)


class ComponentCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    angular_path: str = Field(..., max_length=500)
    react_path: Optional[str] = Field(default=None, max_length=500)
    status: Literal["pending", "in_progress", "migrated", "verified"] = "pending"
    priority: Literal["critical", "high", "medium", "low"]
    phase: int = Field(..., ge=2, le=5)
    complexity_score: int = Field(..., ge=1, le=10)
    test_coverage: Optional[float] = Field(default=None, ge=0, le=100)
    assigned_to_id: Optional[str] = None
    notes: Optional[str] = Field(default=None, max_length=2000)


class ComponentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    angular_path: Optional[str] = Field(default=None, max_length=500)
    react_path: Optional[str] = Field(default=None, max_length=500)
    status: Optional[Literal["pending", "in_progress", "migrated", "verified"]] = None
    priority: Optional[Literal["critical", "high", "medium", "low"]] = None
    phase: Optional[int] = Field(default=None, ge=2, le=5)
    complexity_score: Optional[int] = Field(default=None, ge=1, le=10)
    test_coverage: Optional[float] = Field(default=None, ge=0, le=100)
    assigned_to_id: Optional[str] = None
    notes: Optional[str] = Field(default=None, max_length=2000)


class ComponentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    angular_path: str
    react_path: Optional[str] = None
    status: Literal["pending", "in_progress", "migrated", "verified"]
    priority: Literal["critical", "high", "medium", "low"]
    phase: int
    complexity_score: int
    test_coverage: Optional[float] = None
    assigned_to_id: Optional[str] = None
    assigned_to_name: Optional[str] = None
    notes: Optional[str] = None
    migrated_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class ComponentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ComponentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Incident Schemas
class IncidentBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(..., max_length=300)
    description: str = Field(..., max_length=5000)
    severity: Literal["P1", "P2", "P3", "P4"]
    status: Literal["open", "investigating", "resolved", "closed"] = "open"
    component_id: Optional[str] = None
    reported_by_id: Optional[str] = None
    assigned_to_id: Optional[str] = None
    root_cause: Optional[str] = Field(default=None, max_length=2000)
    resolution: Optional[str] = Field(default=None, max_length=2000)


class IncidentCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(..., max_length=300)
    description: str = Field(..., max_length=5000)
    severity: Literal["P1", "P2", "P3", "P4"]
    status: Literal["open", "investigating", "resolved", "closed"] = "open"
    component_id: Optional[str] = None
    reported_by_id: Optional[str] = None
    assigned_to_id: Optional[str] = None
    root_cause: Optional[str] = Field(default=None, max_length=2000)
    resolution: Optional[str] = Field(default=None, max_length=2000)


class IncidentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, max_length=300)
    description: Optional[str] = Field(default=None, max_length=5000)
    severity: Optional[Literal["P1", "P2", "P3", "P4"]] = None
    status: Optional[Literal["open", "investigating", "resolved", "closed"]] = None
    component_id: Optional[str] = None
    reported_by_id: Optional[str] = None
    assigned_to_id: Optional[str] = None
    root_cause: Optional[str] = Field(default=None, max_length=2000)
    resolution: Optional[str] = Field(default=None, max_length=2000)


class IncidentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    incident_number: str
    title: str
    description: str
    severity: Literal["P1", "P2", "P3", "P4"]
    status: Literal["open", "investigating", "resolved", "closed"]
    component_id: Optional[str] = None
    component_name: Optional[str] = None
    reported_by_id: Optional[str] = None
    reported_by_name: Optional[str] = None
    assigned_to_id: Optional[str] = None
    assigned_to_name: Optional[str] = None
    root_cause: Optional[str] = None
    resolution: Optional[str] = None
    resolved_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class IncidentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[IncidentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Team Member Schemas
class TeamMemberBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=200)
    email: str = Field(..., max_length=255)
    role: Literal["architect", "senior_dev", "mid_dev", "devops", "consultant"]
    react_proficiency: int = Field(default=0, ge=0, le=100)
    training_hours_completed: int = Field(default=0, ge=0)
    is_active: bool = True


class TeamMemberCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=200)
    email: str = Field(..., max_length=255)
    role: Literal["architect", "senior_dev", "mid_dev", "devops", "consultant"]
    react_proficiency: int = Field(default=0, ge=0, le=100)
    training_hours_completed: int = Field(default=0, ge=0)
    is_active: bool = True


class TeamMemberUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=200)
    email: Optional[str] = Field(default=None, max_length=255)
    role: Optional[Literal["architect", "senior_dev", "mid_dev", "devops", "consultant"]] = None
    react_proficiency: Optional[int] = Field(default=None, ge=0, le=100)
    training_hours_completed: Optional[int] = Field(default=None, ge=0)
    is_active: Optional[bool] = None


class TeamMemberResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    role: Literal["architect", "senior_dev", "mid_dev", "devops", "consultant"]
    react_proficiency: int
    training_hours_completed: int
    components_migrated: int
    is_active: bool
    created_at: datetime
    updated_at: datetime


class TeamMemberListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TeamMemberResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Summary Schema
class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_components: int
    components_pending: int
    components_in_progress: int
    components_migrated: int
    components_verified: int
    migration_percentage: float
    open_incidents: int
    p1_incidents: int
    p2_incidents: int
    team_avg_proficiency: float
    total_training_hours: int