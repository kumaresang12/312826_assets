"""Pydantic schemas for request/response validation."""
from datetime import datetime, date
from typing import Optional, List, Any, Literal
from pydantic import BaseModel, ConfigDict, Field


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Pagination
class PaginationMeta(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    page: int
    page_size: int
    total_items: int
    total_pages: int


# User Schemas
class UserCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: str = Field(..., max_length=255)
    full_name: str = Field(..., max_length=100)
    role: Literal["admin", "project_manager", "team_lead", "team_member"]
    avatar_url: Optional[str] = Field(None, max_length=500)


class UserUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    full_name: Optional[str] = Field(None, max_length=100)
    role: Optional[Literal["admin", "project_manager", "team_lead", "team_member"]] = None
    avatar_url: Optional[str] = Field(None, max_length=500)
    is_active: Optional[bool] = None


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    full_name: str
    role: Literal["admin", "project_manager", "team_lead", "team_member"]
    avatar_url: Optional[str] = None
    is_active: bool
    created_at: datetime
    updated_at: datetime


class UserListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[UserResponse]
    meta: PaginationMeta


# Team Schemas
class TeamCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(None, max_length=500)
    lead_id: Optional[str] = None


class TeamUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(None, max_length=100)
    description: Optional[str] = Field(None, max_length=500)
    lead_id: Optional[str] = None


class TeamResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    lead_id: Optional[str] = None
    lead_name: Optional[str] = None
    member_count: int
    created_at: datetime
    updated_at: datetime


class TeamListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TeamResponse]
    meta: PaginationMeta


# Team Member Schemas
class TeamMemberAddRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    user_id: str


class TeamMemberResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    team_id: str
    user_id: str
    user_name: str
    user_email: str
    user_role: str
    joined_at: datetime


class TeamMemberListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TeamMemberResponse]


# Project Schemas
class ProjectCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=150)
    description: Optional[str] = Field(None, max_length=2000)
    status: Optional[Literal["active", "on_hold", "completed", "archived"]] = "active"
    owner_id: Optional[str] = None
    team_id: Optional[str] = None
    start_date: Optional[date] = None
    target_date: Optional[date] = None


class ProjectUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(None, max_length=150)
    description: Optional[str] = Field(None, max_length=2000)
    status: Optional[Literal["active", "on_hold", "completed", "archived"]] = None
    owner_id: Optional[str] = None
    team_id: Optional[str] = None
    start_date: Optional[date] = None
    target_date: Optional[date] = None


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    status: Literal["active", "on_hold", "completed", "archived"]
    owner_id: Optional[str] = None
    owner_name: Optional[str] = None
    team_id: Optional[str] = None
    team_name: Optional[str] = None
    start_date: Optional[date] = None
    target_date: Optional[date] = None
    task_count: int
    completed_task_count: int
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProjectResponse]
    meta: PaginationMeta


# Task Schemas
class TaskCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(None, max_length=10000)
    status: Optional[Literal["todo", "in_progress", "in_review", "blocked", "completed", "archived"]] = "todo"
    priority: Optional[Literal["low", "medium", "high", "urgent"]] = "medium"
    project_id: Optional[str] = None
    team_id: Optional[str] = None
    created_by_id: str
    assignee_id: Optional[str] = None
    due_date: Optional[date] = None
    estimated_hours: Optional[float] = Field(None, ge=0)


class TaskUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(None, max_length=200)
    description: Optional[str] = Field(None, max_length=10000)
    status: Optional[Literal["todo", "in_progress", "in_review", "blocked", "completed", "archived"]] = None
    priority: Optional[Literal["low", "medium", "high", "urgent"]] = None
    project_id: Optional[str] = None
    team_id: Optional[str] = None
    assignee_id: Optional[str] = None
    due_date: Optional[date] = None
    estimated_hours: Optional[float] = Field(None, ge=0)


class TaskAssignmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_id: str
    user_id: str
    user_name: str
    user_email: str
    assigned_by_id: Optional[str] = None
    assigned_by_name: Optional[str] = None
    assigned_at: datetime


class TaskWatcherResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_id: str
    user_id: str
    user_name: str
    user_email: str
    added_at: datetime


class TaskDependencyResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_id: str
    depends_on_task_id: str
    depends_on_task_title: str
    depends_on_task_status: str
    dependency_type: Literal["blocks", "related"]
    created_at: datetime


class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_number: str
    title: str
    description: Optional[str] = None
    status: Literal["todo", "in_progress", "in_review", "blocked", "completed", "archived"]
    priority: Literal["low", "medium", "high", "urgent"]
    project_id: Optional[str] = None
    project_name: Optional[str] = None
    team_id: Optional[str] = None
    team_name: Optional[str] = None
    created_by_id: str
    created_by_name: str
    assignee_id: Optional[str] = None
    assignee_name: Optional[str] = None
    due_date: Optional[date] = None
    is_overdue: bool
    estimated_hours: Optional[float] = None
    comment_count: int
    attachment_count: int
    created_at: datetime
    updated_at: datetime


class TaskDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_number: str
    title: str
    description: Optional[str] = None
    status: Literal["todo", "in_progress", "in_review", "blocked", "completed", "archived"]
    priority: Literal["low", "medium", "high", "urgent"]
    project_id: Optional[str] = None
    project_name: Optional[str] = None
    team_id: Optional[str] = None
    team_name: Optional[str] = None
    created_by_id: str
    created_by_name: str
    assignee_id: Optional[str] = None
    assignee_name: Optional[str] = None
    due_date: Optional[date] = None
    is_overdue: bool
    estimated_hours: Optional[float] = None
    assignments: List[TaskAssignmentResponse]
    watchers: List[TaskWatcherResponse]
    dependencies: List[TaskDependencyResponse]
    dependents: List[TaskDependencyResponse]
    comment_count: int
    attachment_count: int
    created_at: datetime
    updated_at: datetime


class TaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskResponse]
    meta: PaginationMeta


class TaskBulkUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    task_ids: List[str] = Field(..., min_length=1, max_length=50)
    status: Optional[Literal["todo", "in_progress", "in_review", "blocked", "completed", "archived"]] = None
    priority: Optional[Literal["low", "medium", "high", "urgent"]] = None
    assignee_id: Optional[str] = None
    due_date: Optional[date] = None


class TaskBulkUpdateResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    updated_count: int
    task_ids: List[str]


class TaskBulkDeleteRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    task_ids: List[str] = Field(..., min_length=1, max_length=50)


class TaskBulkDeleteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    deleted_count: int


# Task Assignment Schemas
class TaskAssignmentCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    user_id: str
    assigned_by_id: Optional[str] = None


class TaskAssignmentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskAssignmentResponse]


# Task Comment Schemas
class TaskCommentCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    content: str = Field(..., max_length=5000)
    author_id: str
    mentions: Optional[List[str]] = None


class TaskCommentUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    content: str = Field(..., max_length=5000)


class TaskCommentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_id: str
    content: str
    author_id: str
    author_name: str
    author_avatar_url: Optional[str] = None
    mentions: List[str]
    is_edited: bool
    created_at: datetime
    updated_at: datetime


class TaskCommentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskCommentResponse]
    meta: PaginationMeta


# Task Attachment Schemas
class TaskAttachmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_id: str
    file_name: str
    file_size: int
    mime_type: str
    uploaded_by_id: str
    uploaded_by_name: str
    download_url: str
    created_at: datetime


class TaskAttachmentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskAttachmentResponse]


# Task Watcher Schemas
class TaskWatcherAddRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    user_id: str


class TaskWatcherListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskWatcherResponse]


# Task Dependency Schemas
class TaskDependencyCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    depends_on_task_id: str
    dependency_type: Optional[Literal["blocks", "related"]] = "blocks"


class TaskDependencyListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskDependencyResponse]


# Task Activity Schemas
class TaskActivityResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_id: str
    actor_id: str
    actor_name: str
    action: Literal["created", "updated", "status_changed", "assigned", "unassigned", "commented", "attachment_added", "attachment_removed", "watcher_added", "watcher_removed", "dependency_added", "dependency_removed"]
    field_changed: Optional[str] = None
    old_value: Optional[str] = None
    new_value: Optional[str] = None
    created_at: datetime


class TaskActivityListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskActivityResponse]
    meta: PaginationMeta


# Dashboard Schemas
class TasksByStatus(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    todo: int = 0
    in_progress: int = 0
    in_review: int = 0
    blocked: int = 0
    completed: int = 0


class TasksByPriority(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    low: int = 0
    medium: int = 0
    high: int = 0
    urgent: int = 0


class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_tasks: int
    tasks_by_status: TasksByStatus
    tasks_by_priority: TasksByPriority
    overdue_tasks: int
    due_this_week: int
    completed_this_week: int
    unassigned_tasks: int


class RecentActivityResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskActivityResponse]


# Notification Schemas
class NotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    type: Literal["task_assigned", "task_updated", "comment_added", "mention", "due_soon", "overdue"]
    title: str
    message: str
    task_id: Optional[str] = None
    task_title: Optional[str] = None
    is_read: bool
    created_at: datetime


class NotificationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[NotificationResponse]
    meta: PaginationMeta
    unread_count: int


class MarkAllReadRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    user_id: str


class MarkAllReadResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    marked_count: int


# Marketplace Schemas
class MarketplaceItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: str
    category: Literal["template", "integration", "tool", "service"]
    icon_url: Optional[str] = None
    is_installed: bool
    created_at: datetime


class MarketplaceItemListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MarketplaceItemResponse]
    meta: PaginationMeta


# Email Settings Schemas
class EmailSettingsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    notify_on_assignment: bool
    notify_on_status_change: bool
    notify_on_comment: bool
    notify_on_mention: bool
    notify_on_due_soon: bool
    due_soon_days: int
    digest_frequency: Literal["none", "daily", "weekly"]
    updated_at: datetime


class EmailSettingsUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    user_id: str
    notify_on_assignment: Optional[bool] = None
    notify_on_status_change: Optional[bool] = None
    notify_on_comment: Optional[bool] = None
    notify_on_mention: Optional[bool] = None
    notify_on_due_soon: Optional[bool] = None
    due_soon_days: Optional[int] = Field(None, ge=1, le=7)
    digest_frequency: Optional[Literal["none", "daily", "weekly"]] = None


# Archive Tasks Response
class ArchiveTasksResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    archived_count: int