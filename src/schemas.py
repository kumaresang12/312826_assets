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


# Task schemas
class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    client_id: str
    client_name: str
    project_id: str
    project_name: str
    step_id: str
    step_name: str
    journey_id: Optional[str] = None
    journey_name: Optional[str] = None
    task_type: Literal["Review", "Approval", "Input Required"]
    status: Literal["pending", "completed"]
    assigned_at: datetime
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class TaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskResponse]
    pagination: PaginationMeta


class GroupedTaskItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    step_name: str
    task_type: Literal["Review", "Approval", "Input Required"]
    status: Literal["pending", "completed"]
    assigned_at: datetime


class ProjectGroupResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    project_id: str
    project_name: str
    step_count: int
    task_count: int
    tasks: List[GroupedTaskItemResponse]


class ClientGroupResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    client_id: str
    client_name: str
    project_count: int
    task_count: int
    projects: List[ProjectGroupResponse]


class GroupedTaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[ClientGroupResponse]
    pagination: PaginationMeta
    total_tasks: int


class TaskStatusUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Literal["pending", "completed"]


# Client schemas
class ClientResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    task_count: Optional[int] = None


class ClientListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ClientResponse]


# Project schemas
class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    client_id: str
    client_name: Optional[str] = None
    task_count: Optional[int] = None


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProjectResponse]


# Dashboard schemas
class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    pending_tasks: int
    completed_tasks_today: int
    active_projects: int
    total_clients: int
    tasks_by_type: Optional[dict[str, int]] = None


class ActivityItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    type: Literal["task_completed", "task_assigned", "project_created", "chat_started"]
    description: str
    timestamp: datetime
    related_entity_id: Optional[str] = None
    related_entity_type: Optional[Literal["task", "project", "chat"]] = None


class RecentActivityResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ActivityItem]


# Marketplace schemas
class MarketplaceItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: str
    category: Literal["AI Starter", "Template", "Tool", "Integration"]
    icon_url: Optional[str] = None
    popularity: int
    is_favorited: Optional[bool] = None
    created_at: datetime
    updated_at: datetime


class MarketplaceItemListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MarketplaceItemResponse]
    pagination: PaginationMeta


# User Project schemas
class UserProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    client_id: str
    client_name: str
    status: Literal["active", "completed", "archived"]
    task_count: Optional[int] = None
    pending_task_count: Optional[int] = None
    is_favorited: Optional[bool] = None
    created_at: datetime
    updated_at: datetime


class UserProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[UserProjectResponse]
    pagination: PaginationMeta


class ProjectCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    client_id: str


class ProjectUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    status: Optional[Literal["active", "completed", "archived"]] = None


# Favorite schemas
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


class FavoriteCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    item_type: Literal["project", "marketplace_item", "chat"]
    item_id: str


# Chat schemas
class ChatMessageItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    role: Literal["user", "assistant"]
    content: str
    timestamp: datetime


class ChatResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    is_archived: bool
    project_id: Optional[str] = None
    project_name: Optional[str] = None
    message_count: Optional[int] = None
    last_message_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class ChatDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    is_archived: bool
    project_id: Optional[str] = None
    project_name: Optional[str] = None
    messages: List[ChatMessageItem]
    created_at: datetime
    updated_at: datetime


class ChatListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ChatResponse]
    pagination: PaginationMeta


class ChatCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(None, max_length=255)
    project_id: Optional[str] = None
    initial_message: Optional[str] = Field(None, min_length=1, max_length=10000)


class ChatUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(None, max_length=255)
    is_archived: Optional[bool] = None


class ChatMessageRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    content: str = Field(..., min_length=1, max_length=10000)
    agent: Optional[str] = Field(None, max_length=50)


class ChatMessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    user_message: ChatMessageItem
    assistant_message: ChatMessageItem