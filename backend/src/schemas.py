"""Pydantic schemas for Planify API."""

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


class UserRole(str, Enum):
    """User role values."""
    ADMIN = "admin"
    MEMBER = "member"


class UserStatus(str, Enum):
    """User status values."""
    ACTIVE = "active"
    PENDING = "pending"


class TaskStatus(str, Enum):
    """Task status values."""
    TODO = "todo"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    OVERDUE = "overdue"


# Member schemas (for project membership)
class MemberSummary(BaseModel):
    """Summary of a user for display in project context."""
    id: str
    name: str
    initials: str
    avatar_color: str


# Task schemas
class TaskBase(BaseModel):
    """Base task fields."""
    title: str = Field(..., max_length=255)
    description: Optional[str] = None
    status: TaskStatus = TaskStatus.TODO
    assignee_id: Optional[str] = None
    due_date: Optional[date] = None


class TaskCreate(TaskBase):
    """Fields for creating a task."""
    project_id: str


class TaskUpdate(BaseModel):
    """Fields for updating a task."""
    title: Optional[str] = Field(None, max_length=255)
    description: Optional[str] = None
    status: Optional[TaskStatus] = None
    assignee_id: Optional[str] = None
    due_date: Optional[date] = None


class Task(TaskBase):
    """Full task response."""
    id: str
    project_id: str
    created_at: datetime
    updated_at: datetime


class TaskStats(BaseModel):
    """Task statistics for a project."""
    total: int
    completed: int
    in_progress: int
    overdue: int


# Project schemas
class ProjectBase(BaseModel):
    """Base project fields."""
    name: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = None
    status: ProjectStatus = ProjectStatus.PLANNING
    due_date: date


class ProjectCreate(ProjectBase):
    """Fields for creating a project."""
    member_ids: list[str] = []


class ProjectUpdate(BaseModel):
    """Fields for updating a project."""
    name: Optional[str] = Field(None, min_length=1, max_length=100)
    description: Optional[str] = None
    status: Optional[ProjectStatus] = None
    due_date: Optional[date] = None
    member_ids: Optional[list[str]] = None


class Project(ProjectBase):
    """Full project response."""
    id: str
    members: list[MemberSummary]
    task_stats: TaskStats
    progress: int
    created_at: datetime
    updated_at: datetime


class ProjectSummary(BaseModel):
    """Minimal project info for display in user context."""
    id: str
    name: str
    status: ProjectStatus
    due_date: date
    task_count: int
    color: str


# User schemas
class UserBase(BaseModel):
    """Base user fields."""
    full_name: str = Field(..., min_length=1, max_length=50)
    email: EmailStr
    role: UserRole = UserRole.MEMBER
    avatar_color: str = "#818CF8"


class UserCreate(UserBase):
    """Fields for creating a user."""
    status: UserStatus = UserStatus.ACTIVE
    project_ids: list[str] = []


class UserUpdate(BaseModel):
    """Fields for updating a user."""
    full_name: Optional[str] = Field(None, min_length=1, max_length=50)
    email: Optional[EmailStr] = None
    role: Optional[UserRole] = None
    status: Optional[UserStatus] = None
    avatar_color: Optional[str] = None
    project_ids: Optional[list[str]] = None


class User(UserBase):
    """Full user response."""
    id: str
    status: UserStatus
    assigned_projects: list[ProjectSummary]
    task_count: int
    joined_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

    @property
    def initials(self) -> str:
        """Generate initials from full name."""
        parts = self.full_name.split()
        if len(parts) >= 2:
            return (parts[0][0] + parts[-1][0]).upper()
        elif parts:
            return parts[0][:2].upper()
        return "??"


class UserListItem(BaseModel):
    """User info for list display."""
    id: str
    full_name: str
    email: str
    initials: str
    avatar_color: str
    role: UserRole
    status: UserStatus
    assigned_projects: list[ProjectSummary]
    task_count: int
    joined_at: Optional[datetime] = None


# Summary statistics schemas
class ProjectsSummary(BaseModel):
    """Summary statistics for projects list."""
    total_projects: int
    on_track: int
    at_risk: int
    overdue: int
    planning: int
    total_tasks: int


class UsersSummary(BaseModel):
    """Summary statistics for users list."""
    total_users: int
    admins: int
    members: int
    active: int
    pending: int
    total_tasks: int


# List response schemas
class ProjectsListResponse(BaseModel):
    """Response for projects list endpoint."""
    data: list[Project]
    meta: ProjectsSummary


class UsersListResponse(BaseModel):
    """Response for users list endpoint."""
    data: list[UserListItem]
    meta: UsersSummary
