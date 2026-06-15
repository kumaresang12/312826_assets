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


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Filter Option
class FilterOption(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str


# Client Schemas
class ClientBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=1000)
    industry: Optional[str] = Field(default=None, max_length=100)
    contact_email: Optional[str] = Field(default=None, max_length=255)


class ClientCreate(ClientBase):
    pass


class ClientUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=1000)
    industry: Optional[str] = Field(default=None, max_length=100)
    contact_email: Optional[str] = Field(default=None, max_length=255)


class ClientResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    industry: Optional[str] = None
    contact_email: Optional[str] = None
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
    description: Optional[str] = Field(default=None, max_length=2000)
    status: Optional[Literal["Active", "On Hold", "Completed", "Archived"]] = "Active"
    start_date: Optional[date] = None
    end_date: Optional[date] = None


class ProjectCreate(ProjectBase):
    client_id: str


class ProjectUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    status: Optional[Literal["Active", "On Hold", "Completed", "Archived"]] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    client_id: str
    client_name: str
    description: Optional[str] = None
    status: Literal["Active", "On Hold", "Completed", "Archived"]
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    is_favorite: bool = False
    created_at: datetime
    updated_at: datetime


class ProjectDetailResponse(ProjectResponse):
    task_count: int = 0
    completed_task_count: int = 0


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProjectResponse]
    pagination: PaginationMeta


# Worklist Task Schemas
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
    status: Literal["Mark as Completed", "Completed"]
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


class WorklistTaskStatusUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Literal["Mark as Completed", "Completed"]


class ProjectTaskGroup(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    project_id: str
    project_name: str
    step_count: int = 0
    task_count: int = 0
    tasks: List[WorklistTask]


class ClientTaskGroup(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    client_id: str
    client_name: str
    project_count: int = 0
    task_count: int = 0
    projects: List[ProjectTaskGroup]


class WorklistGroupedResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[ClientTaskGroup]
    total_tasks: int = 0
    total_clients: int = 0


class WorklistFilterOptions(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[FilterOption]
    projects: List[FilterOption]
    task_types: List[Literal["Review", "Approval", "Input Required"]]


# Favorite Schemas
class FavoriteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    project_id: str
    project_name: str
    client_name: str
    added_at: datetime


class FavoriteListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[FavoriteResponse]
    pagination: PaginationMeta


# Dashboard Schemas
class TasksByType(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    Review: int = 0
    Approval: int = 0
    Input_Required: int = Field(default=0, alias="Input Required")


class DashboardSummaryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)
    total_tasks: int = 0
    pending_tasks: int = 0
    completed_tasks: int = 0
    total_projects: int = 0
    active_projects: int = 0
    total_clients: int = 0
    tasks_by_type: dict[str, int]


class ActivityItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    activity_type: Literal["task_assigned", "task_completed", "project_created", "chat_message"]
    description: str
    entity_type: Literal["task", "project", "chat"]
    entity_id: str
    occurred_at: datetime


class RecentActivityResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ActivityItem]


# Marketplace Schemas
class MarketplaceItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: str
    category: Literal["Template", "Accelerator", "Tool", "Integration"]
    icon_url: Optional[str] = None
    popularity_score: int = 0
    created_at: datetime


class MarketplaceItemListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MarketplaceItem]
    pagination: PaginationMeta


class MarketplaceItemDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: str
    long_description: Optional[str] = None
    category: Literal["Template", "Accelerator", "Tool", "Integration"]
    icon_url: Optional[str] = None
    popularity_score: int = 0
    features: List[str] = []
    version: Optional[str] = None
    documentation_url: Optional[str] = None
    created_at: datetime
    updated_at: datetime


# Chat Schemas
class ChatCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, max_length=255)
    project_id: Optional[str] = None


class ChatUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, max_length=255)
    is_archived: Optional[bool] = None


class ChatResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: Optional[str] = None
    project_id: Optional[str] = None
    project_name: Optional[str] = None
    is_archived: bool = False
    message_count: int = 0
    last_message_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class ChatMessage(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    chat_id: str
    role: Literal["user", "assistant"]
    content: str
    created_at: datetime


class ChatDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: Optional[str] = None
    project_id: Optional[str] = None
    project_name: Optional[str] = None
    is_archived: bool = False
    messages: List[ChatMessage] = []
    created_at: datetime
    updated_at: datetime


class ChatListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ChatResponse]
    pagination: PaginationMeta


class ChatMessageCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    content: str = Field(..., min_length=1, max_length=10000)


class ChatMessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    user_message: ChatMessage
    assistant_message: ChatMessage


# User Schemas
class UserProfileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    role: Optional[str] = None
    avatar_url: Optional[str] = None
    created_at: datetime


# Notification Schemas
class NotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    message: str
    notification_type: Literal["task_assigned", "task_completed", "mention", "system"]
    is_read: bool = False
    entity_type: Optional[Literal["task", "project", "chat"]] = None
    entity_id: Optional[str] = None
    created_at: datetime


class NotificationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[NotificationResponse]
    pagination: PaginationMeta
    unread_count: int = 0


class MarkAllReadResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    marked_count: int


class UnreadCountResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    unread_count: int