"""Pydantic models for Planify API."""

from datetime import date, datetime
from enum import Enum
from typing import Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field


# Enums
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
    INACTIVE = "inactive"


class TaskStatus(str, Enum):
    TODO = "todo"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    OVERDUE = "overdue"


# User Models
class UserBase(BaseModel):
    full_name: str = Field(..., max_length=100)
    email: EmailStr
    role: UserRole = UserRole.MEMBER
    status: UserStatus = UserStatus.ACTIVE
    avatar_color: str = "#6366F1"


class UserCreate(UserBase):
    pass


class UserUpdate(BaseModel):
    full_name: Optional[str] = Field(None, max_length=100)
    email: Optional[EmailStr] = None
    role: Optional[UserRole] = None
    status: Optional[UserStatus] = None
    avatar_color: Optional[str] = None


class User(UserBase):
    id: str
    joined_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime
    
    model_config = ConfigDict(from_attributes=True)


class UserWithStats(User):
    assigned_projects: list[dict] = []
    task_count: int = 0


# Project Models
class ProjectBase(BaseModel):
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(None, max_length=500)
    status: ProjectStatus = ProjectStatus.PLANNING
    due_date: date


class ProjectCreate(ProjectBase):
    member_ids: list[str] = []


class ProjectUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    description: Optional[str] = Field(None, max_length=500)
    status: Optional[ProjectStatus] = None
    due_date: Optional[date] = None
    member_ids: Optional[list[str]] = None


class Project(ProjectBase):
    id: str
    created_by: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    
    model_config = ConfigDict(from_attributes=True)


class ProjectMember(BaseModel):
    user_id: str
    full_name: str
    initials: str
    avatar_color: str


class TaskSummary(BaseModel):
    completed: int = 0
    in_progress: int = 0
    overdue: int = 0
    total: int = 0


class ProjectWithStats(Project):
    members: list[ProjectMember] = []
    task_summary: TaskSummary = TaskSummary()
    progress_percent: int = 0


# Task Models
class TaskBase(BaseModel):
    title: str = Field(..., max_length=255)
    description: Optional[str] = None
    status: TaskStatus = TaskStatus.TODO
    due_date: Optional[date] = None


class TaskCreate(TaskBase):
    project_id: str
    assigned_to: Optional[str] = None


class TaskUpdate(BaseModel):
    title: Optional[str] = Field(None, max_length=255)
    description: Optional[str] = None
    status: Optional[TaskStatus] = None
    due_date: Optional[date] = None
    assigned_to: Optional[str] = None


class Task(TaskBase):
    id: str
    project_id: str
    assigned_to: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    
    model_config = ConfigDict(from_attributes=True)


# Invitation Models
class InvitationBase(BaseModel):
    email: EmailStr


class InvitationCreate(InvitationBase):
    pass


class Invitation(InvitationBase):
    id: str
    token: str
    invited_by: Optional[str] = None
    expires_at: datetime
    created_at: datetime
    
    model_config = ConfigDict(from_attributes=True)


# Statistics Models
class ProjectStats(BaseModel):
    total: int = 0
    on_track: int = 0
    at_risk: int = 0
    overdue: int = 0
    planning: int = 0
    total_tasks: int = 0


class UserStats(BaseModel):
    total: int = 0
    admins: int = 0
    members: int = 0
    active: int = 0
    pending: int = 0
    total_tasks: int = 0


# Assignment Models
class ProjectAssignment(BaseModel):
    project_id: str
    name: str
    status: ProjectStatus
    due_date: date
    completed_tasks: int = 0
    total_tasks: int = 0
