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


# Client Schemas
class ClientBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    status: Literal["active", "inactive", "archived"] = "active"


class ClientCreate(ClientBase):
    pass


class ClientUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=255)
    status: Optional[Literal["active", "inactive", "archived"]] = None


class ClientResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    status: Literal["active", "inactive", "archived"]
    project_count: int = 0
    task_count: int = 0
    created_at: datetime
    updated_at: datetime


class ClientListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ClientResponse]
    page: int
    page_size: int
    total_items: int
    total_pages: int


# Project Schemas
class ProjectBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = None
    client_id: str
    color: str = Field(default="#6366F1", max_length=7)
    status: Literal["active", "completed", "on_hold", "archived"] = "active"
    owner_id: Optional[str] = None
    due_date: Optional[date] = None


class ProjectCreate(ProjectBase):
    pass


class ProjectUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=255)
    description: Optional[str] = None
    color: Optional[str] = Field(default=None, max_length=7)
    status: Optional[Literal["active", "completed", "on_hold", "archived"]] = None
    owner_id: Optional[str] = None
    due_date: Optional[date] = None


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    client_id: str
    client_name: str = ""
    color: str
    status: Literal["active", "completed", "on_hold", "archived"]
    owner_id: Optional[str] = None
    step_count: int = 0
    task_count: int = 0
    due_date: Optional[date] = None
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProjectResponse]
    page: int
    page_size: int
    total_items: int
    total_pages: int


class ProjectSearchResult(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    client_name: str


# Step Schemas
class StepBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = None
    project_id: str
    order: int = Field(default=0, ge=0)
    status: Literal["pending", "in_progress", "completed"] = "pending"


class StepCreate(StepBase):
    pass


class StepUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=255)
    description: Optional[str] = None
    order: Optional[int] = Field(default=None, ge=0)
    status: Optional[Literal["pending", "in_progress", "completed"]] = None


class StepResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    project_id: str
    project_name: str = ""
    order: int
    status: Literal["pending", "in_progress", "completed"]
    task_count: int = 0
    created_at: datetime
    updated_at: datetime


class StepListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[StepResponse]
    page: int
    page_size: int
    total_items: int
    total_pages: int


# Task Schemas
class TaskBase(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = None
    step_id: str
    status: Literal["review", "approval", "input_required", "completed"] = "input_required"
    priority: Literal["low", "medium", "high", "urgent"] = "medium"
    assigned_to: Optional[str] = None
    due_date: Optional[date] = None


class TaskCreate(TaskBase):
    pass


class TaskUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=255)
    description: Optional[str] = None
    step_id: Optional[str] = None
    status: Optional[Literal["review", "approval", "input_required", "completed"]] = None
    priority: Optional[Literal["low", "medium", "high", "urgent"]] = None
    assigned_to: Optional[str] = None
    due_date: Optional[date] = None


class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    description: Optional[str] = None
    step_id: str
    step_name: str = ""
    project_id: str = ""
    project_name: str = ""
    client_id: str = ""
    client_name: str = ""
    status: Literal["review", "approval", "input_required", "completed"]
    priority: Literal["low", "medium", "high", "urgent"]
    assigned_to: Optional[str] = None
    assignee_name: Optional[str] = None
    created_by: str = ""
    due_date: Optional[date] = None
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class TaskAssignment(BaseModel):
    assigned_to: str


class TaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskResponse]
    page: int
    page_size: int
    total_items: int
    total_pages: int


# Grouped Tasks
class TaskInGroup(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    step_name: str
    task_name: str
    status: Literal["review", "approval", "input_required", "completed"]


class ProjectGroup(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    step_count: int
    task_count: int
    tasks: List[TaskInGroup]


class ClientGroup(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    project_count: int
    task_count: int
    projects: List[ProjectGroup]


class GroupedTasksResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[ClientGroup]
    total_tasks: int
    total_clients: int


# Comment Schemas
class CommentBase(BaseModel):
    text: str = Field(..., min_length=1, max_length=10000)


class CommentCreate(CommentBase):
    pass


class CommentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_id: str
    author_id: str
    author_name: str = ""
    author_avatar: Optional[str] = None
    text: str
    is_deleted: bool = False
    created_at: datetime
    updated_at: datetime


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
    uploader_name: str = ""
    created_at: datetime


# Activity Log Schemas
class ActivityLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_id: Optional[str] = None
    action_type: Literal["created", "updated", "status_changed", "assigned", "commented", "attachment_added", "completed", "reopened"]
    actor_id: str
    actor_name: str = ""
    metadata: Optional[dict[str, Any]] = None
    timestamp: datetime


# Task Detail (includes comments, attachments, activity)
class TaskDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    description: Optional[str] = None
    step_id: str
    step_name: str = ""
    project_id: str = ""
    project_name: str = ""
    client_id: str = ""
    client_name: str = ""
    status: Literal["review", "approval", "input_required", "completed"]
    priority: Literal["low", "medium", "high", "urgent"]
    assigned_to: Optional[str] = None
    assignee_name: Optional[str] = None
    created_by: str = ""
    creator_name: str = ""
    due_date: Optional[date] = None
    completed_at: Optional[datetime] = None
    comments: List[CommentResponse] = []
    attachments: List[AttachmentResponse] = []
    activity_logs: List[ActivityLogResponse] = []
    created_at: datetime
    updated_at: datetime


# User Schemas
class UserBase(BaseModel):
    email: str
    name: str = Field(..., max_length=255)
    role: Literal["admin", "project_manager", "team_member", "client", "stakeholder"]
    title: Optional[str] = Field(default=None, max_length=255)
    avatar_url: Optional[str] = None
    is_active: bool = True


class UserUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=255)
    title: Optional[str] = Field(default=None, max_length=255)
    avatar_url: Optional[str] = None


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    name: str
    role: Literal["admin", "project_manager", "team_member", "client", "stakeholder"]
    title: Optional[str] = None
    avatar_url: Optional[str] = None
    is_active: bool
    created_at: datetime
    updated_at: datetime


class UserListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[UserResponse]
    page: int
    page_size: int
    total_items: int
    total_pages: int


# Dashboard Schemas
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_tasks: int
    tasks_pending_review: int
    tasks_pending_approval: int
    tasks_input_required: int
    tasks_completed_today: int
    tasks_overdue: int
    active_projects: int
    active_clients: int


# Template Schemas
class TemplateBase(BaseModel):
    name: str = Field(..., max_length=255)
    description: Optional[str] = None
    category: Literal["project", "task", "workflow", "integration"]
    icon: Optional[str] = None
    is_featured: bool = False
    configuration: dict[str, Any] = {}


class TemplateResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    category: Literal["project", "task", "workflow", "integration"]
    icon: Optional[str] = None
    usage_count: int = 0
    is_featured: bool
    configuration: dict[str, Any]
    created_at: datetime


class TemplateListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TemplateResponse]
    page: int
    page_size: int
    total_items: int
    total_pages: int


class UseTemplateRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    client_id: Optional[str] = None
    project_id: Optional[str] = None


class UseTemplateResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    resource_type: Literal["project", "task", "workflow"]
    resource_id: str
    name: str


# Favorite Schemas
class FavoriteCreate(BaseModel):
    resource_type: Literal["project", "task", "template"]
    resource_id: str


class FavoriteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    resource_type: Literal["project", "task", "template"]
    resource_id: str
    resource_name: str = ""
    created_at: datetime


# Chat Schemas
class ChatBase(BaseModel):
    title: str = Field(default="New Chat", max_length=255)
    agent_type: Literal["auto", "reinvent", "analyze", "create"] = "auto"


class ChatCreate(ChatBase):
    pass


class ChatUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=255)


class ChatResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    user_id: str
    agent_type: Literal["auto", "reinvent", "analyze", "create"]
    is_archived: bool = False
    message_count: int = 0
    last_message_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class ChatListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ChatResponse]
    page: int
    page_size: int
    total_items: int
    total_pages: int


class ChatMessageBase(BaseModel):
    content: str = Field(..., min_length=1, max_length=10000)


class ChatMessageCreate(ChatMessageBase):
    pass


class ChatMessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    chat_id: str
    role: Literal["user", "assistant"]
    content: str
    created_at: datetime


class ChatDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    user_id: str
    agent_type: Literal["auto", "reinvent", "analyze", "create"]
    is_archived: bool
    messages: List[ChatMessageResponse] = []
    created_at: datetime
    updated_at: datetime


class ChatMessagePairResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    user_message: ChatMessageResponse
    assistant_message: ChatMessageResponse


# Notification Schemas
class NotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    type: Literal["task_assigned", "task_completed", "comment_added", "mention", "due_date_reminder"]
    title: str
    message: str
    resource_type: Optional[str] = None
    resource_id: Optional[str] = None
    is_read: bool = False
    created_at: datetime


class NotificationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[NotificationResponse]
    page: int
    page_size: int
    total_items: int
    total_pages: int
    unread_count: int