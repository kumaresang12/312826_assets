"""Pydantic models for Planify."""

from datetime import date, datetime
from enum import Enum
from typing import Optional

from pydantic import BaseModel, EmailStr, Field


class ProjectStatus(str, Enum):
    ON_TRACK = "on_track"
    AT_RISK = "at_risk"
    OVERDUE = "overdue"
    PLANNING = "planning"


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
    PENDING = "pending"


# ========================
# Base models for response
# ========================


class TaskBase(BaseModel):
    id: str
    project_id: str
    assignee_id: Optional[str] = None
    title: str
    status: TaskStatus
    due_date: Optional[date] = None
    created_at: datetime
    updated_at: datetime


class UserBase(BaseModel):
    id: str
    full_name: str
    email: str
    role: UserRole
    status: UserStatus
    avatar_color: str
    joined_at: datetime
    created_at: datetime
    updated_at: datetime


class UserSummary(BaseModel):
    """Minimal user info for project member lists."""
    id: str
    full_name: str
    email: str
    avatar_color: str
    initials: str


class ProjectSummary(BaseModel):
    """Minimal project info for user assignment lists."""
    id: str
    name: str
    status: ProjectStatus
    due_date: Optional[date] = None
    task_count: int
    completed_task_count: int


class Project(BaseModel):
    id: str
    name: str
    description: Optional[str] = None
    status: ProjectStatus
    due_date: Optional[date] = None
    created_at: datetime
    updated_at: datetime
    members: list[UserSummary] = []
    task_count: int = 0
    completed_task_count: int = 0
    in_progress_task_count: int = 0
    overdue_task_count: int = 0
    progress_percentage: int = 0


class User(BaseModel):
    id: str
    full_name: str
    email: str
    role: UserRole
    status: UserStatus
    avatar_color: str
    joined_at: datetime
    created_at: datetime
    updated_at: datetime
    assigned_projects: list[ProjectSummary] = []
    task_count: int = 0


# ========================
# Request models
# ========================


class CreateProjectRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    status: ProjectStatus = ProjectStatus.PLANNING
    due_date: Optional[date] = None
    member_ids: list[str] = []


class UpdateProjectRequest(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    status: Optional[ProjectStatus] = None
    due_date: Optional[date] = None
    member_ids: Optional[list[str]] = None


class CreateUserRequest(BaseModel):
    full_name: str = Field(..., min_length=1, max_length=100)
    email: EmailStr
    role: UserRole = UserRole.MEMBER
    status: UserStatus = UserStatus.PENDING
    avatar_color: str = "#6366F1"
    project_ids: list[str] = []


class UpdateUserRequest(BaseModel):
    full_name: Optional[str] = Field(None, min_length=1, max_length=100)
    email: Optional[EmailStr] = None
    role: Optional[UserRole] = None
    status: Optional[UserStatus] = None
    avatar_color: Optional[str] = None
    project_ids: Optional[list[str]] = None


class AssignProjectsRequest(BaseModel):
    project_ids: list[str]


# ========================
# Response models
# ========================


class ProjectListResponse(BaseModel):
    projects: list[Project]
    total: int


class UserListResponse(BaseModel):
    users: list[User]
    total: int


class TaskSummary(BaseModel):
    completed: int
    in_progress: int
    overdue: int
    pending: int
    total: int


class ProjectsSummary(BaseModel):
    total_projects: int
    on_track: int
    at_risk: int
    overdue: int
    planning: int
    total_tasks: int


class UsersSummary(BaseModel):
    total_users: int
    admins: int
    members: int
    active: int
    pending: int
    total_tasks: int


class MessageResponse(BaseModel):
    message: str
