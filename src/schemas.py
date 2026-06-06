from datetime import datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Task Schemas
class TaskBase(BaseModel):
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
    status: Literal["Pending", "Completed"]


class TaskResponse(TaskBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    assigned_at: datetime
    created_at: datetime
    updated_at: datetime


class TaskListResponse(BaseModel):
    items: List[TaskResponse]
    page: int
    page_size: int
    total_items: int
    total_pages: int


class ProjectTaskGroup(BaseModel):
    project_id: str
    project_name: str
    step_count: int
    task_count: int
    tasks: List[TaskResponse]


class ClientTaskGroup(BaseModel):
    client_id: str
    client_name: str
    project_count: int
    task_count: int
    projects: List[ProjectTaskGroup]


class GroupedTasksResponse(BaseModel):
    clients: List[ClientTaskGroup]
    total_tasks: int
    total_clients: int
    page: int
    page_size: int
    total_pages: int


class FilterOption(BaseModel):
    id: str
    name: str


class TaskFilterOptions(BaseModel):
    clients: List[FilterOption]
    projects: List[FilterOption]
    task_types: List[Literal["Review", "Approval", "Input Required"]]


# Client Schemas
class ClientBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=1000)
    industry: Optional[str] = Field(None, max_length=100)


class ClientCreate(ClientBase):
    pass


class ClientUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=1000)
    industry: Optional[str] = Field(None, max_length=100)


class ClientResponse(ClientBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    project_count: int = 0
    created_at: datetime
    updated_at: datetime


class ClientListResponse(BaseModel):
    items: List[ClientResponse]
    page: int
    page_size: int
    total_items: int
    total_pages: int


# Project Schemas
class ProjectBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    client_id: str
    status: Literal["Active", "Completed", "On Hold", "Archived"] = "Active"


class ProjectCreate(ProjectBase):
    pass


class ProjectUpdate(BaseModel):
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
    task_count: int = 0
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    items: List[ProjectResponse]
    page: int
    page_size: int
    total_items: int
    total_pages: int


# Dashboard Schemas
class TasksByType(BaseModel):
    Review: int = 0
    Approval: int = 0
    Input_Required: int = Field(0, alias="Input Required")

    model_config = ConfigDict(populate_by_name=True)


class DashboardStats(BaseModel):
    pending_tasks: int
    completed_tasks_today: int
    active_projects: int
    total_clients: int
    tasks_by_type: dict[str, int]


# Activity Schemas
class ActivityBase(BaseModel):
    activity_type: Literal["task_completed", "task_assigned", "project_created", "chat_started"]
    description: str = Field(..., max_length=500)
    entity_type: Literal["task", "project", "chat"]
    entity_id: str


class ActivityResponse(ActivityBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime


class ActivityListResponse(BaseModel):
    items: List[ActivityResponse]


# Marketplace Schemas
class MarketplaceItemBase(BaseModel):
    name: str = Field(..., max_length=255)
    description: str = Field(..., max_length=2000)
    category: Literal["AI Agents", "Templates", "Integrations", "Analytics", "Automation"]
    rating: float = Field(..., ge=0, le=5)
    downloads: int = Field(0, ge=0)
    author: str = Field(..., max_length=255)
    icon_url: Optional[str] = Field(None, max_length=500)


class MarketplaceItemResponse(MarketplaceItemBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    is_favorited: bool = False
    created_at: datetime
    updated_at: datetime


class MarketplaceItemListResponse(BaseModel):
    items: List[MarketplaceItemResponse]
    page: int
    page_size: int
    total_items: int
    total_pages: int


# Favorite Schemas
class FavoriteBase(BaseModel):
    entity_type: Literal["project", "marketplace_item", "client"]
    entity_id: str


class FavoriteCreate(FavoriteBase):
    pass


class FavoriteResponse(FavoriteBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    entity_name: str
    created_at: datetime


class FavoriteListResponse(BaseModel):
    items: List[FavoriteResponse]
    page: int
    page_size: int
    total_items: int
    total_pages: int


# Chat Schemas
class ChatBase(BaseModel):
    title: str = Field("New Chat", max_length=255)
    project_id: Optional[str] = None
    is_archived: bool = False


class ChatCreate(BaseModel):
    title: Optional[str] = Field("New Chat", max_length=255)
    project_id: Optional[str] = None


class ChatUpdate(BaseModel):
    title: Optional[str] = Field(None, max_length=255)
    is_archived: Optional[bool] = None


class ChatResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    project_id: Optional[str] = None
    is_archived: bool
    last_message_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class ChatListResponse(BaseModel):
    items: List[ChatResponse]
    page: int
    page_size: int
    total_items: int
    total_pages: int


class ChatMessageBase(BaseModel):
    chat_id: str
    role: Literal["user", "assistant"]
    content: str


class ChatMessageCreate(BaseModel):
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
    is_archived: bool
    messages: List[ChatMessageResponse]
    created_at: datetime
    updated_at: datetime


class ChatMessagePairResponse(BaseModel):
    user_message: ChatMessageResponse
    assistant_message: ChatMessageResponse


# Notification Schemas
class NotificationBase(BaseModel):
    title: str = Field(..., max_length=255)
    message: str = Field(..., max_length=1000)
    notification_type: Literal["task_assigned", "task_completed", "mention", "system"]
    is_read: bool = False
    entity_type: Optional[Literal["task", "project", "chat"]] = None
    entity_id: Optional[str] = None


class NotificationResponse(NotificationBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime


class NotificationListResponse(BaseModel):
    items: List[NotificationResponse]
    unread_count: int
    page: int
    page_size: int
    total_items: int
    total_pages: int


class UpdatedCountResponse(BaseModel):
    updated_count: int


# User Schemas
class UserProfile(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    role: str
    avatar_url: Optional[str] = None