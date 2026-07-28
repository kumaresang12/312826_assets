"""Pydantic models for Planify application."""

from datetime import date, datetime
from enum import Enum
from typing import Optional

from pydantic import BaseModel, EmailStr, Field


class ProjectStatus(str, Enum):
    """Project status options."""

    ON_TRACK = "on_track"
    AT_RISK = "at_risk"
    OVERDUE = "overdue"
    PLANNING = "planning"


class UserRole(str, Enum):
    """User role options."""

    ADMIN = "admin"
    MEMBER = "member"


class UserStatus(str, Enum):
    """User status options."""

    ACTIVE = "active"
    PENDING = "pending"


class TaskStatus(str, Enum):
    """Task status options."""

    TODO = "todo"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    OVERDUE = "overdue"


# ---------- Base Models ----------


class UserBase(BaseModel):
    """Base user fields."""

    full_name: str = Field(..., min_length=1, max_length=255)
    email: EmailStr
    role: UserRole = UserRole.MEMBER
    status: UserStatus = UserStatus.ACTIVE
    avatar_color: str = Field(default="#818CF8", pattern=r"^#[0-9A-Fa-f]{6}$")


class UserCreate(UserBase):
    """Create user request."""

    pass


class UserUpdate(BaseModel):
    """Update user request."""

    full_name: Optional[str] = Field(None, min_length=1, max_length=255)
    email: Optional[EmailStr] = None
    role: Optional[UserRole] = None
    status: Optional[UserStatus] = None
    avatar_color: Optional[str] = Field(None, pattern=r"^#[0-9A-Fa-f]{6}$")


class User(UserBase):
    """Full user response."""

    id: str
    joined_at: datetime
    created_at: datetime
    updated_at: datetime


class UserWithProjects(User):
    """User with assigned projects info."""

    assigned_projects: list["ProjectSummary"] = []
    task_count: int = 0


# ---------- Project Models ----------


class ProjectBase(BaseModel):
    """Base project fields."""

    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = None
    status: ProjectStatus = ProjectStatus.PLANNING
    due_date: date


class ProjectCreate(ProjectBase):
    """Create project request."""

    member_ids: list[str] = []


class ProjectUpdate(BaseModel):
    """Update project request."""

    name: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = None
    status: Optional[ProjectStatus] = None
    due_date: Optional[date] = None
    member_ids: Optional[list[str]] = None


class ProjectSummary(BaseModel):
    """Minimal project info for listings."""

    id: str
    name: str
    status: ProjectStatus
    due_date: date
    completed_tasks: int = 0
    total_tasks: int = 0


class Project(ProjectBase):
    """Full project response."""

    id: str
    created_at: datetime
    updated_at: datetime


class ProjectWithDetails(Project):
    """Project with members and task stats."""

    members: list["UserSummary"] = []
    completed_tasks: int = 0
    in_progress_tasks: int = 0
    overdue_tasks: int = 0
    total_tasks: int = 0
    progress: int = 0  # Percentage


# ---------- Task Models ----------


class TaskBase(BaseModel):
    """Base task fields."""

    title: str = Field(..., min_length=1, max_length=500)
    status: TaskStatus = TaskStatus.TODO
    due_date: Optional[date] = None


class TaskCreate(TaskBase):
    """Create task request."""

    project_id: str
    assignee_id: Optional[str] = None


class TaskUpdate(BaseModel):
    """Update task request."""

    title: Optional[str] = Field(None, min_length=1, max_length=500)
    status: Optional[TaskStatus] = None
    due_date: Optional[date] = None
    assignee_id: Optional[str] = None


class Task(TaskBase):
    """Full task response."""

    id: str
    project_id: str
    assignee_id: Optional[str] = None
    created_at: datetime
    updated_at: datetime


# ---------- Project Member Models ----------


class ProjectMemberBase(BaseModel):
    """Base project member fields."""

    user_id: str
    project_id: str


class ProjectMemberCreate(ProjectMemberBase):
    """Create project member request."""

    pass


class ProjectMember(ProjectMemberBase):
    """Full project member response."""

    id: str
    assigned_at: datetime


# ---------- Summary Models ----------


class UserSummary(BaseModel):
    """Minimal user info for listings."""

    id: str
    full_name: str
    email: str
    avatar_color: str
    initials: str


class ProjectStats(BaseModel):
    """Aggregate project statistics."""

    total_projects: int
    on_track: int
    at_risk: int
    overdue: int
    planning: int
    total_tasks: int


class UserStats(BaseModel):
    """Aggregate user statistics."""

    total_users: int
    admins: int
    members: int
    active: int
    pending: int
    total_tasks: int


# Update forward references
UserWithProjects.model_rebuild()
ProjectWithDetails.model_rebuild()
