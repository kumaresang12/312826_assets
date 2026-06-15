from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime, date


class PaginationMeta(BaseModel):
    page: int
    page_size: int
    total_items: int
    total_pages: int


class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Client schemas
class ClientBase(BaseModel):
    name: str = Field(..., max_length=255, min_length=1)
    description: Optional[str] = None
    logo_url: Optional[str] = None


class ClientCreate(ClientBase):
    pass


class ClientUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=255, min_length=1)
    description: Optional[str] = None
    logo_url: Optional[str] = None


class ClientResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    logo_url: Optional[str] = None
    project_count: int = 0
    task_count: int = 0
    created_at: datetime
    updated_at: datetime


class ClientListResponse(BaseModel):
    items: List[ClientResponse]
    pagination: PaginationMeta


# Project schemas
class ProjectBase(BaseModel):
    name: str = Field(..., max_length=255, min_length=1)
    description: Optional[str] = None
    status: Literal["active", "completed", "archived"] = "active"


class ProjectCreate(ProjectBase):
    client_id: str


class ProjectUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=255, min_length=1)
    description: Optional[str] = None
    status: Optional[Literal["active", "completed", "archived"]] = None


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    client_id: str
    client_name: str = ""
    name: str
    description: Optional[str] = None
    status: Literal["active", "completed", "archived"]
    step_count: int = 0
    task_count: int = 0
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    items: List[ProjectResponse]
    pagination: PaginationMeta


# Step schemas
class StepBase(BaseModel):
    name: str = Field(..., max_length=255, min_length=1)
    description: Optional[str] = None
    order_index: int = Field(default=0, ge=0)


class StepCreate(StepBase):
    project_id: str


class StepUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=255, min_length=1)
    description: Optional[str] = None
    order_index: Optional[int] = Field(default=None, ge=0)


class StepResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    project_id: str
    project_name: str = ""
    name: str
    description: Optional[str] = None
    order_index: int
    task_count: int = 0
    created_at: datetime
    updated_at: datetime


class StepListResponse(BaseModel):
    items: List[StepResponse]
    pagination: PaginationMeta


# Task schemas
class TaskBase(BaseModel):
    title: str = Field(..., max_length=255, min_length=1)
    description: Optional[str] = None
    status: Literal["review", "approval", "input_required", "completed"]
    priority: Literal["low", "medium", "high", "urgent"] = "medium"
    due_date: Optional[date] = None
    assignee_id: Optional[str] = None
    tags: List[str] = []


class TaskCreate(TaskBase):
    step_id: str


class TaskUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=255, min_length=1)
    description: Optional[str] = None
    status: Optional[Literal["review", "approval", "input_required", "completed"]] = None
    priority: Optional[Literal["low", "medium", "high", "urgent"]] = None
    due_date: Optional[date] = None
    assignee_id: Optional[str] = None
    tags: Optional[List[str]] = None


class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    step_id: str
    step_name: str = ""
    project_id: str = ""
    project_name: str = ""
    client_id: str = ""
    client_name: str = ""
    title: str
    description: Optional[str] = None
    status: Literal["review", "approval", "input_required", "completed"]
    priority: Literal["low", "medium", "high", "urgent"]
    due_date: Optional[date] = None
    assignee_id: Optional[str] = None
    assignee_name: Optional[str] = None
    tags: List[str] = []
    is_overdue: bool = False
    created_at: datetime
    updated_at: datetime


class TaskListResponse(BaseModel):
    items: List[TaskResponse]
    pagination: PaginationMeta


# Activity schemas
class ActivityItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    action: Literal["created", "updated", "completed", "commented", "assigned", "status_changed"]
    entity_type: Literal["task", "project", "chat"]
    entity_id: str
    entity_name: str
    actor_id: str
    actor_name: str
    details: Optional[dict[str, Any]] = None
    created_at: datetime


# Comment schemas
class CommentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_id: str
    user_id: str
    user_name: str = ""
    user_avatar_url: Optional[str] = None
    content: str
    created_at: datetime


# Attachment schemas
class AttachmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_id: str
    file_name: str
    file_url: str
    file_size: int
    mime_type: str
    uploaded_by_id: str
    uploaded_by_name: str = ""
    created_at: datetime


# Task detail with activity, comments, attachments
class TaskDetailResponse(TaskResponse):
    activity: List[ActivityItem] = []
    comments: List[CommentResponse] = []
    attachments: List[AttachmentResponse] = []


# Grouped task response
class TaskGroupedProject(BaseModel):
    id: str
    name: str
    step_count: int = 0
    task_count: int = 0
    is_expanded: bool = False
    tasks: List[TaskResponse] = []


class TaskGroupedClient(BaseModel):
    id: str
    name: str
    project_count: int = 0
    task_count: int = 0
    is_expanded: bool = False
    projects: List[TaskGroupedProject] = []


class TaskGroupedResponse(BaseModel):
    clients: List[TaskGroupedClient]
    total_tasks: int
    total_clients: int


# User schemas
class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    full_name: str
    avatar_url: Optional[str] = None
    role: Literal["admin", "manager", "member"]
    job_title: Optional[str] = None
    created_at: datetime


class UserListResponse(BaseModel):
    items: List[UserResponse]
    pagination: PaginationMeta


# Chat schemas
class ChatBase(BaseModel):
    title: str = Field(..., max_length=255, min_length=1)
    project_id: Optional[str] = None


class ChatCreate(ChatBase):
    pass


class ChatResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    project_id: Optional[str] = None
    project_name: Optional[str] = None
    is_archived: bool = False
    last_message_at: Optional[datetime] = None
    message_count: int = 0
    created_at: datetime
    updated_at: datetime


class ChatListResponse(BaseModel):
    items: List[ChatResponse]
    pagination: PaginationMeta


class ChatMessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    chat_id: str
    role: Literal["user", "assistant"]
    content: str
    created_at: datetime


class ChatMessageCreate(BaseModel):
    content: str = Field(..., min_length=1)


class ChatDetailResponse(ChatResponse):
    messages: List[ChatMessageResponse] = []


# Marketplace schemas
class MarketplaceItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: str
    category: Literal["agent", "template", "accelerator"]
    icon_url: Optional[str] = None
    is_featured: bool = False
    usage_count: int = 0
    tags: List[str] = []
    created_at: datetime


class MarketplaceListResponse(BaseModel):
    items: List[MarketplaceItemResponse]
    pagination: PaginationMeta


# Favorite schemas
class FavoriteCreate(BaseModel):
    entity_type: Literal["project", "chat", "marketplace_item"]
    entity_id: str


class FavoriteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    entity_type: Literal["project", "chat", "marketplace_item"]
    entity_id: str
    entity_name: str = ""
    created_at: datetime


class FavoriteListResponse(BaseModel):
    items: List[FavoriteResponse]
    pagination: PaginationMeta


# Dashboard schemas
class TasksByStatus(BaseModel):
    review: int = 0
    approval: int = 0
    input_required: int = 0
    completed: int = 0


class DashboardStats(BaseModel):
    total_tasks: int
    tasks_by_status: TasksByStatus
    tasks_overdue: int
    tasks_due_today: int
    tasks_due_this_week: int
    active_projects: int
    total_clients: int


# Notification schemas
class NotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    title: str
    message: str
    type: Literal["task_assigned", "task_completed", "comment_added", "mention", "reminder"]
    entity_type: Optional[Literal["task", "project", "chat"]] = None
    entity_id: Optional[str] = None
    is_read: bool = False
    created_at: datetime


class NotificationListResponse(BaseModel):
    items: List[NotificationResponse]
    pagination: PaginationMeta
    unread_count: int


# Filter options schema
class FilterOptionClient(BaseModel):
    id: str
    name: str


class FilterOptionProject(BaseModel):
    id: str
    name: str
    client_id: str


class FilterOptions(BaseModel):
    clients: List[FilterOptionClient]
    projects: List[FilterOptionProject]
    task_types: List[str]
    statuses: List[str]


# Bulk status update
class BulkStatusUpdate(BaseModel):
    task_ids: List[str] = Field(..., min_length=1)
    status: Literal["review", "approval", "input_required", "completed"]


class BulkStatusResponse(BaseModel):
    updated_count: int
    tasks: List[TaskResponse]


# Status update
class StatusUpdate(BaseModel):
    status: Literal["review", "approval", "input_required", "completed"]