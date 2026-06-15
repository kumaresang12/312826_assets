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
    client_id: Optional[str] = None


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


class ProjectFavoriteRequest(BaseModel):
    is_favorite: bool


class ProjectArchiveRequest(BaseModel):
    is_archived: bool


# Task schemas
class TaskBase(BaseModel):
    project_id: str
    step_name: str = Field(..., min_length=1, max_length=255)
    task_type: Literal["Review", "Approval", "Input Required"]
    description: Optional[str] = Field(None, max_length=2000)
    assignee_id: Optional[str] = None
    due_date: Optional[date] = None


class TaskCreate(TaskBase):
    pass


class TaskUpdate(BaseModel):
    step_name: Optional[str] = Field(None, min_length=1, max_length=255)
    task_type: Optional[Literal["Review", "Approval", "Input Required"]] = None
    description: Optional[str] = Field(None, max_length=2000)
    status: Optional[Literal["pending", "completed"]] = None
    assignee_id: Optional[str] = None
    due_date: Optional[date] = None


class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    project_id: str
    project_name: str = ""
    client_id: str = ""
    client_name: str = ""
    step_name: str
    task_type: Literal["Review", "Approval", "Input Required"]
    description: Optional[str] = None
    status: Literal["pending", "completed"] = "pending"
    assignee_id: Optional[str] = None
    assignee_name: Optional[str] = None
    due_date: Optional[date] = None
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class TaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskResponse]
    pagination: PaginationMeta


class TaskAssignRequest(BaseModel):
    assignee_id: str


# Task Grouped schemas
class TaskGroupedProject(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    project_id: str
    project_name: str
    step_count: int = 0
    task_count: int = 0
    tasks: List[TaskResponse]


class TaskGroupedClient(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    client_id: str
    client_name: str
    project_count: int = 0
    task_count: int = 0
    projects: List[TaskGroupedProject]


class TaskGroupedResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[TaskGroupedClient]
    total_tasks: int = 0
    total_clients: int = 0
    pagination: PaginationMeta


# User schemas
class UserBase(BaseModel):
    name: str = Field(..., max_length=255)
    email: str = Field(..., max_length=255)
    role: str = Field(..., max_length=100)
    avatar_url: Optional[str] = Field(None, max_length=500)


class UserResponse(UserBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime


class UserListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[UserResponse]
    pagination: PaginationMeta


# Notification schemas
class NotificationBase(BaseModel):
    user_id: str
    type: Literal["task_assigned", "task_completed", "task_updated", "mention", "system"]
    title: str = Field(..., max_length=255)
    message: str = Field(..., max_length=1000)
    reference_type: Optional[Literal["task", "project", "chat"]] = None
    reference_id: Optional[str] = None
    is_read: bool = False


class NotificationResponse(NotificationBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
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
    last_message_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class ChatListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ChatResponse]
    pagination: PaginationMeta


class ChatArchiveRequest(BaseModel):
    is_archived: bool


# Chat Message schemas
class ChatMessageBase(BaseModel):
    chat_id: str
    role: Literal["user", "assistant"]
    content: str


class ChatMessageCreate(BaseModel):
    content: str = Field(..., min_length=1, max_length=10000)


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
    project_id: Optional[str] = None
    is_archived: bool = False
    messages: List[ChatMessageResponse]
    created_at: datetime
    updated_at: datetime


class ChatMessagePairResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    user_message: ChatMessageResponse
    assistant_message: ChatMessageResponse


# Dashboard schemas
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
    tasks_by_type: dict[str, int]
    total_projects: int = 0
    total_clients: int = 0
    recent_activity: List[TaskResponse]


# Marketplace schemas
class MarketplaceItemBase(BaseModel):
    name: str = Field(..., max_length=255)
    description: str = Field(..., max_length=2000)
    category: Literal["ai_starter", "template", "prompt"]
    icon: Optional[str] = Field(None, max_length=100)
    usage_count: int = 0


class MarketplaceItemResponse(MarketplaceItemBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime


class MarketplaceItemListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MarketplaceItemResponse]
    pagination: PaginationMeta


# Error response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None