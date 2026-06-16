from datetime import datetime, date
from typing import Optional, List, Any, Literal
from pydantic import BaseModel, ConfigDict, Field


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


# Client Schemas
class ClientBase(BaseModel):
    name: str = Field(..., max_length=255, min_length=1)
    status: Literal["active", "inactive", "archived"] = "active"
    logo_url: Optional[str] = Field(None, max_length=500)


class ClientCreate(ClientBase):
    pass


class ClientUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=255, min_length=1)
    status: Optional[Literal["active", "inactive", "archived"]] = None
    logo_url: Optional[str] = Field(None, max_length=500)


class ClientResponse(ClientBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    project_count: int = 0
    task_count: int = 0
    created_at: datetime
    updated_at: datetime


class ClientListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    data: List[ClientResponse]
    pagination: PaginationMeta


# Project Schemas
class ProjectBase(BaseModel):
    name: str = Field(..., max_length=255, min_length=1)
    description: Optional[str] = Field(None, max_length=2000)
    color: str = Field(default="#6366F1", max_length=7)
    status: Literal["active", "completed", "on_hold", "archived"] = "active"
    client_id: str
    owner_id: Optional[str] = None


class ProjectCreate(ProjectBase):
    pass


class ProjectUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=255, min_length=1)
    description: Optional[str] = Field(None, max_length=2000)
    color: Optional[str] = Field(None, max_length=7)
    status: Optional[Literal["active", "completed", "on_hold", "archived"]] = None
    owner_id: Optional[str] = None


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    color: str
    status: Literal["active", "completed", "on_hold", "archived"]
    client_id: str
    client_name: str = ""
    owner_id: Optional[str] = None
    owner_name: Optional[str] = None
    step_count: int = 0
    task_count: int = 0
    created_at: datetime
    updated_at: datetime


class ProjectSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    client_name: str
    color: str


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    data: List[ProjectResponse]
    pagination: PaginationMeta


# Step Schemas
class StepBase(BaseModel):
    name: str = Field(..., max_length=255, min_length=1)
    description: Optional[str] = Field(None, max_length=2000)
    project_id: str
    order_index: int = Field(default=0, ge=0)


class StepCreate(StepBase):
    pass


class StepUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=255, min_length=1)
    description: Optional[str] = Field(None, max_length=2000)
    order_index: Optional[int] = Field(None, ge=0)


class StepResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    project_id: str
    project_name: str = ""
    order_index: int
    task_count: int = 0
    created_at: datetime
    updated_at: datetime


class StepListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    data: List[StepResponse]
    pagination: PaginationMeta


# Task Schemas
class TaskBase(BaseModel):
    title: str = Field(..., max_length=500, min_length=1)
    description: Optional[str] = Field(None, max_length=5000)
    status: Literal["review", "approval", "input_required", "completed"] = "input_required"
    priority: Literal["low", "medium", "high", "critical"] = "medium"
    task_type: Optional[str] = Field(None, max_length=100)
    step_id: str
    assigned_to: Optional[str] = None
    start_date: Optional[date] = None
    due_date: Optional[date] = None
    estimated_hours: Optional[float] = Field(None, ge=0)
    tags: Optional[List[str]] = None


class TaskCreate(TaskBase):
    pass


class TaskUpdate(BaseModel):
    title: Optional[str] = Field(None, max_length=500, min_length=1)
    description: Optional[str] = Field(None, max_length=5000)
    status: Optional[Literal["review", "approval", "input_required", "completed"]] = None
    priority: Optional[Literal["low", "medium", "high", "critical"]] = None
    task_type: Optional[str] = Field(None, max_length=100)
    assigned_to: Optional[str] = None
    start_date: Optional[date] = None
    due_date: Optional[date] = None
    estimated_hours: Optional[float] = Field(None, ge=0)
    tags: Optional[List[str]] = None


class TaskAssign(BaseModel):
    assigned_to: str


class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    description: Optional[str] = None
    status: Literal["review", "approval", "input_required", "completed"]
    priority: Literal["low", "medium", "high", "critical"]
    task_type: Optional[str] = None
    step_id: str
    step_name: str = ""
    project_id: str = ""
    project_name: str = ""
    client_id: str = ""
    client_name: str = ""
    created_by: str
    created_by_name: str = ""
    assigned_to: Optional[str] = None
    assigned_to_name: Optional[str] = None
    start_date: Optional[date] = None
    due_date: Optional[date] = None
    estimated_hours: Optional[float] = None
    tags: Optional[List[str]] = None
    comment_count: int = 0
    attachment_count: int = 0
    is_watching: bool = False
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class TaskSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    status: Literal["review", "approval", "input_required", "completed"]


class TaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    data: List[TaskResponse]
    pagination: PaginationMeta


class StepTaskGroup(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    step_id: str
    step_name: str
    tasks: List[TaskSummary]


class ProjectTaskGroup(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    project_id: str
    project_name: str
    step_count: int
    task_count: int
    steps: List[StepTaskGroup]


class ClientTaskGroup(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    client_id: str
    client_name: str
    project_count: int
    task_count: int
    projects: List[ProjectTaskGroup]


class TaskGroupedResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_tasks: int
    total_clients: int
    clients: List[ClientTaskGroup]


# Task Watcher
class TaskWatcherResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_id: str
    user_id: str
    created_at: datetime


# Comment Schemas
class CommentBase(BaseModel):
    text: str = Field(..., max_length=5000, min_length=1)


class CommentCreate(CommentBase):
    pass


class CommentUpdate(CommentBase):
    pass


class CommentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_id: str
    author_id: str
    author_name: str = ""
    author_avatar_url: Optional[str] = None
    text: str
    is_deleted: bool = False
    created_at: datetime
    updated_at: datetime


class CommentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    data: List[CommentResponse]
    pagination: PaginationMeta


# Attachment Schemas
class AttachmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_id: str
    file_name: str
    file_path: str
    file_size: int
    mime_type: str
    uploaded_by: str
    uploaded_by_name: str = ""
    created_at: datetime


# Activity Log Schemas
class ActivityLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_id: str
    task_title: str = ""
    action_type: Literal["created", "updated", "status_changed", "assigned", "commented", "attachment_added", "completed"]
    actor_id: str
    actor_name: str = ""
    metadata: Optional[dict[str, Any]] = None
    timestamp: datetime


class ActivityLogListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    data: List[ActivityLogResponse]
    pagination: PaginationMeta


# User Schemas
class UserBase(BaseModel):
    email: str = Field(..., max_length=255)
    name: str = Field(..., max_length=255, min_length=1)
    role: Literal["admin", "project_manager", "team_member", "client", "stakeholder"]
    title: Optional[str] = Field(None, max_length=100)
    avatar_url: Optional[str] = Field(None, max_length=500)


class UserCreate(UserBase):
    pass


class UserUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=255, min_length=1)
    role: Optional[Literal["admin", "project_manager", "team_member", "client", "stakeholder"]] = None
    title: Optional[str] = Field(None, max_length=100)
    avatar_url: Optional[str] = Field(None, max_length=500)
    is_active: Optional[bool] = None


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    name: str
    role: Literal["admin", "project_manager", "team_member", "client", "stakeholder"]
    title: Optional[str] = None
    avatar_url: Optional[str] = None
    is_active: bool = True
    created_at: datetime
    updated_at: datetime


class UserListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    data: List[UserResponse]
    pagination: PaginationMeta


# Dashboard Stats
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_tasks: int
    tasks_pending_review: int
    tasks_pending_approval: int
    tasks_input_required: int
    tasks_completed: int
    tasks_completed_this_week: int
    total_projects: int
    total_clients: int
    overdue_tasks: int


# Template Schemas
class TemplateResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    category: Literal["project", "workflow", "task", "integration"]
    icon_url: Optional[str] = None
    popularity: int = 0
    steps_count: int = 0
    tasks_count: int = 0
    created_at: datetime


class TemplateApply(BaseModel):
    client_id: str
    project_name: str = Field(..., max_length=255, min_length=1)


class TemplateListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    data: List[TemplateResponse]
    pagination: PaginationMeta


# Favorite Schemas
class FavoriteCreate(BaseModel):
    item_type: Literal["project", "task", "template"]
    item_id: str


class FavoriteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    item_type: Literal["project", "task", "template"]
    item_id: str
    item_name: str = ""
    created_at: datetime


class FavoriteListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    data: List[FavoriteResponse]
    pagination: PaginationMeta


# Chat Schemas
class ChatCreate(BaseModel):
    title: str = Field(default="New Chat", max_length=255)


class ChatUpdate(BaseModel):
    title: Optional[str] = Field(None, max_length=255)
    is_archived: Optional[bool] = None


class ChatResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    user_id: str
    is_archived: bool = False
    last_message_at: Optional[datetime] = None
    message_count: int = 0
    created_at: datetime
    updated_at: datetime


class ChatListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    data: List[ChatResponse]
    pagination: PaginationMeta


# Chat Message Schemas
class ChatMessageCreate(BaseModel):
    content: str = Field(..., max_length=10000, min_length=1)


class ChatMessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    chat_id: str
    role: Literal["user", "assistant"]
    content: str
    created_at: datetime


class ChatMessageListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    data: List[ChatMessageResponse]
    pagination: PaginationMeta


# Notification Schemas
class NotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    type: Literal["task_assigned", "task_completed", "comment_added", "mention", "due_date_reminder"]
    title: str
    message: str
    reference_type: Optional[Literal["task", "comment", "project"]] = None
    reference_id: Optional[str] = None
    is_read: bool = False
    created_at: datetime


class NotificationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    data: List[NotificationResponse]
    pagination: PaginationMeta


class NotificationCountResponse(BaseModel):
    unread_count: int


class MarkAllReadResponse(BaseModel):
    marked_count: int