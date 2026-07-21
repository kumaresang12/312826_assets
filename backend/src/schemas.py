"""Pydantic v2 models for Planify API."""

from datetime import date, datetime
from enum import Enum
from typing import Optional

from pydantic import BaseModel, EmailStr, Field


class ProjectStatus(str, Enum):
    ON_TRACK = "on_track"
    AT_RISK = "at_risk"
    PLANNING = "planning"
    OVERDUE = "overdue"


class UserRole(str, Enum):
    ADMIN = "admin"
    MEMBER = "member"


class UserStatus(str, Enum):
    ACTIVE = "active"
    PENDING = "pending"


class TaskStatus(str, Enum):
    COMPLETED = "completed"
    IN_PROGRESS = "in_progress"
    OVERDUE = "overdue"
    TODO = "todo"


# ============ USER MODELS ============


class UserBase(BaseModel):
    full_name: str = Field(..., min_length=1, max_length=255)
    email: str = Field(..., min_length=1, max_length=255)
    role: UserRole = UserRole.MEMBER
    status: UserStatus = UserStatus.ACTIVE
    avatar_color: Optional[str] = Field(None, pattern=r"^#[0-9A-Fa-f]{6}$")


class UserCreate(UserBase):
    pass


class UserUpdate(BaseModel):
    full_name: Optional[str] = Field(None, min_length=1, max_length=255)
    email: Optional[str] = Field(None, min_length=1, max_length=255)
    role: Optional[UserRole] = None
    status: Optional[UserStatus] = None
    avatar_color: Optional[str] = Field(None, pattern=r"^#[0-9A-Fa-f]{6}$")


class UserSummary(BaseModel):
    """Minimal user info for embedding in other responses."""

    id: str
    full_name: str
    email: str
    avatar_color: Optional[str] = None
    initials: str


class User(UserBase):
    id: str
    joined_at: date
    created_at: datetime
    updated_at: datetime
    initials: str = ""

    class Config:
        from_attributes = True


class UserWithProjects(User):
    """User with assigned projects and task counts."""

    assigned_projects: list["ProjectSummary"] = []
    task_count: int = 0


# ============ PROJECT MODELS ============


class ProjectBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = None
    status: ProjectStatus = ProjectStatus.PLANNING
    due_date: Optional[date] = None


class ProjectCreate(ProjectBase):
    member_ids: list[str] = []


class ProjectUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = None
    status: Optional[ProjectStatus] = None
    due_date: Optional[date] = None
    member_ids: Optional[list[str]] = None


class ProjectSummary(BaseModel):
    """Minimal project info for embedding in other responses."""

    id: str
    name: str
    status: ProjectStatus
    due_date: Optional[date] = None


class TaskSummary(BaseModel):
    """Task counts for a project."""

    completed: int = 0
    in_progress: int = 0
    overdue: int = 0
    total: int = 0


class Project(ProjectBase):
    id: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class ProjectWithDetails(Project):
    """Project with members and task info."""

    members: list[UserSummary] = []
    tasks_completed: int = 0
    tasks_total: int = 0
    progress: int = 0
    task_summary: TaskSummary = TaskSummary()


# ============ TASK MODELS ============


class TaskBase(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    status: TaskStatus = TaskStatus.TODO
    due_date: Optional[date] = None


class TaskCreate(TaskBase):
    project_id: str
    assignee_id: Optional[str] = None


class Task(TaskBase):
    id: str
    project_id: str
    assignee_id: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


# ============ STATISTICS MODELS ============


class ProjectStats(BaseModel):
    total: int = 0
    on_track: int = 0
    at_risk: int = 0
    planning: int = 0
    overdue: int = 0
    total_tasks: int = 0


class UserStats(BaseModel):
    total: int = 0
    admins: int = 0
    members: int = 0
    active: int = 0
    pending: int = 0
    total_tasks: int = 0


# ============ PROJECT ASSIGNMENT MODELS ============


class ProjectAssignment(BaseModel):
    """Project info for user assignment view."""

    id: str
    name: str
    status: ProjectStatus
    due_date: Optional[date] = None
    tasks_completed: int = 0
    tasks_total: int = 0
    assigned: bool = False


class UpdateUserProjects(BaseModel):
    project_ids: list[str]


# Forward reference resolution
UserWithProjects.model_rebuild()
