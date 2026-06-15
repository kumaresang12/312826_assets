from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


# Pagination
class PaginationMeta(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    page: int
    page_size: int
    total_items: int
    total_pages: int


# Client schemas
class ClientBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=1000)


class ClientCreate(ClientBase):
    pass


class ClientUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=1000)


class ClientResponse(ClientBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    project_count: int = 0
    task_count: int = 0
    created_at: datetime
    updated_at: datetime


class ClientListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ClientResponse]
    pagination: PaginationMeta


# Project schemas
class ProjectBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    client_id: str


class ProjectCreate(ProjectBase):
    pass


class ProjectUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    client_id: str
    client_name: str = ""
    is_favorite: bool = False
    is_archived: bool = False
    step_count: int = 0
    task_count: int = 0
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProjectResponse]
    pagination: PaginationMeta


class ProjectFavoriteUpdate(BaseModel):
    is_favorite: bool


class ProjectArchiveUpdate(BaseModel):
    is_archived: bool


# Step schemas
class StepBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=1000)
    project_id: str


class StepCreate(StepBase):
    order_index: int = Field(0, ge=0)


class StepUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=1000)
    order_index: Optional[int] = Field(None, ge=0)


class StepResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    project_id: str
    project_name: str = ""
    order_index: int = 0
    task_count: int = 0
    created_at: datetime
    updated_at: datetime


class StepListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[StepResponse]
    pagination: PaginationMeta


# Task schemas
class TaskBase(BaseModel):
    task_type: Literal["Review", "Approval", "Input Required"]
    step_id: str
    assignee_id: Optional[str] = None
    description: Optional[str] = Field(None, max_length=2000)
    due_date: Optional[date] = None


class TaskCreate(TaskBase):
    pass


class TaskUpdate(BaseModel):
    task_type: Optional[Literal["Review", "Approval", "Input Required"]] = None
    status: Optional[Literal["pending", "completed"]] = None
    assignee_id: Optional[str] = None
    description: Optional[str] = Field(None, max_length=2000)
    due_date: Optional[date] = None


class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_type: Literal["Review", "Approval", "Input Required"]
    status: Literal["pending", "completed"] = "pending"
    step_id: str
    step_name: str = ""
    project_id: str = ""
    project_name: str = ""
    client_id: str = ""
    client_name: str = ""
    assignee_id: Optional[str] = None
    assignee_name: Optional[str] = None
    description: Optional[str] = None
    due_date: Optional[date] = None
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class TaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskResponse]
    pagination: PaginationMeta


class TaskAssignUpdate(BaseModel):
    assignee_id: str


# Grouped task response schemas
class ProjectTaskGroup(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    project_id: str
    project_name: str
    step_count: int = 0
    task_count: int = 0
    tasks: List[TaskResponse]


class ClientTaskGroup(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    client_id: str
    client_name: str
    project_count: int = 0
    task_count: int = 0
    projects: List[ProjectTaskGroup]


class TaskGroupedResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[ClientTaskGroup]
    total_tasks: int = 0
    total_clients: int = 0


# User schemas
class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    role: str
    avatar_url: Optional[str] = None
    created_at: datetime


class UserListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[UserResponse]
    pagination: PaginationMeta


# Notification schemas
class NotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    type: Literal["task_assigned", "task_completed", "task_due_soon", "mention"]
    title: str
    message: str
    reference_type: Optional[Literal["task", "project", "chat"]] = None
    reference_id: Optional[str] = None
    is_read: bool = False
    created_at: datetime


class NotificationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[NotificationResponse]
    pagination: PaginationMeta


class NotificationCountResponse(BaseModel):
    unread_count: int


class NotificationReadAllResponse(BaseModel):
    updated_count: int


# Chat schemas
class ChatBase(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    project_id: Optional[str] = None


class ChatCreate(ChatBase):
    pass


class ChatResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    user_id: str
    project_id: Optional[str] = None
    is_archived: bool = False
    message_count: int = 0
    last_message_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class ChatListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ChatResponse]
    pagination: PaginationMeta


class ChatArchiveUpdate(BaseModel):
    is_archived: bool


class ChatMessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    chat_id: str
    role: Literal["user", "assistant"]
    content: str
    created_at: datetime


class ChatWithMessagesResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    user_id: str
    project_id: Optional[str] = None
    is_archived: bool = False
    messages: List[ChatMessageResponse]
    created_at: datetime


class ChatMessageCreate(BaseModel):
    content: str = Field(..., min_length=1, max_length=10000)


class ChatMessagePairResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    user_message: ChatMessageResponse
    assistant_message: ChatMessageResponse


# Dashboard stats
class TasksByType(BaseModel):
    Review: int = 0
    Approval: int = 0
    Input_Required: int = Field(0, alias="Input Required")

    model_config = ConfigDict(populate_by_name=True)


class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_tasks: int = 0
    pending_tasks: int = 0
    completed_tasks: int = 0
    tasks_due_today: int = 0
    tasks_overdue: int = 0
    total_projects: int = 0
    active_projects: int = 0
    total_clients: int = 0
    tasks_by_type: dict[str, int]
    recent_activity: List[TaskResponse]


# Marketplace schemas
class MarketplaceItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: str
    category: Literal["ai_tool", "template", "accelerator", "integration"]
    icon_url: Optional[str] = None
    is_featured: bool = False
    usage_count: int = 0
    created_at: datetime


class MarketplaceItemListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MarketplaceItemResponse]
    pagination: PaginationMeta