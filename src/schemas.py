from datetime import datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Task Schemas
class TaskBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    client_id: str
    client_name: str
    project_id: str
    project_name: str
    step_id: str
    step_name: str
    task_type: Literal["Review", "Approval", "Input Required"]
    status: Literal["Pending", "Completed"] = "Pending"
    completed_at: Optional[datetime] = None


class TaskStatusUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Literal["Pending", "Completed"]


class TaskResponse(TaskBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    assigned_at: datetime
    created_at: datetime
    updated_at: datetime


class TaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskResponse]
    page: int
    page_size: int
    total_items: int
    total_pages: int


class TaskFilterOptionItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str


class TaskFilterOptions(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[TaskFilterOptionItem]
    projects: List[TaskFilterOptionItem]
    task_types: List[Literal["Review", "Approval", "Input Required"]]


# Client Schemas
class ClientBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=1000)
    industry: Optional[str] = Field(None, max_length=100)


class ClientCreate(ClientBase):
    pass


class ClientUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=1000)
    industry: Optional[str] = Field(None, max_length=100)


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
    page: int
    page_size: int
    total_items: int
    total_pages: int


# Project Schemas
class ProjectBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    client_id: str
    status: Literal["Active", "Completed", "On Hold", "Archived"] = "Active"


class ProjectCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    client_id: str
    status: Literal["Active", "Completed", "On Hold", "Archived"] = "Active"


class ProjectUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    status: Optional[Literal["Active", "Completed", "On Hold", "Archived"]] = None


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    client_id: str
    client_name: str
    status: Literal["Active", "Completed", "On Hold", "Archived"]
    step_count: int = 0
    task_count: int = 0
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProjectResponse]
    page: int
    page_size: int
    total_items: int
    total_pages: int


# Marketplace Schemas
class MarketplaceItemBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=255)
    description: str = Field(..., max_length=2000)
    category: Literal["AI Starter", "Template", "Tool", "Integration"]
    icon_url: Optional[str] = Field(None, max_length=500)
    popularity_score: int = 0
    is_featured: bool = False
    tags: List[str] = []


class MarketplaceItemResponse(MarketplaceItemBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime


class MarketplaceItemListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MarketplaceItemResponse]
    page: int
    page_size: int
    total_items: int
    total_pages: int


# Favorite Schemas
class FavoriteBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    item_type: Literal["project", "marketplace_item", "chat"]
    item_id: str


class FavoriteCreate(FavoriteBase):
    pass


class FavoriteResponse(FavoriteBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    item_name: str
    created_at: datetime


class FavoriteListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[FavoriteResponse]
    page: int
    page_size: int
    total_items: int
    total_pages: int


# Chat Schemas
class ChatBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field("New Chat", max_length=255)
    project_id: Optional[str] = None
    is_archived: bool = False


class ChatCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field("New Chat", max_length=255)
    project_id: Optional[str] = None
    initial_message: Optional[str] = Field(None, max_length=10000)


class ChatUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(None, min_length=1, max_length=255)


class ChatResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    project_id: Optional[str] = None
    project_name: Optional[str] = None
    is_archived: bool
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
    model_config = ConfigDict(from_attributes=True)
    chat_id: str
    role: Literal["user", "assistant"]
    content: str = Field(..., max_length=50000)


class ChatMessageCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    content: str = Field(..., min_length=1, max_length=10000)


class ChatMessageResponse(ChatMessageBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime


class ChatWithMessagesResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    project_id: Optional[str] = None
    project_name: Optional[str] = None
    is_archived: bool
    messages: List[ChatMessageResponse]
    created_at: datetime
    updated_at: datetime


class ChatMessagePairResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    user_message: ChatMessageResponse
    assistant_message: ChatMessageResponse


# Dashboard Schemas
class TasksByClientItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    client_name: str
    count: int


class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    pending_tasks: int
    completed_tasks_today: int
    active_projects: int
    total_clients: int
    recent_chats: int
    tasks_by_type: dict[str, int]
    tasks_by_client: List[TasksByClientItem]


class RecentActivityBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    activity_type: Literal["task_completed", "task_assigned", "project_created", "chat_started", "project_updated"]
    description: str = Field(..., max_length=500)
    entity_type: Literal["task", "project", "chat"]
    entity_id: str
    entity_name: str


class RecentActivityResponse(RecentActivityBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime


class RecentActivityListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[RecentActivityResponse]


# Notification Schemas
class NotificationBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(..., max_length=255)
    message: str = Field(..., max_length=1000)
    notification_type: Literal["task_assigned", "task_due", "project_update", "system"]
    is_read: bool = False
    entity_type: Optional[Literal["task", "project", "chat"]] = None
    entity_id: Optional[str] = None


class NotificationResponse(NotificationBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime


class NotificationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[NotificationResponse]
    unread_count: int
    page: int
    page_size: int
    total_items: int
    total_pages: int


class MarkAllReadResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    updated_count: int


# User Schemas
class UserProfileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    role: str
    avatar_url: Optional[str] = None
    created_at: datetime