from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Pagination Meta
class PaginationMeta(BaseModel):
    page: int
    page_size: int
    total_items: int
    total_pages: int


# User schemas
class UserProfileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    role: str
    avatar_url: Optional[str] = None
    created_at: datetime


# Client schemas
class ClientCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=1000)


class ClientUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=1000)


class ClientResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    project_count: Optional[int] = 0
    created_at: datetime
    updated_at: datetime


class ClientListResponse(BaseModel):
    items: List[ClientResponse]
    pagination: PaginationMeta


# Step schemas
class StepResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    project_id: str
    description: Optional[str] = None
    order: int
    created_at: datetime
    updated_at: datetime


# Project schemas
class ProjectCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    client_id: str
    description: Optional[str] = Field(None, max_length=2000)
    status: Optional[Literal['active', 'completed', 'on_hold', 'cancelled']] = 'active'


class ProjectUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    status: Optional[Literal['active', 'completed', 'on_hold', 'cancelled']] = None


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    client_id: str
    client_name: str
    description: Optional[str] = None
    status: Literal['active', 'completed', 'on_hold', 'cancelled']
    step_count: Optional[int] = 0
    task_count: Optional[int] = 0
    created_at: datetime
    updated_at: datetime


class ProjectDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    client_id: str
    client_name: str
    description: Optional[str] = None
    status: Literal['active', 'completed', 'on_hold', 'cancelled']
    steps: List[StepResponse]
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    items: List[ProjectResponse]
    pagination: PaginationMeta


# Worklist Task schemas
class WorklistTask(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    client_id: str
    client_name: str
    project_id: str
    project_name: str
    step_id: str
    step_name: str
    task_type: Literal['review', 'approval', 'input_required']
    status: Literal['pending', 'completed']
    assigned_at: datetime
    completed_at: Optional[datetime] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


class WorklistTaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    client_id: str
    client_name: str
    project_id: str
    project_name: str
    step_id: str
    step_name: str
    task_type: Literal['review', 'approval', 'input_required']
    status: Literal['pending', 'completed']
    assigned_at: datetime
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class WorklistTaskListResponse(BaseModel):
    items: List[WorklistTask]
    pagination: PaginationMeta


class WorklistTaskStatusUpdate(BaseModel):
    status: Literal['pending', 'completed']


# Grouped worklist schemas
class ProjectGroup(BaseModel):
    project_id: str
    project_name: str
    step_count: int
    task_count: int
    tasks: List[WorklistTask]


class ClientGroup(BaseModel):
    client_id: str
    client_name: str
    project_count: int
    task_count: int
    projects: List[ProjectGroup]


class WorklistGroupedResponse(BaseModel):
    clients: List[ClientGroup]
    total_tasks: int
    total_clients: int
    pagination: PaginationMeta


# Filter schemas
class FilterOption(BaseModel):
    id: str
    name: str


class WorklistFiltersResponse(BaseModel):
    clients: List[FilterOption]
    projects: List[FilterOption]
    task_types: List[Literal['review', 'approval', 'input_required']]


# Dashboard schemas
class TaskByType(BaseModel):
    task_type: Literal['review', 'approval', 'input_required']
    count: int


class TaskByClient(BaseModel):
    client_id: str
    client_name: str
    count: int


class DashboardStatsResponse(BaseModel):
    total_tasks: int
    pending_tasks: int
    completed_tasks: int
    total_projects: int
    active_projects: int
    tasks_by_type: List[TaskByType]
    tasks_by_client: List[TaskByClient]


# Activity schemas
class ActivityItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    activity_type: Literal['task_assigned', 'task_completed', 'project_created', 'project_updated', 'chat_started']
    description: str
    entity_type: Literal['task', 'project', 'chat']
    entity_id: str
    entity_name: Optional[str] = None
    created_at: datetime


class RecentActivityResponse(BaseModel):
    items: List[ActivityItem]


# Marketplace schemas
class MarketplaceItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    category: Literal['ai_starter', 'template', 'tool', 'integration']
    description: str
    icon_url: Optional[str] = None
    popularity_score: int
    is_featured: bool = False
    created_at: datetime


class MarketplaceItemListResponse(BaseModel):
    items: List[MarketplaceItem]
    pagination: PaginationMeta


class MarketplaceItemDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    category: Literal['ai_starter', 'template', 'tool', 'integration']
    description: str
    full_description: str
    icon_url: Optional[str] = None
    popularity_score: int
    is_featured: bool = False
    features: List[str] = []
    created_at: datetime
    updated_at: datetime


# Favorite schemas
class FavoriteCreate(BaseModel):
    entity_type: Literal['project', 'marketplace_item', 'chat']
    entity_id: str


class FavoriteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    entity_type: Literal['project', 'marketplace_item', 'chat']
    entity_id: str
    entity_name: str
    created_at: datetime


class FavoriteListResponse(BaseModel):
    items: List[FavoriteResponse]
    pagination: PaginationMeta


# Chat schemas
class ChatCreate(BaseModel):
    title: Optional[str] = Field(None, max_length=255)
    project_id: Optional[str] = None


class ChatUpdate(BaseModel):
    title: Optional[str] = Field(None, max_length=255)
    is_archived: Optional[bool] = None


class ChatResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    project_id: Optional[str] = None
    project_name: Optional[str] = None
    is_archived: bool = False
    message_count: Optional[int] = 0
    last_message_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class ChatMessage(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    chat_id: str
    role: Literal['user', 'assistant']
    content: str
    created_at: datetime


class ChatDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    project_id: Optional[str] = None
    project_name: Optional[str] = None
    is_archived: bool = False
    messages: List[ChatMessage]
    created_at: datetime
    updated_at: datetime


class ChatListResponse(BaseModel):
    items: List[ChatResponse]
    pagination: PaginationMeta


class ChatMessageCreate(BaseModel):
    content: str = Field(..., min_length=1, max_length=10000)
    agent: Optional[str] = Field(None, max_length=50)


class ChatMessageResponse(BaseModel):
    user_message: ChatMessage
    assistant_message: ChatMessage