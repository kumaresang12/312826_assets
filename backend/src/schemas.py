"""Pydantic schemas for AIRE Worklist."""
from datetime import date, datetime
from enum import Enum
from typing import Optional

from pydantic import BaseModel, EmailStr, Field


class UserRole(str, Enum):
    """User role enum."""
    ADMIN = "Admin"
    MEMBER = "Member"


class UserStatus(str, Enum):
    """User status enum."""
    ACTIVE = "Active"
    INACTIVE = "Inactive"
    PENDING = "Pending"


class ProjectStatus(str, Enum):
    """Project status enum."""
    ON_TRACK = "On track"
    AT_RISK = "At risk"
    PLANNING = "Planning"
    OVERDUE = "Overdue"


class TaskStatus(str, Enum):
    """Task status enum."""
    COMPLETED = "Completed"
    IN_PROGRESS = "In Progress"
    OVERDUE = "Overdue"
    TODO = "Todo"


# ========== User Schemas ==========

class UserBase(BaseModel):
    """Base user schema."""
    fullName: str = Field(..., min_length=1, max_length=100)
    email: EmailStr
    role: UserRole = UserRole.MEMBER
    status: UserStatus = UserStatus.ACTIVE
    avatarColor: str = "#818CF8"


class UserCreate(UserBase):
    """Schema for creating a user."""
    pass


class UserUpdate(BaseModel):
    """Schema for updating a user."""
    fullName: Optional[str] = Field(None, min_length=1, max_length=100)
    email: Optional[EmailStr] = None
    role: Optional[UserRole] = None
    status: Optional[UserStatus] = None
    avatarColor: Optional[str] = None


class User(UserBase):
    """User response schema."""
    id: str
    joinedAt: datetime
    createdAt: datetime
    updatedAt: datetime

    model_config = {"from_attributes": True}


class UserWithProjects(User):
    """User response schema with project assignments."""
    assignedProjects: list["ProjectSummary"] = []
    taskCount: int = 0


# ========== Project Schemas ==========

class ProjectBase(BaseModel):
    """Base project schema."""
    name: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = None
    status: ProjectStatus = ProjectStatus.PLANNING
    dueDate: Optional[date] = None


class ProjectCreate(ProjectBase):
    """Schema for creating a project."""
    memberIds: list[str] = []


class ProjectUpdate(BaseModel):
    """Schema for updating a project."""
    name: Optional[str] = Field(None, min_length=1, max_length=200)
    description: Optional[str] = None
    status: Optional[ProjectStatus] = None
    dueDate: Optional[date] = None
    memberIds: Optional[list[str]] = None


class Project(ProjectBase):
    """Project response schema."""
    id: str
    createdAt: datetime
    updatedAt: datetime

    model_config = {"from_attributes": True}


class ProjectSummary(BaseModel):
    """Minimal project info for user assignment lists."""
    id: str
    name: str
    status: ProjectStatus
    dueDate: Optional[date] = None
    taskCount: int = 0
    completedTaskCount: int = 0


class MemberSummary(BaseModel):
    """Member summary for project lists."""
    id: str
    fullName: str
    initials: str
    avatarColor: str


class TaskSummary(BaseModel):
    """Task summary for projects."""
    completed: int
    inProgress: int
    overdue: int
    total: int


class ProjectWithDetails(Project):
    """Project with members and task summary."""
    members: list[MemberSummary] = []
    taskSummary: TaskSummary
    completedTasks: int = 0
    totalTasks: int = 0
    progressPercent: int = 0


# ========== Task Schemas ==========

class TaskBase(BaseModel):
    """Base task schema."""
    title: str = Field(..., min_length=1, max_length=500)
    status: TaskStatus = TaskStatus.TODO
    projectId: str
    assigneeId: Optional[str] = None


class TaskCreate(TaskBase):
    """Schema for creating a task."""
    pass


class Task(TaskBase):
    """Task response schema."""
    id: str
    createdAt: datetime
    updatedAt: datetime

    model_config = {"from_attributes": True}


# ========== Project Member Schemas ==========

class ProjectMemberCreate(BaseModel):
    """Schema for adding a member to a project."""
    userId: str


class ProjectMember(BaseModel):
    """Project member response schema."""
    id: str
    userId: str
    projectId: str
    assignedAt: datetime

    model_config = {"from_attributes": True}


# ========== Statistics Schemas ==========

class ProjectStats(BaseModel):
    """Project statistics for footer."""
    total: int
    onTrack: int
    atRisk: int
    planning: int
    overdue: int
    totalTasks: int


class UserStats(BaseModel):
    """User statistics for footer."""
    total: int
    admins: int
    members: int
    active: int
    pending: int
    totalTasks: int


# Fix forward references
UserWithProjects.model_rebuild()
