from pydantic import BaseModel, Field, EmailStr
from typing import Optional, List
from datetime import datetime, date
from enum import Enum


class ProjectStatus(str, Enum):
    planning = "planning"
    on_track = "on_track"
    at_risk = "at_risk"
    completed = "completed"


class UserRole(str, Enum):
    admin = "admin"
    member = "member"


class UserStatus(str, Enum):
    active = "active"
    inactive = "inactive"
    pending = "pending"


class TaskStatus(str, Enum):
    todo = "todo"
    in_progress = "in_progress"
    completed = "completed"
    overdue = "overdue"


# Pagination
class PaginationMeta(BaseModel):
    page: int = Field(ge=1)
    page_size: int = Field(ge=1)
    total_items: int = Field(ge=0)
    total_pages: int = Field(ge=0)


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None


# User Summary (for nested responses)
class UserSummary(BaseModel):
    id: str
    full_name: str = Field(max_length=100)
    email: EmailStr
    avatar_color: Optional[str] = None


# Project Summary (for nested responses)
class ProjectSummary(BaseModel):
    id: str
    name: str = Field(max_length=100)
    status: ProjectStatus
    due_date: Optional[date] = None
    task_count: Optional[int] = Field(default=0, ge=0)
    completed_tasks: Optional[int] = Field(default=0, ge=0)


# Project with Assignment (for user edit form)
class ProjectWithAssignment(BaseModel):
    id: str
    name: str = Field(max_length=100)
    status: ProjectStatus
    due_date: Optional[date] = None
    task_count: int = Field(default=0, ge=0)
    completed_tasks: int = Field(default=0, ge=0)
    is_assigned: bool


# Task Summary (for project detail)
class TaskSummary(BaseModel):
    completed: int = Field(ge=0)
    in_progress: int = Field(ge=0)
    overdue: int = Field(ge=0)
    total: int = Field(ge=0)


# Project Requests
class ProjectCreateRequest(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    description: Optional[str] = None
    status: ProjectStatus = ProjectStatus.planning
    due_date: Optional[date] = None
    member_ids: Optional[List[str]] = None


class ProjectUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    description: Optional[str] = None
    status: Optional[ProjectStatus] = None
    due_date: Optional[date] = None
    member_ids: Optional[List[str]] = None


# Project Responses
class ProjectResponse(BaseModel):
    id: str
    tenant_id: str
    name: str = Field(max_length=100)
    description: Optional[str] = None
    status: ProjectStatus
    due_date: Optional[date] = None
    members: List[UserSummary] = []
    task_count: int = Field(default=0, ge=0)
    completed_tasks: int = Field(default=0, ge=0)
    progress_percentage: int = Field(default=0, ge=0, le=100)
    created_at: datetime
    updated_at: datetime


class ProjectDetailResponse(BaseModel):
    id: str
    tenant_id: str
    name: str = Field(max_length=100)
    description: Optional[str] = None
    status: ProjectStatus
    due_date: Optional[date] = None
    members: List[UserSummary] = []
    task_summary: TaskSummary
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    items: List[ProjectResponse]
    pagination: PaginationMeta


# Project Member
class ProjectMemberResponse(BaseModel):
    id: str
    project_id: str
    user_id: str
    assigned_at: datetime
    assigned_by: str


class AddProjectMemberRequest(BaseModel):
    user_id: str


# User Requests
class UserCreateRequest(BaseModel):
    full_name: str = Field(min_length=1, max_length=100)
    email: EmailStr = Field(max_length=255)
    role: UserRole = UserRole.member
    avatar_color: Optional[str] = Field(default=None, pattern=r"^#[0-9A-Fa-f]{6}$")


class UserUpdateRequest(BaseModel):
    full_name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    email: Optional[EmailStr] = Field(default=None, max_length=255)
    role: Optional[UserRole] = None
    status: Optional[UserStatus] = None
    avatar_color: Optional[str] = Field(default=None, pattern=r"^#[0-9A-Fa-f]{6}$")


# User Responses
class UserResponse(BaseModel):
    id: str
    tenant_id: str
    email: EmailStr
    full_name: str = Field(max_length=100)
    role: UserRole
    status: UserStatus
    avatar_color: Optional[str] = None
    joined_at: Optional[datetime] = None
    invited_at: datetime
    assigned_projects: List[ProjectSummary] = []
    task_count: int = Field(default=0, ge=0)
    created_at: datetime
    updated_at: datetime


class UserDetailResponse(BaseModel):
    id: str
    tenant_id: str
    email: EmailStr
    full_name: str = Field(max_length=100)
    role: UserRole
    status: UserStatus
    avatar_color: Optional[str] = None
    joined_at: Optional[datetime] = None
    invited_at: datetime
    assigned_projects: List[ProjectSummary] = []
    all_projects: List[ProjectWithAssignment] = []
    task_count: int = Field(default=0, ge=0)
    created_at: datetime
    updated_at: datetime


class UserListResponse(BaseModel):
    items: List[UserResponse]
    pagination: PaginationMeta


class UserProjectsResponse(BaseModel):
    projects: List[ProjectResponse]


class UpdateUserProjectsRequest(BaseModel):
    project_ids: List[str]


class ResendInviteResponse(BaseModel):
    message: str
    sent_at: datetime


# Task Requests
class TaskCreateRequest(BaseModel):
    project_id: str
    assigned_to: Optional[str] = None
    title: str = Field(min_length=1, max_length=200)
    status: TaskStatus = TaskStatus.todo
    due_date: Optional[date] = None


class TaskUpdateRequest(BaseModel):
    assigned_to: Optional[str] = None
    title: Optional[str] = Field(default=None, min_length=1, max_length=200)
    status: Optional[TaskStatus] = None
    due_date: Optional[date] = None


# Task Responses
class TaskResponse(BaseModel):
    id: str
    project_id: str
    project_name: Optional[str] = Field(default=None, max_length=100)
    assigned_to: Optional[str] = None
    assigned_user: Optional[UserSummary] = None
    title: str = Field(max_length=200)
    status: TaskStatus
    due_date: Optional[date] = None
    is_overdue: bool = False
    created_at: datetime
    updated_at: datetime


class TaskListResponse(BaseModel):
    items: List[TaskResponse]
    pagination: PaginationMeta


# Health Check
class HealthResponse(BaseModel):
    status: str
