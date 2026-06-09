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


# Client schemas
class ClientBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)


class ClientCreate(ClientBase):
    pass


class ClientUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=255)


class ClientResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    created_at: datetime
    updated_at: datetime


class ClientListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ClientResponse]
    pagination: PaginationMeta


# Project schemas
class ProjectBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = None
    status: Literal['active', 'completed', 'archived'] = 'active'


class ProjectCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    client_id: str
    description: Optional[str] = None
    status: Literal['active', 'completed', 'archived'] = 'active'


class ProjectUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = None
    status: Optional[Literal['active', 'completed', 'archived']] = None


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    client_id: str
    client_name: str
    description: Optional[str] = None
    status: Literal['active', 'completed', 'archived']
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProjectResponse]
    pagination: PaginationMeta


# Task schemas
class TaskStatusUpdate(BaseModel):
    status: Literal['pending', 'completed']


class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    client_id: str
    client_name: str
    project_id: str
    project_name: str
    step_name: str
    task_type: Literal['Review', 'Approval', 'Input_Required']
    status: Literal['pending', 'completed']
    assigned_at: datetime
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class TaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskResponse]
    pagination: PaginationMeta


class ProjectTaskGroup(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    project_id: str
    project_name: str
    step_count: int
    task_count: int
    tasks: List[TaskResponse]


class ClientTaskGroup(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    client_id: str
    client_name: str
    project_count: int
    task_count: int
    projects: List[ProjectTaskGroup]


class TaskGroupedResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_tasks: int
    total_clients: int
    clients: List[ClientTaskGroup]


class FilterOption(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str


class ProjectFilterOption(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    client_id: str


class TaskFilterOptions(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[FilterOption]
    projects: List[ProjectFilterOption]
    task_types: List[Literal['Review', 'Approval', 'Input_Required']]


# Dashboard schemas
class ClientTaskCount(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    client_name: str
    count: int


class TaskTypeCount(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    task_type: Literal['Review', 'Approval', 'Input_Required']
    count: int


class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_tasks: int
    pending_tasks: int
    completed_tasks: int
    tasks_by_client: List[ClientTaskCount]
    tasks_by_type: List[TaskTypeCount]


class RecentTasksResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskResponse]


# Marketplace schemas
class MarketplaceItemBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = None
    category: Literal['solution', 'template', 'asset']
    tags: List[str] = []


class MarketplaceItemCreate(MarketplaceItemBase):
    pass


class MarketplaceItemUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = None
    category: Optional[Literal['solution', 'template', 'asset']] = None
    tags: Optional[List[str]] = None


class MarketplaceItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    category: Literal['solution', 'template', 'asset']
    tags: List[str]
    popularity: int
    is_favorited: bool
    created_at: datetime
    updated_at: datetime


class MarketplaceListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MarketplaceItemResponse]
    pagination: PaginationMeta


# Favorite schemas
class FavoriteCreate(BaseModel):
    item_type: Literal['task', 'project', 'marketplace_item']
    item_id: str


class FavoriteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    item_type: Literal['task', 'project', 'marketplace_item']
    item_id: str
    item_name: str
    created_at: datetime


class FavoriteListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[FavoriteResponse]
    pagination: PaginationMeta


class FavoriteCheckResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    is_favorited: bool
    favorite_id: Optional[str] = None


# Notification schemas
class NotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    message: str
    notification_type: Literal['task_assigned', 'task_completed', 'project_update', 'system']
    is_read: bool
    related_item_type: Optional[Literal['task', 'project', 'marketplace_item']] = None
    related_item_id: Optional[str] = None
    created_at: datetime


class NotificationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[NotificationResponse]
    pagination: PaginationMeta
    unread_count: int


class MarkAllReadResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    updated_count: int


class UnreadCountResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    count: int