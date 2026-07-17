from pydantic import BaseModel, Field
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
    pending = "pending"
    inactive = "inactive"


class TaskSummary(BaseModel):
    total: int = Field(ge=0)
    completed: int = Field(ge=0)
    in_progress: int = Field(ge=0)
    overdue: int = Field(ge=0)


class ProjectMemberSummary(BaseModel):
    id: str
    full_name: Optional[str] = None
    email: str
    avatar_color: Optional[str] = None


class ProjectMemberDetail(BaseModel):
    id: str
    full_name: Optional[str] = None
    email: str
    avatar_color: Optional[str] = None
    assigned_at: datetime


class ProjectListItem(BaseModel):
    id: str
    name: str
    status: ProjectStatus
    due_date: Optional[date] = None
    members: List[ProjectMemberSummary]
    task_summary: TaskSummary
    progress: int = Field(ge=0, le=100)
    created_at: datetime
    updated_at: datetime


class ProjectDetail(BaseModel):
    id: str
    name: str
    description: Optional[str] = None
    status: ProjectStatus
    due_date: Optional[date] = None
    members: List[ProjectMemberDetail]
    task_summary: TaskSummary
    progress: int = Field(ge=0, le=100)
    created_at: datetime
    updated_at: datetime


class CreateProjectRequest(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    status: ProjectStatus = ProjectStatus.planning
    due_date: Optional[date] = None
    member_ids: List[str] = Field(default_factory=list)


class UpdateProjectRequest(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    status: Optional[ProjectStatus] = None
    due_date: Optional[date] = None
    member_ids: Optional[List[str]] = None


class PaginationInfo(BaseModel):
    page: int = Field(ge=1)
    page_size: int = Field(ge=1)
    total_items: int = Field(ge=0)
    total_pages: int = Field(ge=0)


class ProjectListResponse(BaseModel):
    items: List[ProjectListItem]
    pagination: PaginationInfo


class AddMemberRequest(BaseModel):
    user_id: str


class AddMemberResponse(BaseModel):
    project_id: str
    user_id: str
    assigned_at: datetime


class UserProjectSummary(BaseModel):
    id: str
    name: str


class UserProjectDetail(BaseModel):
    id: str
    name: str
    status: ProjectStatus
    due_date: Optional[date] = None
    task_count: int = Field(ge=0)
    assigned_at: datetime


class UserListItem(BaseModel):
    id: str
    full_name: Optional[str] = None
    email: str
    role: UserRole
    status: UserStatus
    avatar_color: Optional[str] = None
    assigned_projects: List[UserProjectSummary]
    task_count: int = Field(ge=0)
    joined_at: Optional[datetime] = None
    invitation_sent_at: Optional[datetime] = None
    created_at: datetime
    updated_at: Optional[datetime] = None


class UserDetail(BaseModel):
    id: str
    full_name: Optional[str] = None
    email: str
    role: UserRole
    status: UserStatus
    avatar_color: Optional[str] = None
    assigned_projects: List[UserProjectDetail]
    task_count: int = Field(ge=0)
    joined_at: Optional[datetime] = None
    invitation_sent_at: Optional[datetime] = None
    created_at: datetime
    updated_at: Optional[datetime] = None


class InviteUserRequest(BaseModel):
    email: str = Field(max_length=255)
    full_name: Optional[str] = Field(default=None, max_length=100)
    role: UserRole = UserRole.member
    avatar_color: Optional[str] = None
    project_ids: List[str] = Field(default_factory=list)


class UpdateUserRequest(BaseModel):
    full_name: Optional[str] = Field(default=None, max_length=100)
    email: Optional[str] = Field(default=None, max_length=255)
    role: Optional[UserRole] = None
    status: Optional[UserStatus] = None
    avatar_color: Optional[str] = None
    project_ids: Optional[List[str]] = None


class UserListResponse(BaseModel):
    items: List[UserListItem]
    pagination: PaginationInfo


class ResendInviteResponse(BaseModel):
    message: str
    invitation_sent_at: datetime


class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None


class HealthResponse(BaseModel):
    status: str
