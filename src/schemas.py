from datetime import datetime, date
from typing import Optional, List, Literal, Any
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
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=200)
    angular_path: str = Field(..., max_length=500)
    react_path: Optional[str] = Field(None, max_length=500)
    component_type: Literal["leaf", "container", "feature_module"]
    status: Literal["pending", "in_progress", "migrated", "testing", "deployed"] = "pending"
    priority: Literal["low", "medium", "high", "critical"]
    complexity_score: int = Field(..., ge=1, le=10)
    assigned_to_id: Optional[str] = None
    notes: Optional[str] = None


class ComponentCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=200)
    angular_path: str = Field(..., max_length=500)
    react_path: Optional[str] = Field(None, max_length=500)
    component_type: Literal["leaf", "container", "feature_module"]
    status: Literal["pending", "in_progress", "migrated", "testing", "deployed"] = "pending"
    priority: Literal["low", "medium", "high", "critical"]
    complexity_score: int = Field(..., ge=1, le=10)
    assigned_to_id: Optional[str] = None
    notes: Optional[str] = None


class ComponentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(None, max_length=200)
    angular_path: Optional[str] = Field(None, max_length=500)
    react_path: Optional[str] = Field(None, max_length=500)
    component_type: Optional[Literal["leaf", "container", "feature_module"]] = None
    status: Optional[Literal["pending", "in_progress", "migrated", "testing", "deployed"]] = None
    priority: Optional[Literal["low", "medium", "high", "critical"]] = None
    complexity_score: Optional[int] = Field(None, ge=1, le=10)
    assigned_to_id: Optional[str] = None
    notes: Optional[str] = None


class ComponentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    angular_path: str
    react_path: Optional[str] = None
    component_type: Literal["leaf", "container", "feature_module"]
    status: Literal["pending", "in_progress", "migrated", "testing", "deployed"]
    priority: Literal["low", "medium", "high", "critical"]
    complexity_score: int
    assigned_to_id: Optional[str] = None
    assigned_to_name: Optional[str] = None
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


# TeamMember Schemas
class TeamMemberBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=150)
    email: str = Field(..., max_length=255)
    role: Literal["architect", "senior_dev", "mid_dev", "junior_dev", "qa_engineer", "mentor"]
    fte_allocation: float = Field(..., ge=0.1, le=1.0)
    is_active: bool = True
    skills: Optional[str] = None


class TeamMemberCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=150)
    email: str = Field(..., max_length=255)
    role: Literal["architect", "senior_dev", "mid_dev", "junior_dev", "qa_engineer", "mentor"]
    fte_allocation: float = Field(..., ge=0.1, le=1.0)
    is_active: bool = True
    skills: Optional[str] = None


class TeamMemberUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(None, max_length=150)
    email: Optional[str] = Field(None, max_length=255)
    role: Optional[Literal["architect", "senior_dev", "mid_dev", "junior_dev", "qa_engineer", "mentor"]] = None
    fte_allocation: Optional[float] = Field(None, ge=0.1, le=1.0)
    is_active: Optional[bool] = None
    skills: Optional[str] = None


class TeamMemberResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    role: Literal["architect", "senior_dev", "mid_dev", "junior_dev", "qa_engineer", "mentor"]
    fte_allocation: float
    is_active: bool
    skills: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class TeamMemberListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TeamMemberResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# MigrationTask Schemas
class MigrationTaskBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(..., max_length=300)
    description: Optional[str] = None
    status: Literal["backlog", "todo", "in_progress", "review", "done"] = "backlog"
    component_id: Optional[str] = None
    assigned_to_id: Optional[str] = None
    estimated_hours: Optional[float] = Field(None, ge=0)
    actual_hours: Optional[float] = Field(None, ge=0)
    due_date: Optional[date] = None


class MigrationTaskCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(..., max_length=300)
    description: Optional[str] = None
    status: Literal["backlog", "todo", "in_progress", "review", "done"] = "backlog"
    component_id: Optional[str] = None
    assigned_to_id: Optional[str] = None
    estimated_hours: Optional[float] = Field(None, ge=0)
    actual_hours: Optional[float] = Field(None, ge=0)
    due_date: Optional[date] = None


class MigrationTaskUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(None, max_length=300)
    description: Optional[str] = None
    status: Optional[Literal["backlog", "todo", "in_progress", "review", "done"]] = None
    component_id: Optional[str] = None
    assigned_to_id: Optional[str] = None
    estimated_hours: Optional[float] = Field(None, ge=0)
    actual_hours: Optional[float] = Field(None, ge=0)
    due_date: Optional[date] = None


class MigrationTaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_number: str
    title: str
    description: Optional[str] = None
    status: Literal["backlog", "todo", "in_progress", "review", "done"]
    component_id: Optional[str] = None
    component_name: Optional[str] = None
    assigned_to_id: Optional[str] = None
    assigned_to_name: Optional[str] = None
    estimated_hours: Optional[float] = None
    actual_hours: Optional[float] = None
    due_date: Optional[date] = None
    is_overdue: bool
    created_at: datetime
    updated_at: datetime


class MigrationTaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MigrationTaskResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class ComponentsByStatus(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    pending: int = 0
    in_progress: int = 0
    migrated: int = 0
    testing: int = 0
    deployed: int = 0


class TasksByStatus(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    backlog: int = 0
    todo: int = 0
    in_progress: int = 0
    review: int = 0
    done: int = 0


class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_components: int
    components_by_status: ComponentsByStatus
    total_tasks: int
    tasks_by_status: TasksByStatus
    overdue_tasks: int
    active_team_members: int
    total_fte: float