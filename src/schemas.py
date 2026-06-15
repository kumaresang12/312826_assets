from datetime import datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, ConfigDict, Field


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


class PaginationMeta(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    page: int
    page_size: int
    total_items: int
    total_pages: int


# Client schemas
class ClientBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=255)
    description: Optional[str] = None


class ClientCreate(ClientBase):
    pass


class ClientUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=255)
    description: Optional[str] = None


class ClientResponse(ClientBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime


class ClientListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ClientResponse]
    pagination: PaginationMeta


# Project schemas
class ProjectBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=255)
    description: Optional[str] = None
    client_id: str
    status: Literal["active", "completed", "on_hold", "archived"] = "active"


class ProjectCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(min_length=1, max_length=255)
    description: Optional[str] = None
    client_id: str


class ProjectUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, min_length=1, max_length=255)
    description: Optional[str] = None
    status: Optional[Literal["active", "completed", "on_hold", "archived"]] = None


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    client_id: str
    client_name: str
    status: Literal["active", "completed", "on_hold", "archived"]
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProjectResponse]
    pagination: PaginationMeta


# WorklistTask schemas
class WorklistTask(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    client_id: str
    client_name: str
    project_id: str
    project_name: str
    step_id: str
    step_name: str
    task_type: Literal["Review", "Approval", "Input Required"]
    status: Literal["pending", "completed"]
    assigned_at: datetime
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class WorklistTaskResponse(WorklistTask):
    pass


class WorklistTaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[WorklistTask]
    pagination: PaginationMeta


class TaskStatusUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Literal["pending", "completed"]


# Tree view schemas
class TreeTaskItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    step_name: str
    task_type: Literal["Review", "Approval", "Input Required"]
    status: Literal["pending", "completed"]


class TreeProjectItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    project_id: str
    project_name: str
    step_count: int
    task_count: int
    tasks: List[TreeTaskItem]


class TreeClientItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    client_id: str
    client_name: str
    project_count: int
    task_count: int
    projects: List[TreeProjectItem]


class WorklistTreeResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[TreeClientItem]
    total_tasks: int
    total_clients: int


# Filter options schemas
class FilterOption(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str


class FilterOptionsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[FilterOption]
    projects: List[FilterOption]
    task_types: List[Literal["Review", "Approval", "Input Required"]]


# Dashboard schemas
class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_pending_tasks: int
    total_completed_tasks: int
    total_projects: int
    total_clients: int
    tasks_by_type: dict[str, int]
    recent_activity: List[WorklistTask]


# Marketplace schemas
class MarketplaceItemBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=255)
    description: str
    category: Literal["ai_starter", "template", "tool", "integration"]
    icon_url: Optional[str] = None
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
    pagination: PaginationMeta


# Favorite schemas
class FavoriteBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    item_type: Literal["project", "marketplace_item", "chat"]
    item_id: str


class FavoriteCreateRequest(FavoriteBase):
    pass


class FavoriteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    item_type: Literal["project", "marketplace_item", "chat"]
    item_id: str
    item_name: str
    created_at: datetime


class FavoriteListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[FavoriteResponse]
    pagination: PaginationMeta


# Chat schemas
class ChatBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(default="New Chat", max_length=255)
    is_archived: bool = False
    project_id: Optional[str] = None


class ChatCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default="New Chat", max_length=255)
    project_id: Optional[str] = None


class ChatUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, max_length=255)
    is_archived: Optional[bool] = None


class ChatResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    is_archived: bool
    project_id: Optional[str] = None
    last_message_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class ChatMessage(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    role: Literal["user", "assistant"]
    content: str
    created_at: datetime


class ChatDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    is_archived: bool
    project_id: Optional[str] = None
    messages: List[ChatMessage]
    created_at: datetime
    updated_at: datetime


class ChatListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ChatResponse]
    pagination: PaginationMeta


class ChatMessageCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    content: str = Field(min_length=1)


class ChatMessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    user_message: ChatMessage
    assistant_message: ChatMessage


# User schemas
class UserProfileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    role: Optional[str] = None
    avatar_url: Optional[str] = None
    created_at: datetime


# Notification schemas
class NotificationBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(max_length=255)
    message: str
    type: Literal["task_assigned", "task_completed", "project_update", "system"]
    is_read: bool = False
    related_entity_type: Optional[str] = None
    related_entity_id: Optional[str] = None


class NotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    message: str
    type: Literal["task_assigned", "task_completed", "project_update", "system"]
    is_read: bool
    related_entity_type: Optional[str] = None
    related_entity_id: Optional[str] = None
    created_at: datetime


class NotificationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[NotificationResponse]
    unread_count: int
    pagination: PaginationMeta


class MarkAllReadResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    updated_count: int