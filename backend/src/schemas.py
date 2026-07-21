"""Pydantic models for Planify API."""

from datetime import date, datetime
from enum import Enum
from typing import Optional

from pydantic import BaseModel, EmailStr, Field


class ProjectStatus(str, Enum):
    """Project status values."""
    PLANNING = "planning"
    ON_TRACK = "on_track"
    AT_RISK = "at_risk"
    OVERDUE = "overdue"


class UserStatus(str, Enum):
    """User status values."""
    ACTIVE = "active"
    PENDING = "pending"
    INACTIVE = "inactive"


class UserRole(str, Enum):
    """User role values."""
    ADMIN = "admin"
    MEMBER = "member"


class TaskStatus(str, Enum):
    """Task status values."""
    TODO = "todo"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    OVERDUE = "overdue"


# User Schemas
class UserBase(BaseModel):
    """Base user fields."""
    full_name: str = Field(..., min_length=1, max_length=100)
    email: EmailStr
    role: UserRole = UserRole.MEMBER
    status: UserStatus = UserStatus.PENDING
    avatar_color: str = Field(default="#6B7280", pattern=r"^#[0-9A-Fa-f]{6}$")


class UserCreate(UserBase):
    """Create user request."""
    project_ids: list[str] = Field(default_factory=list)


class UserUpdate(BaseModel):
    """Update user request."""
    full_name: Optional[str] = Field(None, min_length=1, max_length=100)
    email: Optional[EmailStr] = None
    role: Optional[UserRole] = None
    status: Optional[UserStatus] = None
    avatar_color: Optional[str] = Field(None, pattern=r"^#[0-9A-Fa-f]{6}$")
    project_ids: Optional[list[str]] = None


class UserSummary(BaseModel):
    """User summary for project member lists."""
    id: str
    full_name: str
    initials: str
    avatar_color: str


class User(UserBase):
    """User response model."""
    id: str
    initials: str
    joined_at: datetime
    created_at: datetime
    updated_at: datetime


class UserWithProjects(User):
    """User with assigned projects."""
    assigned_projects: list["ProjectSummary"] = Field(default_factory=list)
    task_count: int = 0


# Project Schemas
class ProjectBase(BaseModel):
    """Base project fields."""
    name: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = None
    status: ProjectStatus = ProjectStatus.PLANNING
    due_date: Optional[date] = None


class ProjectCreate(ProjectBase):
    """Create project request."""
    member_ids: list[str] = Field(default_factory=list)


class ProjectUpdate(BaseModel):
    """Update project request."""
    name: Optional[str] = Field(None, min_length=1, max_length=200)
    description: Optional[str] = None
    status: Optional[ProjectStatus] = None
    due_date: Optional[date] = None
    member_ids: Optional[list[str]] = None


class TaskStats(BaseModel):
    """Task statistics for a project."""
    total: int = 0
    completed: int = 0
    in_progress: int = 0
    overdue: int = 0


class ProjectSummary(BaseModel):
    """Project summary for user assignment lists."""
    id: str
    name: str
    status: ProjectStatus
    due_date: Optional[date]
    task_stats: TaskStats


class Project(ProjectBase):
    """Project response model."""
    id: str
    members: list[UserSummary] = Field(default_factory=list)
    task_stats: TaskStats = Field(default_factory=TaskStats)
    progress: int = 0  # percentage
    created_at: datetime
    updated_at: datetime


# Task Schemas
class TaskBase(BaseModel):
    """Base task fields."""
    title: str = Field(..., min_length=1, max_length=300)
    description: Optional[str] = None
    status: TaskStatus = TaskStatus.TODO
    due_date: Optional[date] = None


class TaskCreate(TaskBase):
    """Create task request."""
    project_id: str
    assignee_id: Optional[str] = None


class TaskUpdate(BaseModel):
    """Update task request."""
    title: Optional[str] = Field(None, min_length=1, max_length=300)
    description: Optional[str] = None
    status: Optional[TaskStatus] = None
    due_date: Optional[date] = None
    assignee_id: Optional[str] = None


class Task(TaskBase):
    """Task response model."""
    id: str
    project_id: str
    assignee_id: Optional[str] = None
    assignee: Optional[UserSummary] = None
    created_at: datetime
    updated_at: datetime


# Statistics Schemas
class ProjectStats(BaseModel):
    """Project statistics for dashboard."""
    total: int = 0
    on_track: int = 0
    at_risk: int = 0
    planning: int = 0
    overdue: int = 0
    total_tasks: int = 0


class UserStats(BaseModel):
    """User statistics for dashboard."""
    total: int = 0
    admins: int = 0
    members: int = 0
    active: int = 0
    pending: int = 0
    total_tasks: int = 0


# Forward reference updates
UserWithProjects.model_rebuild()
