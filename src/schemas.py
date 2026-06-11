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


# Pagination
class PaginationMeta(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    page: int
    page_size: int
    total_items: int
    total_pages: int


# Task Schemas
class TaskBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    client_id: Optional[str] = None
    client_name: str
    project_id: Optional[str] = None
    project_name: str
    step_id: Optional[str] = None
    step_name: str
    task_type: Literal["Review", "Approval", "Input Required"]
    status: Literal["pending", "completed"]


class TaskResponse(TaskBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    assigned_at: datetime
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class TaskStatusUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Literal["pending", "completed"]


class TaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskResponse]
    pagination: PaginationMeta


class TaskFilterOptions(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[str]
    projects: List[str]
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
    created_at: datetime
    updated_at: datetime


class ClientListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ClientResponse]
    pagination: PaginationMeta


# Project Schemas
class ProjectBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    client_id: str
    status: Literal["active", "completed", "on_hold", "archived"] = "active"


class ProjectCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    client_id: str
    status: Optional[Literal["active", "completed", "on_hold", "archived"]] = "active"


class ProjectUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    status: Optional[Literal["active", "completed", "on_hold", "archived"]] = None


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    client_id: str
    client_name: Optional[str] = None
    status: Literal["active", "completed", "on_hold", "archived"]
    task_count: int = 0
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProjectResponse]
    pagination: PaginationMeta


# Marketplace Schemas
class MarketplaceItemBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    category: Literal["ai_starter", "template", "tool", "integration"]
    icon_url: Optional[str] = Field(None, max_length=500)
    is_featured: bool = False


class MarketplaceItemResponse(MarketplaceItemBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    popularity: int = 0
    created_at: datetime
    updated_at: datetime


class MarketplaceItemListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MarketplaceItemResponse]
    pagination: PaginationMeta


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
    item_name: Optional[str] = None
    created_at: datetime


class FavoriteListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[FavoriteResponse]
    pagination: PaginationMeta


# Dashboard Schemas
class TasksByType(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    Review: int = 0
    Approval: int = 0
    Input_Required: int = Field(0, alias="Input Required")


class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    pending_tasks: int
    completed_tasks_today: int
    active_projects: int
    total_clients: int
    tasks_by_type: Optional[dict[str, int]] = None


# Activity Schemas
class ActivityBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    activity_type: Literal["task_completed", "task_assigned", "project_created", "chat_started"]
    description: str = Field(..., max_length=500)
    entity_type: Optional[str] = Field(None, max_length=50)
    entity_id: Optional[str] = None


class ActivityResponse(ActivityBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    timestamp: datetime


class ActivityListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ActivityResponse]


# Chat Schemas
class ChatBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(..., min_length=1, max_length=255)
    project_id: Optional[str] = None
    is_archived: bool = False


class ChatCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(..., min_length=1, max_length=255)
    project_id: Optional[str] = None


class ChatUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(None, min_length=1, max_length=255)


class ChatArchiveUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    is_archived: bool


class ChatResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    project_id: Optional[str] = None
    project_name: Optional[str] = None
    is_archived: bool = False
    message_count: int = 0
    created_at: datetime
    updated_at: datetime


class ChatListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ChatResponse]
    pagination: PaginationMeta


# Chat Message Schemas
class ChatMessageBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    role: Literal["user", "assistant"]
    content: str


class ChatMessageCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    content: str = Field(..., min_length=1, max_length=10000)


class ChatMessageResponse(ChatMessageBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    timestamp: datetime


class ChatWithMessagesResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    project_id: Optional[str] = None
    project_name: Optional[str] = None
    is_archived: bool = False
    messages: List[ChatMessageResponse]
    created_at: datetime
    updated_at: datetime


class ChatMessagePairResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    user_message: ChatMessageResponse
    assistant_message: ChatMessageResponse


# User Profile Schemas
class UserProfileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: Optional[str] = None
    role: str
    avatar_url: Optional[str] = None