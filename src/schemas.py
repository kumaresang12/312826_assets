from datetime import datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


# Pagination
class PaginationMeta(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    page: int = Field(ge=1)
    page_size: int = Field(ge=1)
    total_items: int = Field(ge=0)
    total_pages: int = Field(ge=0)


# Task schemas
class TaskBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    client_id: str
    client_name: str = Field(max_length=255)
    project_id: str
    project_name: str = Field(max_length=255)
    step_id: str
    step_name: str = Field(max_length=255)
    task_type: Literal["Review", "Approval", "Input Required"]
    status: Literal["pending", "completed"] = "pending"
    assigned_at: datetime
    completed_at: Optional[datetime] = None


class TaskResponse(TaskBase):
    id: str
    created_at: datetime
    updated_at: datetime


class TaskStatusUpdate(BaseModel):
    status: Literal["pending", "completed"]


class TaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskResponse]
    pagination: PaginationMeta


class GroupedProject(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    project_id: str
    project_name: str = Field(max_length=255)
    step_count: int = Field(ge=0)
    task_count: int = Field(ge=0)
    tasks: List[TaskResponse]


class GroupedClient(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    client_id: str
    client_name: str = Field(max_length=255)
    project_count: int = Field(ge=0)
    task_count: int = Field(ge=0)
    projects: List[GroupedProject]


class GroupedTasksResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[GroupedClient]
    total_tasks: int = Field(ge=0)
    total_clients: int = Field(ge=0)
    pagination: PaginationMeta


class FilterOptionClient(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str = Field(max_length=255)


class FilterOptionProject(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str = Field(max_length=255)
    client_id: str


class TaskFilterOptions(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[FilterOptionClient]
    projects: List[FilterOptionProject]
    task_types: List[Literal["Review", "Approval", "Input Required"]]


# Client schemas
class ClientBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=255, min_length=1)
    description: Optional[str] = Field(default=None, max_length=1000)
    industry: Optional[str] = Field(default=None, max_length=100)
    logo_url: Optional[str] = Field(default=None, max_length=500)


class ClientCreate(ClientBase):
    pass


class ClientUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=255, min_length=1)
    description: Optional[str] = Field(default=None, max_length=1000)
    industry: Optional[str] = Field(default=None, max_length=100)
    logo_url: Optional[str] = Field(default=None, max_length=500)


class ClientResponse(ClientBase):
    id: str
    project_count: int = Field(ge=0, default=0)
    created_at: datetime
    updated_at: datetime


class ClientListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ClientResponse]
    pagination: PaginationMeta


# Project schemas
class ProjectBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=255, min_length=1)
    description: Optional[str] = Field(default=None, max_length=2000)
    client_id: str
    status: Literal["active", "completed", "on_hold", "archived"] = "active"
    is_favorite: bool = False


class ProjectCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=255, min_length=1)
    description: Optional[str] = Field(default=None, max_length=2000)
    client_id: str
    status: Literal["active", "completed", "on_hold", "archived"] = "active"


class ProjectUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=255, min_length=1)
    description: Optional[str] = Field(default=None, max_length=2000)
    status: Optional[Literal["active", "completed", "on_hold", "archived"]] = None


class ProjectResponse(ProjectBase):
    id: str
    client_name: str = Field(max_length=255)
    task_count: int = Field(ge=0, default=0)
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProjectResponse]
    pagination: PaginationMeta


# Dashboard schemas
class TasksByType(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    Review: int = Field(ge=0, default=0)
    Approval: int = Field(ge=0, default=0)
    Input_Required: int = Field(ge=0, default=0, alias="Input Required")


class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_tasks: int = Field(ge=0)
    pending_tasks: int = Field(ge=0)
    completed_tasks: int = Field(ge=0)
    total_projects: int = Field(ge=0)
    active_projects: int = Field(ge=0)
    total_clients: int = Field(ge=0)
    tasks_by_type: Optional[dict[str, int]] = None


class RecentActivity(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    type: Literal["task_completed", "task_assigned", "project_created", "chat_created"]
    title: str = Field(max_length=255)
    description: str = Field(max_length=500)
    reference_id: Optional[str] = None
    reference_type: Optional[Literal["task", "project", "chat"]] = None
    timestamp: datetime


class RecentActivityResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[RecentActivity]


# Marketplace schemas
class MarketplaceItemBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=255)
    category: Literal["ai_starter", "template", "integration", "tool"]
    description: str = Field(max_length=2000)
    short_description: Optional[str] = Field(default=None, max_length=300)
    icon_url: Optional[str] = Field(default=None, max_length=500)
    is_featured: bool = False
    popularity_score: int = Field(ge=0, default=0)
    tags: List[str] = Field(default_factory=list)


class MarketplaceItemResponse(MarketplaceItemBase):
    id: str
    install_count: int = Field(ge=0, default=0)
    created_at: datetime


class MarketplaceItemListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MarketplaceItemResponse]
    pagination: PaginationMeta


class InstallMarketplaceItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    project_id: Optional[str] = None


class InstalledItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    marketplace_item_id: str
    project_id: Optional[str] = None
    installed_at: datetime


# Favorite schemas
class FavoriteBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    type: Literal["project", "marketplace_item", "chat"]
    reference_id: str


class FavoriteCreate(FavoriteBase):
    pass


class FavoriteResponse(FavoriteBase):
    id: str
    reference_name: str = Field(max_length=255)
    created_at: datetime


class FavoriteListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[FavoriteResponse]
    pagination: PaginationMeta


# Chat schemas
class ChatBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(max_length=255, min_length=1)
    project_id: Optional[str] = None
    is_archived: bool = False


class ChatCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(max_length=255, min_length=1)
    project_id: Optional[str] = None


class ChatUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, max_length=255, min_length=1)


class ChatResponse(ChatBase):
    id: str
    project_name: Optional[str] = Field(default=None, max_length=255)
    message_count: int = Field(ge=0, default=0)
    last_message_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class ChatListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ChatResponse]
    pagination: PaginationMeta


class ChatMessageBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    chat_id: str
    role: Literal["user", "assistant", "system"]
    content: str = Field(max_length=50000)


class ChatMessageCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    content: str = Field(max_length=50000, min_length=1)
    agent_type: Optional[str] = Field(default="Auto", max_length=50)


class ChatMessageResponse(ChatMessageBase):
    id: str
    created_at: datetime


class ChatMessageListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ChatMessageResponse]
    pagination: PaginationMeta


# Notification schemas
class NotificationBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    type: Literal["task_assigned", "task_completed", "mention", "system"]
    title: str = Field(max_length=255)
    message: str = Field(max_length=500)
    is_read: bool = False
    reference_id: Optional[str] = None
    reference_type: Optional[Literal["task", "project", "chat"]] = None


class NotificationResponse(NotificationBase):
    id: str
    created_at: datetime


class NotificationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[NotificationResponse]
    pagination: PaginationMeta
    unread_count: int = Field(ge=0)


# User schemas
class UserProfileBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=255)
    email: str = Field(max_length=255)
    role: str = Field(max_length=100)
    avatar_url: Optional[str] = Field(default=None, max_length=500)


class UserProfileUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=255, min_length=1)
    role: Optional[str] = Field(default=None, max_length=100)
    avatar_url: Optional[str] = Field(default=None, max_length=500)


class UserProfileResponse(UserProfileBase):
    id: str


class UserPreferencesBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    theme: Literal["light", "dark", "system"] = "system"
    notifications_enabled: bool = True
    default_view: Literal["flat", "grouped"] = "flat"


class UserPreferencesUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    theme: Optional[Literal["light", "dark", "system"]] = None
    notifications_enabled: Optional[bool] = None
    default_view: Optional[Literal["flat", "grouped"]] = None


class UserPreferencesResponse(UserPreferencesBase):
    id: str