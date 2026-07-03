from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime

class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

class PaginationResponse(BaseModel):
    page: int = Field(ge=1)
    page_size: int = Field(ge=1)
    total: int = Field(ge=0)
    pages: int = Field(ge=0)

# Phase schemas
class PhaseBase(BaseModel):
    name: str = Field(max_length=100)
    description: str = Field(max_length=500)
    start_week: int = Field(ge=1)
    end_week: int = Field(ge=1)
    target_components: int = Field(ge=1)
    status: Literal["not_started", "in_progress", "completed", "on_hold"] = "not_started"

class PhaseRequest(PhaseBase):
    pass

class PhaseUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    description: Optional[str] = Field(None, max_length=500)
    start_week: Optional[int] = Field(None, ge=1)
    end_week: Optional[int] = Field(None, ge=1)
    target_components: Optional[int] = Field(None, ge=1)
    status: Optional[Literal["not_started", "in_progress", "completed", "on_hold"]] = None

class PhaseResponse(PhaseBase):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    completed_components: int = Field(ge=0)
    completion_percentage: float = Field(ge=0, le=100)
    created_at: datetime
    updated_at: datetime

# Component schemas
class ComponentBase(BaseModel):
    name: str = Field(max_length=200)
    type: Literal["component", "service", "module", "directive", "pipe"]
    description: Optional[str] = Field(None, max_length=1000)
    phase_id: str
    assigned_to: Optional[str] = None
    priority: Literal["low", "medium", "high", "critical"]
    status: Literal["pending", "in_progress", "testing", "completed", "blocked"] = "pending"
    estimated_hours: Optional[int] = Field(None, ge=0)
    actual_hours: Optional[int] = Field(None, ge=0)
    completion_percentage: int = Field(default=0, ge=0, le=100)
    notes: Optional[str] = Field(None, max_length=2000)

class ComponentRequest(ComponentBase):
    pass

class ComponentUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=200)
    type: Optional[Literal["component", "service", "module", "directive", "pipe"]] = None
    description: Optional[str] = Field(None, max_length=1000)
    phase_id: Optional[str] = None
    assigned_to: Optional[str] = None
    priority: Optional[Literal["low", "medium", "high", "critical"]] = None
    status: Optional[Literal["pending", "in_progress", "testing", "completed", "blocked"]] = None
    estimated_hours: Optional[int] = Field(None, ge=0)
    actual_hours: Optional[int] = Field(None, ge=0)
    completion_percentage: Optional[int] = Field(None, ge=0, le=100)
    notes: Optional[str] = Field(None, max_length=2000)

class ComponentResponse(ComponentBase):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    phase_name: Optional[str] = None
    assignee_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime

# Team Member schemas
class TeamMemberBase(BaseModel):
    name: str = Field(max_length=100)
    email: str = Field(max_length=255)
    role: Literal["architect", "developer", "tester", "designer", "pm", "scrum_master"]
    status: Literal["active", "inactive", "on_leave"] = "active"
    skills: Optional[List[str]] = Field(default_factory=list)
    hourly_rate: Optional[float] = Field(None, ge=0)

class TeamMemberRequest(TeamMemberBase):
    pass

class TeamMemberUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    email: Optional[str] = Field(None, max_length=255)
    role: Optional[Literal["architect", "developer", "tester", "designer", "pm", "scrum_master"]] = None
    status: Optional[Literal["active", "inactive", "on_leave"]] = None
    skills: Optional[List[str]] = None
    hourly_rate: Optional[float] = Field(None, ge=0)

class TeamMemberResponse(TeamMemberBase):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    assigned_components: int = Field(ge=0)
    created_at: datetime
    updated_at: datetime

# Dashboard schemas
class PhaseSummary(BaseModel):
    phase_name: str
    status: Literal["not_started", "in_progress", "completed", "on_hold"]
    completion_percentage: float = Field(ge=0, le=100)

class TeamUtilization(BaseModel):
    active_members: int = Field(ge=0)
    total_members: int = Field(ge=0)
    utilization_percentage: float = Field(ge=0, le=100)

class DashboardStatsResponse(BaseModel):
    total_components: int = Field(ge=0)
    completed_components: int = Field(ge=0)
    in_progress_components: int = Field(ge=0)
    blocked_components: int = Field(ge=0)
    overall_completion: float = Field(ge=0, le=100)
    phases_summary: List[PhaseSummary]
    team_utilization: TeamUtilization

# Paginated component response
class ComponentListResponse(BaseModel):
    data: List[ComponentResponse]
    pagination: PaginationResponse