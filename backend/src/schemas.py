"""Pydantic models for Planify API."""
from datetime import date
from enum import Enum
from typing import Optional

from pydantic import BaseModel, EmailStr, Field


class ProjectStatus(str, Enum):
    """Project status enum."""
    ON_TRACK = "on_track"
    AT_RISK = "at_risk"
    OVERDUE = "overdue"
    PLANNING = "planning"


class TaskStatus(str, Enum):
    """Task status enum."""
    TODO = "todo"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    OVERDUE = "overdue"


class UserRole(str, Enum):
    """User role enum."""
    ADMIN = "admin"
    MEMBER = "member"


class UserStatus(str, Enum):
    """User account status enum."""
    ACTIVE = "active"
    PENDING = "pending"


# ============== User Schemas ==============

class UserBase(BaseModel):
    """Base user schema."""
    full_name: str = Field(..., min_length=1, max_length=255)
    email: EmailStr
    role: UserRole = UserRole.MEMBER
    status: UserStatus = UserStatus.ACTIVE
    avatar_color: str = Field(default="#6366F1", pattern=r"^#[0-9A-Fa-f]{6}$")


class UserCreate(UserBase):
    """Schema for creating a user."""
    pass


class UserUpdate(BaseModel):
    """Schema for updating a user."""
    full_name: Optional[str] = Field(None, min_length=1, max_length=255)
    email: Optional[EmailStr] = None
    role: Optional[UserRole] = None
    status: Optional[UserStatus] = None
    avatar_color: Optional[str] = Field(None, pattern=r"^#[0-9A-Fa-f]{6}$")


class User(UserBase):
    """Full user schema with all fields."""
    id: str
    joined_at: date
    task_count: int = 0
    project_ids: list[str] = Field(default_factory=list)

    model_config = {"from_attributes": True}


# ============== Project Schemas ==============

class ProjectBase(BaseModel):
    """Base project schema."""
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = None
    status: ProjectStatus = ProjectStatus.PLANNING
    due_date: Optional[date] = None


class ProjectCreate(ProjectBase):
    """Schema for creating a project."""
    member_ids: list[str] = Field(default_factory=list)


class ProjectUpdate(BaseModel):
    """Schema for updating a project."""
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = None
    status: Optional[ProjectStatus] = None
    due_date: Optional[date] = None
    member_ids: Optional[list[str]] = None


class ProjectMember(BaseModel):
    """Project member info."""
    id: str
    full_name: str
    initials: str
    avatar_color: str


class TaskSummary(BaseModel):
    """Task summary for a project."""
    completed: int = 0
    in_progress: int = 0
    overdue: int = 0
    total: int = 0


class Project(ProjectBase):
    """Full project schema with computed fields."""
    id: str
    created_at: date
    members: list[ProjectMember] = Field(default_factory=list)
    task_summary: TaskSummary = Field(default_factory=TaskSummary)
    progress: int = 0  # Percentage 0-100

    model_config = {"from_attributes": True}


# ============== Task Schemas ==============

class TaskBase(BaseModel):
    """Base task schema."""
    title: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = None
    status: TaskStatus = TaskStatus.TODO
    due_date: Optional[date] = None
    project_id: str


class TaskCreate(TaskBase):
    """Schema for creating a task."""
    assignee_ids: list[str] = Field(default_factory=list)


class TaskUpdate(BaseModel):
    """Schema for updating a task."""
    title: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = None
    status: Optional[TaskStatus] = None
    due_date: Optional[date] = None
    assignee_ids: Optional[list[str]] = None


class Task(TaskBase):
    """Full task schema."""
    id: str
    created_at: date
    assignee_ids: list[str] = Field(default_factory=list)

    model_config = {"from_attributes": True}


# ============== Stats Schemas ==============

class ProjectStats(BaseModel):
    """Project statistics for dashboard footer."""
    total: int = 0
    on_track: int = 0
    at_risk: int = 0
    overdue: int = 0
    planning: int = 0
    total_tasks: int = 0


class UserStats(BaseModel):
    """User statistics for dashboard footer."""
    total: int = 0
    admins: int = 0
    members: int = 0
    active: int = 0
    pending: int = 0
    total_tasks: int = 0


# ============== Response Wrappers ==============

class ProjectListResponse(BaseModel):
    """Response for project list endpoint."""
    projects: list[Project]
    stats: ProjectStats


class UserListResponse(BaseModel):
    """Response for user list endpoint."""
    users: list[User]
    stats: UserStats
