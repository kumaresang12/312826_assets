"""Pydantic schemas for request/response validation."""
from datetime import datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict, EmailStr


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Service Schemas
class ServiceBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(None, max_length=500)
    wave: int = Field(..., ge=1, le=4)
    complexity: Literal["low", "medium", "high"]
    estimated_loc: int = Field(..., ge=0)
    java_repo_url: Optional[str] = Field(None, max_length=255)
    python_repo_url: Optional[str] = Field(None, max_length=255)
    owner_name: Optional[str] = Field(None, max_length=100)


class ServiceCreate(ServiceBase):
    pass


class ServiceUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(None, max_length=100)
    description: Optional[str] = Field(None, max_length=500)
    wave: Optional[int] = Field(None, ge=1, le=4)
    complexity: Optional[Literal["low", "medium", "high"]] = None
    status: Optional[Literal["not_started", "in_progress", "parallel_run", "completed", "rollback"]] = None
    estimated_loc: Optional[int] = Field(None, ge=0)
    java_repo_url: Optional[str] = Field(None, max_length=255)
    python_repo_url: Optional[str] = Field(None, max_length=255)
    owner_name: Optional[str] = Field(None, max_length=100)
    parity_score: Optional[float] = Field(None, ge=0, le=100)
    test_coverage: Optional[float] = Field(None, ge=0, le=100)
    traffic_percentage: Optional[int] = Field(None, ge=0, le=100)


class ServiceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    wave: int
    complexity: Literal["low", "medium", "high"]
    status: Literal["not_started", "in_progress", "parallel_run", "completed", "rollback"]
    estimated_loc: int
    java_repo_url: Optional[str] = None
    python_repo_url: Optional[str] = None
    owner_name: Optional[str] = None
    parity_score: Optional[float] = None
    test_coverage: Optional[float] = None
    traffic_percentage: int
    created_at: datetime
    updated_at: datetime


class ServiceListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ServiceResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Migration Event Schemas
class MigrationEventBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    service_id: str
    event_type: Literal["deployment", "incident", "checkpoint", "rollback", "cutover"]
    event_date: datetime
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(None, max_length=2000)
    outcome: Optional[Literal["success", "failure", "pending"]] = "pending"


class MigrationEventCreate(MigrationEventBase):
    pass


class MigrationEventUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    event_type: Optional[Literal["deployment", "incident", "checkpoint", "rollback", "cutover"]] = None
    event_date: Optional[datetime] = None
    title: Optional[str] = Field(None, max_length=200)
    description: Optional[str] = Field(None, max_length=2000)
    outcome: Optional[Literal["success", "failure", "pending"]] = None


class MigrationEventResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    service_id: str
    service_name: str
    event_type: Literal["deployment", "incident", "checkpoint", "rollback", "cutover"]
    event_date: datetime
    title: str
    description: Optional[str] = None
    outcome: Literal["success", "failure", "pending"]
    created_at: datetime
    updated_at: datetime


class MigrationEventListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MigrationEventResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Team Member Schemas
class TeamMemberBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    email: str = Field(..., max_length=255)
    role: Literal["developer", "tech_lead", "architect", "devops", "qa"]
    python_experience_years: Optional[int] = Field(None, ge=0, le=50)
    assigned_services: Optional[List[str]] = None


class TeamMemberCreate(TeamMemberBase):
    pass


class TeamMemberUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(None, max_length=100)
    email: Optional[str] = Field(None, max_length=255)
    role: Optional[Literal["developer", "tech_lead", "architect", "devops", "qa"]] = None
    onboarding_status: Optional[Literal["not_started", "in_progress", "completed"]] = None
    python_experience_years: Optional[int] = Field(None, ge=0, le=50)
    satisfaction_score: Optional[int] = Field(None, ge=1, le=10)
    assigned_services: Optional[List[str]] = None


class TeamMemberResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    role: Literal["developer", "tech_lead", "architect", "devops", "qa"]
    onboarding_status: Literal["not_started", "in_progress", "completed"]
    python_experience_years: Optional[int] = None
    satisfaction_score: Optional[int] = None
    assigned_services: List[str]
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
    total_services: int
    services_completed: int
    services_in_progress: int
    services_not_started: int
    services_in_parallel_run: int
    average_parity_score: Optional[float] = None
    average_test_coverage: Optional[float] = None
    total_team_members: int
    team_onboarded: int
    recent_events_count: int
    incidents_this_week: int