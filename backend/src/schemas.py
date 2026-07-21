"""Pydantic v2 schemas for Planify application."""
from datetime import date, datetime
from enum import Enum
from typing import Optional
import uuid

from pydantic import BaseModel, EmailStr, Field


class ProjectStatus(str, Enum):
    PLANNING = "Planning"
    ON_TRACK = "On track"
    AT_RISK = "At risk"
    OVERDUE = "Overdue"


class UserRole(str, Enum):
    ADMIN = "Admin"
    MEMBER = "Member"


class UserStatus(str, Enum):
    ACTIVE = "Active"
    PENDING = "Pending"


class TaskStatus(str, Enum):
    TODO = "To Do"
    IN_PROGRESS = "In Progress"
    COMPLETED = "Completed"


# ============ USER SCHEMAS ============

class UserBase(BaseModel):
    full_name: str = Field(..., min_length=1, max_length=255)
    email: EmailStr
    role: UserRole = UserRole.MEMBER
    status: UserStatus = UserStatus.PENDING
    avatar_color: str = Field(default="#6366F1")


class UserCreate(UserBase):
    pass


class UserUpdate(BaseModel):
    full_name: Optional[str] = Field(None, min_length=1, max_length=255)
    email: Optional[EmailStr] = None
    role: Optional[UserRole] = None
    status: Optional[UserStatus] = None
    avatar_color: Optional[str] = None


class User(UserBase):
    id: str
    joined_at: datetime
    created_at: datetime
    updated_at: datetime


class UserWithDetails(User):
    assigned_projects: list[str] = []  # Project names
    assigned_project_ids: list[str] = []  # Project IDs
    task_count: int = 0


# ============ PROJECT SCHEMAS ============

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


class Project(ProjectBase):
    id: str
    created_at: datetime
    updated_at: datetime


class ProjectMember(BaseModel):
    id: str
    initials: str
    full_name: str
    avatar_color: str


class TaskSummary(BaseModel):
    completed: int = 0
    in_progress: int = 0
    overdue: int = 0
    total: int = 0


class ProjectWithDetails(Project):
    members: list[ProjectMember] = []
    task_summary: TaskSummary = TaskSummary()
    progress: int = 0  # Percentage (0-100)


# ============ TASK SCHEMAS ============

class TaskBase(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = None
    status: TaskStatus = TaskStatus.TODO
    due_date: Optional[date] = None
    assignee_id: Optional[str] = None


class TaskCreate(TaskBase):
    project_id: str


class TaskUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = None
    status: Optional[TaskStatus] = None
    due_date: Optional[date] = None
    assignee_id: Optional[str] = None


class Task(TaskBase):
    id: str
    project_id: str
    created_at: datetime
    updated_at: datetime


# ============ PROJECT MEMBER ASSIGNMENT ============

class ProjectMemberAssignment(BaseModel):
    id: str
    project_id: str
    user_id: str
    assigned_at: datetime


class UserProjectAssignment(BaseModel):
    project_ids: list[str]


# ============ SUMMARY STATISTICS ============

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


# ============ RESPONSE MODELS ============

class ProjectsListResponse(BaseModel):
    projects: list[ProjectWithDetails]
    stats: ProjectStats


class UsersListResponse(BaseModel):
    users: list[UserWithDetails]
    stats: UserStats


class HealthResponse(BaseModel):
    status: str = "ok"
