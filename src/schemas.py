from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime, date


class PaginationMeta(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    page: int
    page_size: int
    total_count: int
    total_pages: int


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# User schemas
class UserBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: str = Field(max_length=255)
    full_name: str = Field(max_length=150)
    avatar_url: Optional[str] = Field(default=None, max_length=500)
    role: Literal["admin", "project_manager", "team_lead", "team_member"]
    is_active: bool = True


class UserCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: str = Field(max_length=255)
    full_name: str = Field(max_length=150)
    avatar_url: Optional[str] = Field(default=None, max_length=500)
    role: Literal["admin", "project_manager", "team_lead", "team_member"]
    is_active: bool = True


class UserUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    full_name: Optional[str] = Field(default=None, max_length=150)
    avatar_url: Optional[str] = Field(default=None, max_length=500)
    role: Optional[Literal["admin", "project_manager", "team_lead", "team_member"]] = None
    is_active: Optional[bool] = None


class User(UserBase):
    id: str
    created_at: datetime
    updated_at: datetime


class UserListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[User]
    meta: PaginationMeta


# Team schemas
class TeamBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    lead_id: Optional[str] = None


class TeamCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    lead_id: Optional[str] = None


class TeamUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    lead_id: Optional[str] = None


class Team(TeamBase):
    id: str
    lead: Optional[User] = None
    member_count: int = 0
    created_at: datetime
    updated_at: datetime


class TeamListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[Team]
    meta: PaginationMeta


class TeamMemberAdd(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    user_id: str


class TeamMember(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    team_id: str
    user_id: str
    user: Optional[User] = None
    joined_at: datetime


class TeamMemberListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TeamMember]


# Project schemas
class ProjectBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=150)
    description: Optional[str] = Field(default=None, max_length=2000)
    status: Literal["planning", "active", "on_hold", "completed", "archived"] = "planning"
    owner_id: str
    start_date: Optional[date] = None
    end_date: Optional[date] = None


class ProjectCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=150)
    description: Optional[str] = Field(default=None, max_length=2000)
    status: Literal["planning", "active", "on_hold", "completed", "archived"] = "planning"
    owner_id: str
    start_date: Optional[date] = None
    end_date: Optional[date] = None


class ProjectUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=150)
    description: Optional[str] = Field(default=None, max_length=2000)
    status: Optional[Literal["planning", "active", "on_hold", "completed", "archived"]] = None
    owner_id: Optional[str] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None


class Project(ProjectBase):
    id: str
    owner: Optional[User] = None
    task_count: int = 0
    completed_task_count: int = 0
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[Project]
    meta: PaginationMeta


# Task schemas
class TaskBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(max_length=200)
    description: Optional[str] = Field(default=None, max_length=5000)
    status: Literal["todo", "in_progress", "in_review", "blocked", "completed", "cancelled"] = "todo"
    priority: Literal["low", "medium", "high", "urgent"] = "medium"
    project_id: Optional[str] = None
    created_by_id: str
    due_date: Optional[date] = None
    estimated_hours: Optional[float] = Field(default=None, ge=0)
    actual_hours: Optional[float] = Field(default=None, ge=0)
    tags: List[str] = []


class TaskCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(max_length=200)
    description: Optional[str] = Field(default=None, max_length=5000)
    status: Literal["todo", "in_progress", "in_review", "blocked", "completed", "cancelled"] = "todo"
    priority: Literal["low", "medium", "high", "urgent"] = "medium"
    project_id: Optional[str] = None
    created_by_id: str
    due_date: Optional[date] = None
    estimated_hours: Optional[float] = Field(default=None, ge=0)
    assignee_ids: List[str] = []
    tags: List[str] = []


class TaskUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=5000)
    status: Optional[Literal["todo", "in_progress", "in_review", "blocked", "completed", "cancelled"]] = None
    priority: Optional[Literal["low", "medium", "high", "urgent"]] = None
    project_id: Optional[str] = None
    due_date: Optional[date] = None
    estimated_hours: Optional[float] = Field(default=None, ge=0)
    actual_hours: Optional[float] = Field(default=None, ge=0)
    tags: Optional[List[str]] = None


class TaskStatusUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Literal["todo", "in_progress", "in_review", "blocked", "completed", "cancelled"]


class Task(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_number: str
    title: str
    description: Optional[str] = None
    status: str
    priority: str
    project_id: Optional[str] = None
    project: Optional[Project] = None
    created_by_id: str
    created_by: Optional[User] = None
    due_date: Optional[date] = None
    estimated_hours: Optional[float] = None
    actual_hours: Optional[float] = None
    is_overdue: bool = False
    assignees: List[User] = []
    tags: List[str] = []
    created_at: datetime
    updated_at: datetime


class TaskDependency(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_id: str
    depends_on_task_id: str
    depends_on_task: Optional["Task"] = None
    dependency_type: Literal["blocks", "blocked_by", "relates_to"]
    created_at: datetime


class TaskComment(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_id: str
    user_id: str
    user: Optional[User] = None
    content: str
    is_edited: bool = False
    created_at: datetime
    updated_at: datetime


class TaskAttachment(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_id: str
    file_name: str
    file_url: str
    file_size: int
    mime_type: str
    uploaded_by_id: str
    uploaded_by: Optional[User] = None
    created_at: datetime


class TaskDetail(Task):
    watchers: List[User] = []
    dependencies: List[TaskDependency] = []
    comments: List[TaskComment] = []
    attachments: List[TaskAttachment] = []


class TaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[Task]
    meta: PaginationMeta


# Task Assignment schemas
class TaskAssignmentCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    user_id: str
    assigned_by_id: str


class TaskAssignment(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_id: str
    user_id: str
    user: Optional[User] = None
    assigned_by_id: str
    assigned_by: Optional[User] = None
    assigned_at: datetime


class TaskAssignmentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskAssignment]


# Task Comment schemas
class TaskCommentCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    user_id: str
    content: str = Field(max_length=5000)


class TaskCommentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    content: str = Field(max_length=5000)


class TaskCommentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskComment]
    meta: PaginationMeta


# Task Attachment schemas
class TaskAttachmentCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    file_name: str = Field(max_length=255)
    file_url: str = Field(max_length=1000)
    file_size: int = Field(ge=0)
    mime_type: str = Field(max_length=100)
    uploaded_by_id: str


class TaskAttachmentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskAttachment]


# Task Watcher schemas
class TaskWatcherAdd(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    user_id: str


class TaskWatcher(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_id: str
    user_id: str
    user: Optional[User] = None
    created_at: datetime


class TaskWatcherListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskWatcher]


# Task Dependency schemas
class TaskDependencyAdd(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    depends_on_task_id: str
    dependency_type: Literal["blocks", "blocked_by", "relates_to"]


class TaskDependencyListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskDependency]


# Activity Log schemas
class ActivityLog(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_id: str
    user_id: str
    user: Optional[User] = None
    action: Literal["created", "updated", "status_changed", "assigned", "unassigned", "comment_added", "attachment_added", "attachment_removed", "watcher_added", "watcher_removed", "dependency_added", "dependency_removed"]
    field_changed: Optional[str] = None
    old_value: Optional[str] = None
    new_value: Optional[str] = None
    created_at: datetime


class ActivityLogListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ActivityLog]
    meta: PaginationMeta


# Worklist schemas
class WorklistSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_tasks: int
    overdue_count: int
    due_today_count: int
    due_this_week_count: int
    by_status: dict[str, int]
    by_priority: dict[str, int]


class WorklistResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[Task]
    meta: PaginationMeta
    summary: WorklistSummary


# Dashboard schemas
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_tasks: int
    tasks_completed_today: int
    tasks_completed_this_week: int
    overdue_tasks: int
    tasks_due_today: int
    tasks_due_this_week: int
    tasks_by_status: dict[str, int]
    tasks_by_priority: dict[str, int]
    recent_activity: List[ActivityLog]
    my_tasks_count: int
    unread_notifications: int


# Notification schemas
class Notification(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    type: Literal["task_assigned", "task_updated", "comment_added", "due_date_reminder", "mention"]
    title: str
    message: str
    task_id: Optional[str] = None
    is_read: bool = False
    created_at: datetime


class NotificationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[Notification]
    meta: PaginationMeta
    unread_count: int


class MarkAllReadRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    user_id: str


class MarkAllReadResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    updated_count: int


# Email Settings schemas
class EmailSettings(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    notify_on_assignment: bool = True
    notify_on_status_change: bool = True
    notify_on_comment: bool = True
    notify_on_mention: bool = True
    notify_on_due_date: bool = True
    due_date_reminder_days: int = Field(default=1, ge=1, le=7)
    digest_frequency: Literal["immediate", "daily", "weekly", "none"] = "immediate"
    created_at: datetime
    updated_at: datetime


class EmailSettingsUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    user_id: str
    notify_on_assignment: Optional[bool] = None
    notify_on_status_change: Optional[bool] = None
    notify_on_comment: Optional[bool] = None
    notify_on_mention: Optional[bool] = None
    notify_on_due_date: Optional[bool] = None
    due_date_reminder_days: Optional[int] = Field(default=None, ge=1, le=7)
    digest_frequency: Optional[Literal["immediate", "daily", "weekly", "none"]] = None


# Marketplace schemas
class MarketplaceItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: str
    category: Literal["template", "integration", "plugin", "service"]
    icon_url: Optional[str] = None
    author: str
    version: str
    rating: float = Field(default=0, ge=0, le=5)
    download_count: int = 0
    is_featured: bool = False
    created_at: datetime
    updated_at: datetime


class MarketplaceItemListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MarketplaceItem]
    meta: PaginationMeta