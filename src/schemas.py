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


# Route Schemas
class RouteBase(BaseModel):
    route_path: str = Field(..., max_length=255)
    route_name: str = Field(..., max_length=100)
    description: Optional[str] = Field(None, max_length=1000)
    wave: Literal["wave_0", "wave_1", "wave_2", "wave_3"]
    complexity: Literal["low", "medium", "high"]
    angular_components_count: int = Field(default=0, ge=0)
    estimated_hours: Optional[float] = Field(None, ge=0)
    assigned_member_id: Optional[str] = None
    notes: Optional[str] = Field(None, max_length=2000)


class RouteCreate(RouteBase):
    pass


class RouteUpdate(BaseModel):
    route_path: Optional[str] = Field(None, max_length=255)
    route_name: Optional[str] = Field(None, max_length=100)
    description: Optional[str] = Field(None, max_length=1000)
    wave: Optional[Literal["wave_0", "wave_1", "wave_2", "wave_3"]] = None
    complexity: Optional[Literal["low", "medium", "high"]] = None
    status: Optional[Literal["pending", "in_progress", "testing", "deployed", "rolled_back"]] = None
    angular_components_count: Optional[int] = Field(None, ge=0)
    estimated_hours: Optional[float] = Field(None, ge=0)
    actual_hours: Optional[float] = Field(None, ge=0)
    assigned_member_id: Optional[str] = None
    lighthouse_score: Optional[int] = Field(None, ge=0, le=100)
    test_coverage_percent: Optional[float] = Field(None, ge=0, le=100)
    notes: Optional[str] = Field(None, max_length=2000)


class RouteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    route_path: str
    route_name: str
    description: Optional[str] = None
    wave: Literal["wave_0", "wave_1", "wave_2", "wave_3"]
    complexity: Literal["low", "medium", "high"]
    status: Literal["pending", "in_progress", "testing", "deployed", "rolled_back"]
    angular_components_count: int
    estimated_hours: Optional[float] = None
    actual_hours: Optional[float] = None
    assigned_member_id: Optional[str] = None
    assigned_member_name: Optional[str] = None
    lighthouse_score: Optional[int] = None
    test_coverage_percent: Optional[float] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class RouteStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_routes: int
    by_status: dict[str, int]
    by_wave: dict[str, int]
    avg_lighthouse_score: Optional[float] = None
    avg_test_coverage: Optional[float] = None


class RouteListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[RouteResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# TeamMember Schemas
class TeamMemberBase(BaseModel):
    name: str = Field(..., max_length=100)
    email: str = Field(..., max_length=255)
    role: Literal["developer", "qa", "devops", "consultant"]
    proficiency_level: Literal["beginner", "intermediate", "advanced", "expert"] = "beginner"
    training_hours_completed: float = Field(default=0, ge=0)
    notes: Optional[str] = Field(None, max_length=1000)


class TeamMemberCreate(TeamMemberBase):
    pass


class TeamMemberUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    email: Optional[str] = Field(None, max_length=255)
    role: Optional[Literal["developer", "qa", "devops", "consultant"]] = None
    proficiency_level: Optional[Literal["beginner", "intermediate", "advanced", "expert"]] = None
    training_hours_completed: Optional[float] = Field(None, ge=0)
    notes: Optional[str] = Field(None, max_length=1000)


class TeamMemberResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    role: Literal["developer", "qa", "devops", "consultant"]
    proficiency_level: Literal["beginner", "intermediate", "advanced", "expert"]
    training_hours_completed: float
    training_progress_percent: float
    assigned_routes_count: int
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class TeamMemberListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TeamMemberResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class TeamStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_members: int
    by_role: dict[str, int]
    by_proficiency: dict[str, int]
    avg_training_hours: float
    target_training_hours: float
    members_at_target_proficiency: int


# Incident Schemas
class IncidentBase(BaseModel):
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(None, max_length=2000)
    severity: Literal["p0", "p1", "p2", "p3"]
    route_id: Optional[str] = None
    occurred_at: datetime
    root_cause: Optional[str] = Field(None, max_length=1000)
    resolution: Optional[str] = Field(None, max_length=1000)


class IncidentCreate(IncidentBase):
    pass


class IncidentUpdate(BaseModel):
    title: Optional[str] = Field(None, max_length=200)
    description: Optional[str] = Field(None, max_length=2000)
    severity: Optional[Literal["p0", "p1", "p2", "p3"]] = None
    status: Optional[Literal["open", "investigating", "resolved", "closed"]] = None
    route_id: Optional[str] = None
    occurred_at: Optional[datetime] = None
    resolved_at: Optional[datetime] = None
    root_cause: Optional[str] = Field(None, max_length=1000)
    resolution: Optional[str] = Field(None, max_length=1000)


class IncidentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    incident_number: str
    title: str
    description: Optional[str] = None
    severity: Literal["p0", "p1", "p2", "p3"]
    status: Literal["open", "investigating", "resolved", "closed"]
    route_id: Optional[str] = None
    route_name: Optional[str] = None
    occurred_at: datetime
    resolved_at: Optional[datetime] = None
    root_cause: Optional[str] = None
    resolution: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class IncidentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[IncidentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Summary
class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_routes: int
    routes_deployed: int
    routes_in_progress: int
    migration_progress_percent: float
    current_wave: Literal["wave_0", "wave_1", "wave_2", "wave_3"]
    total_team_members: int
    team_proficiency_percent: float
    avg_training_hours: float
    open_incidents: int
    p0_p1_incidents: int
    avg_lighthouse_score: Optional[float] = None
    avg_test_coverage: Optional[float] = None