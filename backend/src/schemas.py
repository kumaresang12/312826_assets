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
    PENDING = "pending"


# --- User schemas ---

class UserBase(BaseModel):
    full_name: str
    email: EmailStr
    role: UserRole = UserRole.MEMBER
    status: UserStatus = UserStatus.ACTIVE
    avatar_color: str = "#818CF8"


class UserCreate(UserBase):
    pass


class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    email: Optional[EmailStr] = None
    role: Optional[UserRole] = None
    status: Optional[UserStatus] = None
    avatar_color: Optional[str] = None


class User(UserBase):
    id: str
    joined_at: datetime
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class UserWithProjects(User):
    assigned_projects: list["ProjectSummary"] = []
    task_count: int = 0


# --- Project schemas ---

class ProjectBase(BaseModel):
    name: str
    description: Optional[str] = None
    status: ProjectStatus = ProjectStatus.PLANNING
    due_date: Optional[date] = None


class ProjectCreate(ProjectBase):
    member_ids: list[str] = []


class ProjectUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    status: Optional[ProjectStatus] = None
    due_date: Optional[date] = None
    member_ids: Optional[list[str]] = None


class ProjectSummary(BaseModel):
    id: str
    name: str
    status: ProjectStatus
    due_date: Optional[date] = None
    task_count: int = 0
    completed_task_count: int = 0


class Project(ProjectBase):
    id: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class ProjectWithDetails(Project):
    members: list["UserSummary"] = []
    completed_tasks: int = 0
    in_progress_tasks: int = 0
    overdue_tasks: int = 0
    total_tasks: int = 0
    progress: int = 0


# --- Task schemas ---

class TaskBase(BaseModel):
    title: str
    status: TaskStatus = TaskStatus.PENDING
    project_id: str
    assignee_id: Optional[str] = None


class TaskCreate(TaskBase):
    pass


class TaskUpdate(BaseModel):
    title: Optional[str] = None
    status: Optional[TaskStatus] = None
    assignee_id: Optional[str] = None


class Task(TaskBase):
    id: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# --- Member schemas ---

class ProjectMemberAdd(BaseModel):
    user_id: str


class ProjectMember(BaseModel):
    id: str
    project_id: str
    user_id: str
    assigned_at: datetime


# --- Summary schemas ---

class UserSummary(BaseModel):
    id: str
    full_name: str
    email: str
    avatar_color: str
    initials: str


class ProjectStats(BaseModel):
    total_projects: int
    on_track: int
    at_risk: int
    planning: int
    overdue: int
    total_tasks: int


class UserStats(BaseModel):
    total_users: int
    admins: int
    members: int
    active: int
    pending: int
    total_tasks: int


# Forward references
ProjectSummary.model_rebuild()
UserWithProjects.model_rebuild()
ProjectWithDetails.model_rebuild()
