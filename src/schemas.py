from pydantic import BaseModel, Field, EmailStr
from typing import Optional, List
from enum import Enum
from datetime import date, datetime


class ProjectStatus(str, Enum):
    planning = "planning"
    on_track = "on_track"
    at_risk = "at_risk"
    overdue = "overdue"
    completed = "completed"


class UserRole(str, Enum):
    admin = "admin"
    member = "member"


class UserStatus(str, Enum):
    active = "active"
    pending = "pending"
    inactive = "inactive"


class TaskStatus(str, Enum):
    todo = "todo"
    in_progress = "in_progress"
    completed = "completed"


class ActivityAction(str, Enum):
    created = "created"
    updated = "updated"
    deleted = "deleted"
    assigned = "assigned"
    completed = "completed"


class EntityType(str, Enum):
    project = "project"
    task = "task"
    user = "user"


# Pagination
class PaginationMeta(BaseModel):
    page: int = 1
    page_size: int = 20
    total_items: int = 0
    total_pages: int = 0


# Project Member Response
class ProjectMemberResponse(BaseModel):
    id: str
    full_name: str
    email: str
    avatar_color: str
    initials: str


# Task Summary
class TaskSummary(BaseModel):
    total: int = 0
    completed: int = 0
    in_progress: int = 0
    overdue: int = 0


# Project Schemas
class ProjectCreateRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = Field(None, max_length=2000)
    status: ProjectStatus = ProjectStatus.planning
    due_date: Optional[date] = None
    member_ids: List[str] = []


class ProjectUpdateRequest(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=100)
    description: Optional[str] = Field(None, max_length=2000)
    status: Optional[ProjectStatus] = None
    due_date: Optional[date] = None
    member_ids: Optional[List[str]] = None


class ProjectResponse(BaseModel):
    id: str
    name: str
    description: Optional[str] = None
    status: ProjectStatus
    due_date: Optional[date] = None
    members: List[ProjectMemberResponse] = []
    task_summary: TaskSummary = TaskSummary()
    progress: int = 0
    created_at: datetime
    updated_at: datetime
    created_by: str


class ProjectListItem(BaseModel):
    id: str
    name: str
    status: ProjectStatus
    due_date: Optional[date] = None
    members: List[ProjectMemberResponse] = []
    tasks_completed: int = 0
    tasks_total: int = 0
    progress: int = 0


class ProjectListResponse(BaseModel):
    items: List[ProjectListItem] = []
    pagination: PaginationMeta = PaginationMeta()


class ProjectStatsResponse(BaseModel):
    total_projects: int = 0
    on_track: int = 0
    at_risk: int = 0
    overdue: int = 0
    planning: int = 0
    completed: int = 0
    total_tasks: int = 0


class ProjectMembershipResponse(BaseModel):
    id: str
    project_id: str
    user_id: str
    assigned_at: datetime
    assigned_by: str


class AddMemberRequest(BaseModel):
    user_id: str


class ProjectMembersResponse(BaseModel):
    members: List[ProjectMemberResponse] = []


# User Schemas
class UserProjectResponse(BaseModel):
    id: str
    name: str
    status: ProjectStatus
    due_date: Optional[date] = None
    tasks_completed: int = 0
    tasks_total: int = 0


class UserProjectBrief(BaseModel):
    id: str
    name: str


class UserCreateRequest(BaseModel):
    full_name: str = Field(..., min_length=1, max_length=100)
    email: EmailStr = Field(..., max_length=255)
    role: UserRole = UserRole.member
    avatar_color: str = Field(default="#4A90D9", pattern=r"^#[0-9A-Fa-f]{6}$")
    project_ids: List[str] = []


class UserUpdateRequest(BaseModel):
    full_name: Optional[str] = Field(None, min_length=1, max_length=100)
    email: Optional[EmailStr] = Field(None, max_length=255)
    role: Optional[UserRole] = None
    status: Optional[UserStatus] = None
    avatar_color: Optional[str] = Field(None, pattern=r"^#[0-9A-Fa-f]{6}$")


class UserResponse(BaseModel):
    id: str
    full_name: str
    email: str
    role: UserRole
    status: UserStatus
    avatar_color: str
    initials: str
    joined_at: datetime
    assigned_projects: List[UserProjectResponse] = []
    tasks_count: int = 0
    invited_by: Optional[str] = None
    invite_expiry: Optional[datetime] = None
    resend_count: int = 0


class UserListItem(BaseModel):
    id: str
    full_name: str
    email: str
    role: UserRole
    status: UserStatus
    avatar_color: str
    initials: str
    joined_at: datetime
    assigned_projects: List[UserProjectBrief] = []
    tasks_count: int = 0


class UserListResponse(BaseModel):
    items: List[UserListItem] = []
    pagination: PaginationMeta = PaginationMeta()


class UserStatsResponse(BaseModel):
    total_users: int = 0
    admins: int = 0
    members: int = 0
    active: int = 0
    pending: int = 0
    inactive: int = 0
    total_tasks: int = 0


class ResendInviteResponse(BaseModel):
    message: str
    resend_count: int


class UpdateUserProjectsRequest(BaseModel):
    project_ids: List[str]


class UserProjectsResponse(BaseModel):
    projects: List[UserProjectResponse] = []
    total_tasks_assigned: int = 0


# Task Schemas
class TaskCreateRequest(BaseModel):
    project_id: str
    title: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    status: TaskStatus = TaskStatus.todo
    assignee_id: Optional[str] = None
    due_date: Optional[date] = None


class TaskUpdateRequest(BaseModel):
    title: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    status: Optional[TaskStatus] = None
    assignee_id: Optional[str] = None
    due_date: Optional[date] = None


class TaskResponse(BaseModel):
    id: str
    project_id: str
    title: str
    description: Optional[str] = None
    status: TaskStatus
    assignee: Optional[ProjectMemberResponse] = None
    due_date: Optional[date] = None
    is_overdue: bool = False
    created_at: datetime
    updated_at: datetime


class TaskListResponse(BaseModel):
    items: List[TaskResponse] = []
    pagination: PaginationMeta = PaginationMeta()


# Dashboard Schemas
class UpcomingDeadline(BaseModel):
    id: str
    name: str
    type: str
    due_date: date
    status: str


class ProjectsByStatus(BaseModel):
    planning: int = 0
    on_track: int = 0
    at_risk: int = 0
    overdue: int = 0
    completed: int = 0


class DashboardStatsResponse(BaseModel):
    total_projects: int = 0
    total_users: int = 0
    total_tasks: int = 0
    tasks_completed_this_week: int = 0
    projects_by_status: ProjectsByStatus = ProjectsByStatus()
    upcoming_deadlines: List[UpcomingDeadline] = []


class ActivityResponse(BaseModel):
    id: str
    action: ActivityAction
    entity_type: EntityType
    entity_id: str
    entity_name: str
    user: ProjectMemberResponse
    details: Optional[str] = None
    created_at: datetime


class RecentActivityResponse(BaseModel):
    activities: List[ActivityResponse] = []


# Settings Schemas
class WorkspaceSettingsResponse(BaseModel):
    id: str
    name: str
    timezone: str
    date_format: str
    created_at: datetime
    updated_at: datetime


class WorkspaceSettingsUpdateRequest(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=100)
    timezone: Optional[str] = None
    date_format: Optional[str] = None


class NotificationPreferences(BaseModel):
    email_on_assignment: bool = True
    email_on_due_date: bool = True
    email_on_comment: bool = False


class ProfileResponse(BaseModel):
    id: str
    full_name: str
    email: str
    role: UserRole
    avatar_color: str
    initials: str
    notification_preferences: NotificationPreferences = NotificationPreferences()


class ProfileUpdateRequest(BaseModel):
    full_name: Optional[str] = Field(None, min_length=1, max_length=100)
    avatar_color: Optional[str] = Field(None, pattern=r"^#[0-9A-Fa-f]{6}$")
    notification_preferences: Optional[NotificationPreferences] = None


# Health Check
class HealthResponse(BaseModel):
    status: str = "healthy"
