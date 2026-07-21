from pydantic import BaseModel, Field, EmailStr
from typing import Optional, List
from datetime import datetime, date
from enum import Enum


class ProjectStatus(str, Enum):
    on_track = "on_track"
    at_risk = "at_risk"
    planning = "planning"
    overdue = "overdue"


class UserRole(str, Enum):
    admin = "admin"
    member = "member"


class UserStatus(str, Enum):
    active = "active"
    pending = "pending"


class ActivityType(str, Enum):
    project_created = "project_created"
    project_updated = "project_updated"
    user_joined = "user_joined"
    task_completed = "task_completed"


# Shared schemas
class PaginationMeta(BaseModel):
    page: int = 1
    page_size: int = 20
    total_items: int = 0
    total_pages: int = 0


class MemberSummary(BaseModel):
    id: str
    full_name: Optional[str] = None
    email: str
    avatar_color: str = "#6366f1"
    initials: str = ""


class ProjectSummary(BaseModel):
    id: str
    name: str
    status: ProjectStatus
    due_date: Optional[date] = None
    completed_tasks: int = 0
    total_tasks: int = 0


class TaskSummary(BaseModel):
    completed: int = 0
    in_progress: int = 0
    overdue: int = 0
    total: int = 0


class SuccessResponse(BaseModel):
    success: bool = True
    message: str = "Operation completed successfully"


class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None


# Project schemas
class CreateProjectRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = None
    status: ProjectStatus = ProjectStatus.planning
    due_date: Optional[date] = None
    member_ids: List[str] = Field(default_factory=list)


class UpdateProjectRequest(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = None
    status: Optional[ProjectStatus] = None
    due_date: Optional[date] = None
    member_ids: Optional[List[str]] = None


class ProjectResponse(BaseModel):
    id: str
    name: str
    description: Optional[str] = None
    status: ProjectStatus
    due_date: Optional[date] = None
    members: List[MemberSummary] = Field(default_factory=list)
    completed_tasks: int = 0
    total_tasks: int = 0
    progress: int = 0
    created_at: datetime
    updated_at: datetime


class ProjectDetailResponse(ProjectResponse):
    task_summary: TaskSummary = Field(default_factory=TaskSummary)


class ProjectListResponse(BaseModel):
    items: List[ProjectResponse] = Field(default_factory=list)
    pagination: PaginationMeta = Field(default_factory=PaginationMeta)


class ProjectStatsResponse(BaseModel):
    total: int = 0
    on_track: int = 0
    at_risk: int = 0
    planning: int = 0
    overdue: int = 0
    total_tasks: int = 0


class AddMemberRequest(BaseModel):
    user_id: str


# User schemas
class CreateUserRequest(BaseModel):
    full_name: Optional[str] = Field(None, max_length=255)
    email: EmailStr = Field(..., max_length=255)
    role: UserRole
    avatar_color: str = Field(default="#6366f1", max_length=7)


class UpdateUserRequest(BaseModel):
    full_name: Optional[str] = Field(None, max_length=255)
    email: Optional[EmailStr] = Field(None, max_length=255)
    role: Optional[UserRole] = None
    status: Optional[UserStatus] = None
    avatar_color: Optional[str] = Field(None, max_length=7)
    project_ids: Optional[List[str]] = None


class UserResponse(BaseModel):
    id: str
    full_name: Optional[str] = None
    email: str
    role: UserRole
    status: UserStatus
    avatar_color: str = "#6366f1"
    initials: str = ""
    assigned_projects: List[ProjectSummary] = Field(default_factory=list)
    task_count: int = 0
    joined_at: datetime
    created_at: datetime
    updated_at: datetime


class UserDetailResponse(UserResponse):
    all_projects: List[ProjectSummary] = Field(default_factory=list)


class UserListResponse(BaseModel):
    items: List[UserResponse] = Field(default_factory=list)
    pagination: PaginationMeta = Field(default_factory=PaginationMeta)


class UserStatsResponse(BaseModel):
    total: int = 0
    admins: int = 0
    members: int = 0
    active: int = 0
    pending: int = 0
    total_tasks: int = 0


# Dashboard schemas
class ActivityItem(BaseModel):
    id: str
    type: ActivityType
    description: str
    timestamp: datetime
    actor: Optional[MemberSummary] = None


class DashboardStatsResponse(BaseModel):
    total_projects: int = 0
    projects_on_track: int = 0
    projects_at_risk: int = 0
    projects_overdue: int = 0
    total_users: int = 0
    active_users: int = 0
    total_tasks: int = 0
    completed_tasks: int = 0
    overdue_tasks: int = 0
    recent_projects: List[ProjectSummary] = Field(default_factory=list)
    recent_activity: List[ActivityItem] = Field(default_factory=list)


# Settings schemas
class WorkspaceSettingsResponse(BaseModel):
    id: str
    name: str
    default_project_status: ProjectStatus = ProjectStatus.planning
    invitation_expiry_hours: int = 72
    allow_member_project_creation: bool = True
    created_at: datetime
    updated_at: datetime


class UpdateWorkspaceSettingsRequest(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    default_project_status: Optional[ProjectStatus] = None
    invitation_expiry_hours: Optional[int] = Field(None, ge=1, le=720)
    allow_member_project_creation: Optional[bool] = None
