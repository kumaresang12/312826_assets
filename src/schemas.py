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
    name: str = Field(max_length=255)


class ClientCreate(ClientBase):
    pass


class ClientResponse(ClientBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime


class ClientListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ClientResponse]


# Project schemas
class ProjectBase(BaseModel):
    name: str = Field(max_length=255)
    description: Optional[str] = Field(default=None, max_length=1000)
    client_id: str
    status: Optional[Literal["active", "completed", "archived"]] = "active"


class ProjectCreate(ProjectBase):
    pass


class ProjectUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=255)
    description: Optional[str] = Field(default=None, max_length=1000)
    status: Optional[Literal["active", "completed", "archived"]] = None


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    client_id: str
    client_name: str
    status: Optional[Literal["active", "completed", "archived"]] = "active"
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProjectResponse]


# Step schemas
class StepResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    journey_id: str
    order: Optional[int] = 0
    created_at: datetime
    updated_at: datetime


# Journey schemas
class JourneyResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    project_id: str
    steps: Optional[List[StepResponse]] = []
    created_at: datetime
    updated_at: datetime


class ProjectDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    client_id: str
    client_name: str
    status: Optional[Literal["active", "completed", "archived"]] = None
    journeys: List[JourneyResponse]
    created_at: datetime
    updated_at: datetime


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


class TaskStatusUpdateRequest(BaseModel):
    status: Literal["pending", "completed"]


# Grouped task schemas
class GroupedTaskItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    step_id: Optional[str] = None
    step_name: str
    task_type: Literal["Review", "Approval", "Input Required"]
    status: Literal["pending", "completed"]
    assigned_at: datetime


class GroupedProject(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    project_id: str
    project_name: str
    step_count: int
    task_count: int
    tasks: List[GroupedTaskItem]


class GroupedClient(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    client_id: str
    client_name: str
    project_count: int
    task_count: int
    projects: List[GroupedProject]


class GroupedTaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[GroupedClient]
    total_tasks: int
    total_clients: int
    pagination: Optional[PaginationMeta] = None


# Dashboard schemas
class ActivityItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    type: Literal["task_completed", "task_assigned", "project_created", "chat_started"]
    description: str
    entity_id: Optional[str] = None
    entity_type: Optional[Literal["task", "project", "chat"]] = None
    timestamp: datetime


class DashboardSummaryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    pending_tasks: int
    completed_tasks_today: int
    active_projects: int
    recent_activity: List[ActivityItem]


# Favorite schemas
class FavoriteBase(BaseModel):
    item_type: Literal["project", "journey", "chat"]
    item_id: str


class FavoriteCreateRequest(FavoriteBase):
    pass


class FavoriteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    item_type: Literal["project", "journey", "chat"]
    item_id: str
    item_name: str
    created_at: datetime


class FavoriteListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[FavoriteResponse]
    pagination: PaginationMeta


# Marketplace schemas
class MarketplaceItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    category: Literal["AI Starters", "Templates", "Integrations", "Tools"]
    description: str
    icon_url: Optional[str] = None
    popularity_score: Optional[int] = 0
    created_at: datetime


class MarketplaceItemListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MarketplaceItemResponse]
    pagination: PaginationMeta


class MarketplaceItemDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    category: Literal["AI Starters", "Templates", "Integrations", "Tools"]
    description: str
    details: str
    icon_url: Optional[str] = None
    documentation_url: Optional[str] = None
    popularity_score: Optional[int] = 0
    created_at: datetime
    updated_at: datetime


# Chat schemas
class ChatBase(BaseModel):
    title: str = Field(max_length=255)
    project_id: Optional[str] = None


class ChatCreateRequest(ChatBase):
    pass


class ChatUpdateRequest(BaseModel):
    title: Optional[str] = Field(default=None, max_length=255)
    archived: Optional[bool] = None


class ChatResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    archived: bool = False
    project_id: Optional[str] = None
    last_message_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class ChatListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ChatResponse]
    pagination: PaginationMeta


class ChatMessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    role: Literal["user", "assistant"]
    content: str
    timestamp: datetime


class ChatDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    archived: bool
    project_id: Optional[str] = None
    messages: List[ChatMessageResponse]
    created_at: datetime
    updated_at: datetime