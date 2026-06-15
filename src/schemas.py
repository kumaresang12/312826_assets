from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime


# Pagination
class PaginationMeta(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    page: int
    limit: int
    total: int
    total_pages: int
    has_next: bool
    has_prev: bool


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# User Schemas
class UserSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    avatar_url: Optional[str] = None


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    role: Literal["ADMIN", "MANAGER", "MEMBER"]
    avatar_url: Optional[str] = None
    is_active: bool
    created_at: datetime


class UserListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    data: List[UserResponse]
    meta: PaginationMeta


# Tag Schemas
class TagCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=50)
    color: Optional[str] = Field(default=None, pattern=r"^#[0-9A-Fa-f]{6}$")


class TagResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    color: str
    task_count: int
    created_at: datetime


class TagListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    data: List[TagResponse]


# Project Schemas
class ProjectCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=5000)
    status: Optional[Literal["ACTIVE", "ARCHIVED", "ON_HOLD"]] = "ACTIVE"
    color: Optional[str] = Field(default=None, pattern=r"^#[0-9A-Fa-f]{6}$")


class ProjectUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=5000)
    status: Optional[Literal["ACTIVE", "ARCHIVED", "ON_HOLD"]] = None
    color: Optional[str] = Field(default=None, pattern=r"^#[0-9A-Fa-f]{6}$")


class ProjectSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    color: str


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    status: Literal["ACTIVE", "ARCHIVED", "ON_HOLD"]
    color: str
    task_count: int
    open_task_count: int
    created_at: datetime
    updated_at: datetime


class ProjectDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    status: Literal["ACTIVE", "ARCHIVED", "ON_HOLD"]
    color: str
    task_count: int
    open_task_count: int
    completed_task_count: int
    overdue_task_count: int
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    data: List[ProjectResponse]
    meta: PaginationMeta


# Task Schemas
class TaskCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=10000)
    priority: Optional[Literal["LOW", "MEDIUM", "HIGH", "URGENT"]] = "MEDIUM"
    status: Optional[Literal["DRAFT", "OPEN"]] = "DRAFT"
    project_id: Optional[str] = None
    assigned_to_id: Optional[str] = None
    due_date: Optional[datetime] = None
    estimated_hours: Optional[float] = Field(default=None, ge=0)
    tags: Optional[List[str]] = None
    custom_fields: Optional[dict[str, Any]] = None


class TaskUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=10000)
    priority: Optional[Literal["LOW", "MEDIUM", "HIGH", "URGENT"]] = None
    project_id: Optional[str] = None
    due_date: Optional[datetime] = None
    estimated_hours: Optional[float] = Field(default=None, ge=0)
    actual_hours: Optional[float] = Field(default=None, ge=0)
    tags: Optional[List[str]] = None
    custom_fields: Optional[dict[str, Any]] = None


class TaskBulkUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    task_ids: List[str] = Field(..., min_length=1, max_length=100)
    status: Optional[Literal["DRAFT", "OPEN", "IN_PROGRESS", "COMPLETED", "CANCELLED"]] = None
    priority: Optional[Literal["LOW", "MEDIUM", "HIGH", "URGENT"]] = None
    assigned_to_id: Optional[str] = None
    project_id: Optional[str] = None
    due_date: Optional[datetime] = None


class TaskAssignRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    user_id: str


class TaskStatusUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Literal["DRAFT", "OPEN", "IN_PROGRESS", "COMPLETED", "CANCELLED"]


class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    description: Optional[str] = None
    priority: Literal["LOW", "MEDIUM", "HIGH", "URGENT"]
    status: Literal["DRAFT", "OPEN", "IN_PROGRESS", "COMPLETED", "CANCELLED"]
    project_id: Optional[str] = None
    project_name: Optional[str] = None
    created_by_id: str
    created_by_name: str
    assigned_to_id: Optional[str] = None
    assigned_to_name: Optional[str] = None
    due_date: Optional[datetime] = None
    estimated_hours: Optional[float] = None
    actual_hours: Optional[float] = None
    is_overdue: bool
    tags: List[str]
    comment_count: int
    attachment_count: int
    created_at: datetime
    updated_at: datetime


class TaskDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    description: Optional[str] = None
    priority: Literal["LOW", "MEDIUM", "HIGH", "URGENT"]
    status: Literal["DRAFT", "OPEN", "IN_PROGRESS", "COMPLETED", "CANCELLED"]
    project: Optional[ProjectSummary] = None
    created_by: UserSummary
    assigned_to: Optional[UserSummary] = None
    due_date: Optional[datetime] = None
    estimated_hours: Optional[float] = None
    actual_hours: Optional[float] = None
    is_overdue: bool
    tags: List[TagResponse]
    attachments: List["AttachmentResponse"]
    custom_fields: Optional[dict[str, Any]] = None
    created_at: datetime
    updated_at: datetime


class TaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    data: List[TaskResponse]
    meta: PaginationMeta


class BulkUpdateResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    updated_count: int
    failed_ids: List[str]
    errors: List[dict[str, Any]]


# Comment Schemas
class CommentCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    content: str = Field(..., min_length=1, max_length=5000)
    mentioned_user_ids: Optional[List[str]] = None


class CommentUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    content: str = Field(..., min_length=1, max_length=5000)
    mentioned_user_ids: Optional[List[str]] = None


class CommentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_id: str
    content: str
    author: UserSummary
    mentioned_users: List[UserSummary]
    is_edited: bool
    created_at: datetime
    updated_at: datetime


class CommentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    data: List[CommentResponse]
    meta: PaginationMeta


# Attachment Schemas
class AttachmentUploadRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    description: Optional[str] = Field(default=None, max_length=500)


class AttachmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_id: str
    filename: str
    original_filename: str
    mime_type: str
    file_size: int
    description: Optional[str] = None
    download_url: str
    uploaded_by: UserSummary
    created_at: datetime


class AttachmentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    data: List[AttachmentResponse]


# Task History Schemas
class TaskHistoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_id: str
    action: Literal["CREATED", "UPDATED", "STATUS_CHANGED", "ASSIGNED", "UNASSIGNED", "COMMENT_ADDED", "ATTACHMENT_ADDED", "DELETED"]
    field_name: Optional[str] = None
    old_value: Optional[str] = None
    new_value: Optional[str] = None
    changed_by: UserSummary
    created_at: datetime


class TaskHistoryListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    data: List[TaskHistoryResponse]
    meta: PaginationMeta


# Task View Schemas
class TaskViewCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    filters: dict[str, Any]
    sort_by: Optional[str] = None
    sort_order: Optional[Literal["asc", "desc"]] = None
    is_default: Optional[bool] = False


class TaskViewUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    filters: Optional[dict[str, Any]] = None
    sort_by: Optional[str] = None
    sort_order: Optional[Literal["asc", "desc"]] = None
    is_default: Optional[bool] = None


class TaskViewResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    filters: dict[str, Any]
    sort_by: Optional[str] = None
    sort_order: Optional[Literal["asc", "desc"]] = None
    is_default: bool
    created_at: datetime
    updated_at: datetime


class TaskViewListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    data: List[TaskViewResponse]


# Dashboard Schemas
class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_tasks: int
    open_tasks: int
    in_progress_tasks: int
    completed_tasks: int
    overdue_tasks: int
    tasks_due_today: int
    tasks_due_this_week: int
    tasks_by_priority: dict[str, int]
    tasks_by_status: dict[str, int]
    completion_rate: float


class ActivityResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_id: str
    task_title: str
    action: str
    description: str
    user: UserSummary
    created_at: datetime


class ActivityListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    data: List[ActivityResponse]


# Update forward references
TaskDetailResponse.model_rebuild()