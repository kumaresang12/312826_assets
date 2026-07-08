from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import Optional, List, Literal
from datetime import datetime, date
from decimal import Decimal

# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None

# Team Member schemas
class TeamMemberBase(BaseModel):
    name: str = Field(max_length=100)
    email: str = Field(max_length=255)
    role: Literal["architect", "lead_engineer", "engineer", "devops", "qa", "pm"]
    is_active: bool
    hourly_rate: Optional[Decimal] = Field(default=None, ge=0)
    skills: Optional[List[str]] = None

class TeamMemberRequest(TeamMemberBase):
    pass

class TeamMemberUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    email: Optional[str] = Field(default=None, max_length=255)
    role: Optional[Literal["architect", "lead_engineer", "engineer", "devops", "qa", "pm"]] = None
    is_active: Optional[bool] = None
    hourly_rate: Optional[Decimal] = Field(default=None, ge=0)
    skills: Optional[List[str]] = None

class TeamMemberResponse(TeamMemberBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    assigned_components_count: int
    created_at: datetime
    updated_at: datetime

# Project schemas
class ProjectBase(BaseModel):
    name: str = Field(max_length=200)
    description: str = Field(max_length=1000)
    target_completion_date: date
    budget: Decimal = Field(ge=0)
    status: Literal["planning", "in_progress", "completed", "paused"]
    priority: Literal["low", "medium", "high", "critical"]
    pm_id: Optional[str] = None

class ProjectRequest(ProjectBase):
    pass

class ProjectUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    target_completion_date: Optional[date] = None
    budget: Optional[Decimal] = Field(default=None, ge=0)
    status: Optional[Literal["planning", "in_progress", "completed", "paused"]] = None
    priority: Optional[Literal["low", "medium", "high", "critical"]] = None
    pm_id: Optional[str] = None

class ProjectResponse(ProjectBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    pm_name: Optional[str] = None
    component_count: int
    completed_components: int
    progress_percentage: int
    created_at: datetime
    updated_at: datetime

# Component schemas
class ComponentBase(BaseModel):
    project_id: str
    name: str = Field(max_length=200)
    description: Optional[str] = Field(default=None, max_length=500)
    component_type: Literal["ui_component", "service", "utility", "test", "page"]
    priority: int = Field(ge=1, le=3)
    status: Literal["not_started", "in_progress", "testing", "completed"]
    assigned_to: Optional[str] = None
    estimated_hours: Optional[int] = Field(default=None, ge=0)
    actual_hours: Optional[int] = Field(default=None, ge=0)
    react_path: Optional[str] = Field(default=None, max_length=500)
    angular_path: Optional[str] = Field(default=None, max_length=500)

class ComponentRequest(ComponentBase):
    pass

class ComponentUpdate(BaseModel):
    project_id: Optional[str] = None
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=500)
    component_type: Optional[Literal["ui_component", "service", "utility", "test", "page"]] = None
    priority: Optional[int] = Field(default=None, ge=1, le=3)
    status: Optional[Literal["not_started", "in_progress", "testing", "completed"]] = None
    assigned_to: Optional[str] = None
    estimated_hours: Optional[int] = Field(default=None, ge=0)
    actual_hours: Optional[int] = Field(default=None, ge=0)
    react_path: Optional[str] = Field(default=None, max_length=500)
    angular_path: Optional[str] = Field(default=None, max_length=500)

class ComponentResponse(ComponentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    project_name: str
    assignee_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime

# Pagination response wrappers
class ProjectsResponse(BaseModel):
    projects: List[ProjectResponse]
    total: int
    page: int
    page_size: int

class ComponentsResponse(BaseModel):
    components: List[ComponentResponse]
    total: int
    page: int
    page_size: int