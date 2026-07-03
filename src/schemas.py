from pydantic import BaseModel, ConfigDict
from typing import Optional, List, Literal
from datetime import datetime, date
from decimal import Decimal

class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None

# Project schemas
class ProjectBase(BaseModel):
    name: str
    description: Optional[str] = None
    phase: Literal['0', '1a', '1b', '2', '3', '4']
    status: Literal['planning', 'in_progress', 'completed', 'on_hold']
    start_date: date
    end_date: Optional[date] = None
    budget: Decimal
    team_size: int

class ProjectCreate(ProjectBase):
    pass

class ProjectUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    status: Optional[Literal['planning', 'in_progress', 'completed', 'on_hold']] = None
    end_date: Optional[date] = None
    budget: Optional[Decimal] = None
    team_size: Optional[int] = None

class ProjectResponse(ProjectBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    component_count: int
    completion_percentage: Decimal
    created_at: datetime
    updated_at: datetime

# Component schemas
class ComponentBase(BaseModel):
    project_id: str
    name: str
    path: str
    status: Literal['not_started', 'in_progress', 'testing', 'completed', 'blocked']
    complexity: Literal['low', 'medium', 'high']
    estimated_hours: int
    assignee: Optional[str] = None
    notes: Optional[str] = None
    dependencies: List[str] = []

class ComponentCreate(ComponentBase):
    pass

class ComponentUpdate(BaseModel):
    name: Optional[str] = None
    status: Optional[Literal['not_started', 'in_progress', 'testing', 'completed', 'blocked']] = None
    complexity: Optional[Literal['low', 'medium', 'high']] = None
    estimated_hours: Optional[int] = None
    actual_hours: Optional[int] = None
    assignee: Optional[str] = None
    notes: Optional[str] = None
    dependencies: Optional[List[str]] = None
    test_coverage: Optional[Decimal] = None

class ComponentResponse(ComponentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    actual_hours: Optional[int] = None
    test_coverage: Optional[Decimal] = None
    created_at: datetime
    updated_at: datetime

# Team schemas
class TeamBase(BaseModel):
    name: str
    lead: str
    members: List[str] = []
    skills: List[str] = []
    capacity_hours: int

class TeamCreate(TeamBase):
    pass

class TeamUpdate(BaseModel):
    name: Optional[str] = None
    lead: Optional[str] = None
    members: Optional[List[str]] = None
    skills: Optional[List[str]] = None
    capacity_hours: Optional[int] = None

class TeamResponse(TeamBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    utilization: Decimal
    created_at: datetime
    updated_at: datetime

# Paginated response schemas
class ProjectListResponse(BaseModel):
    items: List[ProjectResponse]
    total: int
    page: int
    page_size: int
    total_pages: int

class ComponentListResponse(BaseModel):
    items: List[ComponentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int

class TeamListResponse(BaseModel):
    items: List[TeamResponse]
    total: int
    page: int
    page_size: int
    total_pages: int

# Dashboard stats schema
class DashboardStats(BaseModel):
    total_components: int
    completed_components: int
    in_progress_components: int
    blocked_components: int
    active_projects: int
    completion_percentage: Decimal
    current_phase: str
    weeks_remaining: int