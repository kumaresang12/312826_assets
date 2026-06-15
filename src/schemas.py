from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime, date


# Pagination
class PaginationMeta(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    page: int
    page_size: int
    total_items: int
    total_pages: int


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# User schemas
class UserCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: str = Field(..., max_length=255)
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    role: Literal["admin", "project_manager", "team_lead", "team_member"]
    avatar_url: Optional[str] = Field(default=None, max_length=500)
    is_active: bool = True


class UserUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    role: Optional[Literal["admin", "project_manager", "team_lead", "team_member"]] = None
    avatar_url: Optional[str] = Field(default=None, max_length=500)
    is_active: Optional[bool] = None


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    first_name: str
    last_name: str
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


# Team schemas
class TeamCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    lead_id: str


class TeamUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    lead_id: Optional[str] = None


class TeamResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    lead_id: str
    lead: Optional[UserResponse] = None
    member_count: int
    created_at: datetime
    updated_at: datetime


class TeamListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TeamResponse]
    meta: PaginationMeta


# Team Member schemas
class TeamMemberAddRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    user_id: str


class TeamMemberResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    team_id: str
    user_id: str
    user: Optional[UserResponse] = None
    joined_at: datetime


class TeamMemberListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TeamMemberResponse]


# Project schemas
class ProjectCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    owner_id: str
    status: Optional[Literal["planning", "active", "on_hold", "completed", "cancelled"]] = "planning"
    start_date: Optional[date] = None
    end_date: Optional[date] = None


class ProjectUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    owner_id: Optional[str] = None
    status: Optional[Literal["planning", "active", "on_hold", "completed", "cancelled"]] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    owner_id: str
    owner: Optional[UserResponse] = None
    status: Literal["planning", "active", "on_hold", "completed", "cancelled"]
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    task_count: int
    completed_task_count: int
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProjectResponse]
    meta: PaginationMeta


# Task Assignment schemas
class TaskAssignmentCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    user_id: str
    assigned_by_id: str
    role: Optional[Literal["primary", "reviewer", "collaborator"]] = "collaborator"


class TaskAssignmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_id: str
    user_id: str
    user: Optional[UserResponse] = None
    assigned_by_id: str
    assigned_by: Optional[UserResponse] = None
    role: Literal["primary", "reviewer", "collaborator"]
    assigned_at: datetime


class TaskAssignmentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskAssignmentResponse]


# Task Comment schemas
class TaskCommentCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    content: str = Field(..., max_length=5000)
    author_id: str


class TaskCommentUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    content: str = Field(..., max_length=5000)


class TaskCommentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_id: str
    author_id: str
    author: Optional[UserResponse] = None
    content: str
    is_edited: bool
    created_at: datetime
    updated_at: datetime


class TaskCommentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskCommentResponse]
    meta: PaginationMeta


# Task Attachment schemas
class TaskAttachmentCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    file_name: str = Field(..., max_length=255)
    file_url: str = Field(..., max_length=1000)
    file_size: int = Field(..., ge=0)
    file_type: Optional[str] = Field(default=None, max_length=100)
    uploaded_by_id: str


class TaskAttachmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_id: str
    file_name: str
    file_url: str
    file_size: int
    file_type: Optional[str] = None
    uploaded_by_id: str
    uploaded_by: Optional[UserResponse] = None
    uploaded_at: datetime


class TaskAttachmentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskAttachmentResponse]


# Task Watcher schemas
class TaskWatcherAddRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    user_id: str


class TaskWatcherResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_id: str
    user_id: str
    user: Optional[UserResponse] = None
    watching_since: datetime


class TaskWatcherListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskWatcherResponse]


# Task Dependency schemas
class TaskDependencyCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    depends_on_task_id: str
    dependency_type: Literal["blocks", "blocked_by", "related_to"]


# Forward declaration for TaskResponse (used in TaskDependencyResponse)
class TaskResponseBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_number: str
    title: str
    description: Optional[str] = None
    project_id: str
    created_by_id: str
    assignee_id: Optional[str] = None
    status: Literal["todo", "in_progress", "in_review", "blocked", "completed", "cancelled"]
    priority: Literal["low", "medium", "high", "urgent"]
    due_date: Optional[date] = None
    estimated_hours: Optional[float] = None
    actual_hours: Optional[float] = None
    is_overdue: bool
    comment_count: int
    attachment_count: int
    created_at: datetime
    updated_at: datetime


class TaskDependencyResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_id: str
    depends_on_task_id: str
    depends_on_task: Optional[TaskResponseBase] = None
    dependency_type: Literal["blocks", "blocked_by", "related_to"]
    created_at: datetime


class TaskDependencyListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskDependencyResponse]


# Task Activity schemas
class TaskActivityResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_id: str
    user_id: str
    user: Optional[UserResponse] = None
    action: Literal["created", "updated", "assigned", "unassigned", "status_changed", "comment_added", "attachment_added", "watcher_added", "dependency_added"]
    field_changed: Optional[str] = None
    old_value: Optional[str] = None
    new_value: Optional[str] = None
    created_at: datetime


class TaskActivityListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskActivityResponse]
    meta: PaginationMeta


# Task schemas
class TaskCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(..., max_length=300)
    description: Optional[str] = Field(default=None, max_length=5000)
    project_id: str
    created_by_id: str
    assignee_id: Optional[str] = None
    status: Optional[Literal["todo", "in_progress", "in_review", "blocked", "completed", "cancelled"]] = "todo"
    priority: Optional[Literal["low", "medium", "high", "urgent"]] = "medium"
    due_date: Optional[date] = None
    estimated_hours: Optional[float] = Field(default=None, ge=0)


class TaskUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, max_length=300)
    description: Optional[str] = Field(default=None, max_length=5000)
    assignee_id: Optional[str] = None
    status: Optional[Literal["todo", "in_progress", "in_review", "blocked", "completed", "cancelled"]] = None
    priority: Optional[Literal["low", "medium", "high", "urgent"]] = None
    due_date: Optional[date] = None
    estimated_hours: Optional[float] = Field(default=None, ge=0)
    actual_hours: Optional[float] = Field(default=None, ge=0)


class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_number: str
    title: str
    description: Optional[str] = None
    project_id: str
    project: Optional[ProjectResponse] = None
    created_by_id: str
    created_by: Optional[UserResponse] = None
    assignee_id: Optional[str] = None
    assignee: Optional[UserResponse] = None
    status: Literal["todo", "in_progress", "in_review", "blocked", "completed", "cancelled"]
    priority: Literal["low", "medium", "high", "urgent"]
    due_date: Optional[date] = None
    estimated_hours: Optional[float] = None
    actual_hours: Optional[float] = None
    is_overdue: bool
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
    project_id: str
    project: Optional[ProjectResponse] = None
    created_by_id: str
    created_by: Optional[UserResponse] = None
    assignee_id: Optional[str] = None
    assignee: Optional[UserResponse] = None
    status: Literal["todo", "in_progress", "in_review", "blocked", "completed", "cancelled"]
    priority: Literal["low", "medium", "high", "urgent"]
    due_date: Optional[date] = None
    estimated_hours: Optional[float] = None
    actual_hours: Optional[float] = None
    is_overdue: bool
    assignments: List[TaskAssignmentResponse]
    comments: List[TaskCommentResponse]
    attachments: List[TaskAttachmentResponse]
    watchers: List[TaskWatcherResponse]
    dependencies: List[TaskDependencyResponse]
    created_at: datetime
    updated_at: datetime


class TaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskResponse]
    meta: PaginationMeta


# Worklist schemas
class WorklistSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_tasks: int
    overdue_count: int
    due_today_count: int
    high_priority_count: int


class WorklistResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskResponse]
    meta: PaginationMeta
    summary: WorklistSummary


# Dashboard schemas
class TasksByStatus(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    todo: int = 0
    in_progress: int = 0
    in_review: int = 0
    blocked: int = 0
    completed: int = 0
    cancelled: int = 0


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
    overdue_count: int
    due_this_week: int
    completion_rate: float
    recent_activity: List[TaskActivityResponse]


# Marketplace schemas
class MarketplaceItemCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=200)
    category: Literal["template", "integration", "plugin", "service"]
    description: str = Field(..., max_length=2000)
    icon_url: Optional[str] = Field(default=None, max_length=500)
    is_featured: bool = False
    tags: List[str] = []


class MarketplaceItemUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=200)
    category: Optional[Literal["template", "integration", "plugin", "service"]] = None
    description: Optional[str] = Field(default=None, max_length=2000)
    icon_url: Optional[str] = Field(default=None, max_length=500)
    is_featured: Optional[bool] = None
    tags: Optional[List[str]] = None


class MarketplaceItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    category: Literal["template", "integration", "plugin", "service"]
    description: str
    icon_url: Optional[str] = None
    is_featured: bool
    tags: List[str]
    downloads: int
    rating: float
    created_at: datetime
    updated_at: datetime


class MarketplaceItemListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MarketplaceItemResponse]
    meta: PaginationMeta


# Notification schemas
class NotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    type: Literal["task_assigned", "task_updated", "comment_added", "task_completed", "due_date_reminder"]
    title: str
    message: str
    task_id: Optional[str] = None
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
    updated_count: int


# Email schemas
class TestEmailRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    to_email: str
    subject: str = Field(..., max_length=200)
    body: Optional[str] = Field(default=None, max_length=5000)


class TestEmailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    success: bool
    message: str