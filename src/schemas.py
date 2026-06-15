from datetime import datetime
from typing import Optional, List, Any, Literal
from pydantic import BaseModel, ConfigDict, Field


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


# User
class User(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    role: str
    avatar_url: Optional[str] = None
    created_at: datetime


# Client
class ClientBase(BaseModel):
    name: str = Field(max_length=255)
    description: Optional[str] = Field(default=None, max_length=1000)
    industry: Optional[str] = Field(default=None, max_length=100)


class ClientCreate(ClientBase):
    pass


class ClientUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=255)
    description: Optional[str] = Field(default=None, max_length=1000)
    industry: Optional[str] = Field(default=None, max_length=100)


class Client(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    industry: Optional[str] = None
    project_count: Optional[int] = 0
    created_at: datetime
    updated_at: datetime


class ClientListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[Client]
    pagination: PaginationMeta


# Project Step
class ProjectStep(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    order_index: int
    task_count: Optional[int] = 0


# Project
class ProjectBase(BaseModel):
    name: str = Field(max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    status: Literal["active", "completed", "on_hold", "archived"] = "active"


class ProjectCreate(ProjectBase):
    client_id: str


class ProjectUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    status: Optional[Literal["active", "completed", "on_hold", "archived"]] = None


class Project(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    client_id: str
    client_name: str
    name: str
    description: Optional[str] = None
    status: Literal["active", "completed", "on_hold", "archived"]
    step_count: Optional[int] = 0
    task_count: Optional[int] = 0
    created_at: datetime
    updated_at: datetime


class ProjectDetail(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    client_id: str
    client_name: str
    name: str
    description: Optional[str] = None
    status: Literal["active", "completed", "on_hold", "archived"]
    steps: List[ProjectStep]
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[Project]
    pagination: PaginationMeta


# Worklist Task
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


class WorklistTaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[WorklistTask]
    pagination: PaginationMeta


class TaskStatusUpdateRequest(BaseModel):
    status: Literal["pending", "completed"]


# Grouped Response
class ProjectTaskGroup(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    project_id: str
    project_name: str
    step_count: int
    task_count: int
    tasks: List[WorklistTask]


class ClientTaskGroup(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    client_id: str
    client_name: str
    project_count: int
    task_count: int
    projects: List[ProjectTaskGroup]


class WorklistGroupedResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[ClientTaskGroup]
    total_tasks: int
    total_clients: int
    pagination: Optional[PaginationMeta] = None


# Filter Options
class FilterOption(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str


class WorklistFilterOptions(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[FilterOption]
    projects: List[FilterOption]
    task_types: List[Literal["Review", "Approval", "Input Required"]]


# Dashboard
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    pending_tasks: int
    completed_tasks_today: int
    active_projects: int
    total_clients: int
    tasks_by_type: dict[str, int]


class ActivityItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    activity_type: Literal["task_completed", "task_assigned", "project_created", "chat_started"]
    description: str
    entity_type: Optional[Literal["task", "project", "chat"]] = None
    entity_id: Optional[str] = None
    timestamp: datetime


class RecentActivityResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ActivityItem]


# Marketplace
class MarketplaceItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    category: Literal["ai_starter", "template", "tool", "integration"]
    short_description: str
    icon_url: Optional[str] = None
    popularity_score: int
    is_featured: bool = False
    created_at: datetime


class MarketplaceItemDetail(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    category: Literal["ai_starter", "template", "tool", "integration"]
    short_description: str
    full_description: str
    icon_url: Optional[str] = None
    documentation_url: Optional[str] = None
    features: List[str] = []
    popularity_score: int
    is_featured: bool
    created_at: datetime
    updated_at: datetime


class MarketplaceItemListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MarketplaceItem]
    pagination: PaginationMeta


# Favorites
class Favorite(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    item_type: Literal["project", "marketplace_item", "chat"]
    item_id: str
    item_name: str
    created_at: datetime


class FavoriteCreate(BaseModel):
    item_type: Literal["project", "marketplace_item", "chat"]
    item_id: str


class FavoriteListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[Favorite]
    pagination: PaginationMeta


# Chat
class ChatMessage(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    role: Literal["user", "assistant"]
    content: str
    created_at: datetime


class Chat(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    project_id: Optional[str] = None
    project_name: Optional[str] = None
    is_archived: bool = False
    last_message_at: Optional[datetime] = None
    message_count: Optional[int] = 0
    created_at: datetime
    updated_at: datetime


class ChatDetail(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    project_id: Optional[str] = None
    project_name: Optional[str] = None
    is_archived: bool
    messages: List[ChatMessage]
    created_at: datetime
    updated_at: datetime


class ChatCreate(BaseModel):
    title: str = Field(default="New Chat", max_length=255)
    project_id: Optional[str] = None
    initial_message: Optional[str] = Field(default=None, max_length=50000)


class ChatUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=255)
    is_archived: Optional[bool] = None


class ChatMessageCreate(BaseModel):
    content: str = Field(min_length=1, max_length=50000)


class ChatMessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    user_message: ChatMessage
    assistant_message: ChatMessage


class ChatListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[Chat]