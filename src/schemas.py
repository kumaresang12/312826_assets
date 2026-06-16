from datetime import datetime
from typing import Optional, List, Any
from pydantic import BaseModel, Field, ConfigDict
from typing import Literal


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


# User Schemas
class UserBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: str
    full_name: str
    job_title: Optional[str] = None
    avatar_url: Optional[str] = None


class UserUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    full_name: Optional[str] = Field(default=None, max_length=255, min_length=1)
    job_title: Optional[str] = Field(default=None, max_length=100)
    avatar_url: Optional[str] = None


class UserResponse(UserBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime


# Client Schemas
class ClientBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=255)
    description: Optional[str] = Field(default=None, max_length=1000)
    industry: Optional[str] = Field(default=None, max_length=100)
    logo_url: Optional[str] = None
    is_active: bool = True


class ClientCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=255, min_length=1)
    description: Optional[str] = Field(default=None, max_length=1000)
    industry: Optional[str] = Field(default=None, max_length=100)
    logo_url: Optional[str] = None


class ClientUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=255, min_length=1)
    description: Optional[str] = Field(default=None, max_length=1000)
    industry: Optional[str] = Field(default=None, max_length=100)
    logo_url: Optional[str] = None
    is_active: Optional[bool] = None


class ClientResponse(ClientBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime


class ClientListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ClientResponse]
    pagination: PaginationMeta


# Step Schemas
class StepBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    journey_id: str
    name: str = Field(max_length=255)
    description: Optional[str] = None
    order_index: int = Field(default=0, ge=0)
    status: Literal["not_started", "in_progress", "completed"] = "not_started"


class StepResponse(StepBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime


# Journey Schemas
class JourneyBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    project_id: str
    name: str = Field(max_length=255)
    description: Optional[str] = None
    order_index: int = Field(default=0, ge=0)


class JourneyResponse(JourneyBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    steps: List[StepResponse] = []
    created_at: datetime
    updated_at: datetime


# Project Schemas
class ProjectBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    client_id: str
    name: str = Field(max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    status: Literal["active", "completed", "on_hold", "archived"] = "active"
    is_favorite: bool = False


class ProjectCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    client_id: str
    name: str = Field(max_length=255, min_length=1)
    description: Optional[str] = Field(default=None, max_length=2000)


class ProjectUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=255, min_length=1)
    description: Optional[str] = Field(default=None, max_length=2000)
    status: Optional[Literal["active", "completed", "on_hold", "archived"]] = None


class ProjectResponse(ProjectBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    client_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ProjectDetailResponse(ProjectResponse):
    model_config = ConfigDict(from_attributes=True)
    journeys: List[JourneyResponse] = []


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProjectResponse]
    pagination: PaginationMeta


class FavoriteRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    is_favorite: bool


class ArchiveRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    archived: bool


# Worklist Task Schemas
class WorklistTaskBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    client_id: str
    client_name: str
    project_id: str
    project_name: str
    step_id: str
    step_name: str
    task_type: Literal["review", "approval", "input_required"]
    status: Literal["pending", "completed"] = "pending"
    assigned_to_user_id: str


class WorklistTaskResponse(WorklistTaskBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    assigned_at: datetime
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class WorklistTaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[WorklistTaskResponse]
    pagination: PaginationMeta


class TaskStatusUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Literal["pending", "completed"]


class ProjectTaskGroup(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    project_id: str
    project_name: str
    step_count: int
    task_count: int
    tasks: List[WorklistTaskResponse]


class ClientTaskGroup(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    client_id: str
    client_name: str
    project_count: int
    task_count: int
    projects: List[ProjectTaskGroup]


class GroupedWorklistResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[ClientTaskGroup]
    total_tasks: int
    total_clients: int


class FilterOptionItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str


class FilterOptionProject(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    client_id: str


class FilterOptionsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[FilterOptionItem]
    projects: List[FilterOptionProject]
    task_types: List[Literal["review", "approval", "input_required"]]


# Dashboard Schemas
class TasksByType(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    review: int = 0
    approval: int = 0
    input_required: int = 0


class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_tasks: int
    pending_tasks: int
    completed_tasks: int
    active_projects: int
    total_clients: int
    tasks_by_type: TasksByType
    completion_rate: float


class ActivityBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    activity_type: Literal["task_completed", "task_assigned", "project_created", "chat_message"]
    description: str
    project_id: Optional[str] = None
    project_name: Optional[str] = None
    user_id: str
    user_name: str


class ActivityResponse(ActivityBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime


class ActivityListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ActivityResponse]


# Marketplace Schemas
class MarketplaceItemBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=255)
    description: str = Field(max_length=2000)
    category: Literal["ai_starter", "template", "tool", "integration"]
    icon_url: Optional[str] = None
    popularity_score: int = Field(default=0, ge=0)
    is_featured: bool = False


class MarketplaceItemResponse(MarketplaceItemBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime


class MarketplaceItemDetailResponse(MarketplaceItemResponse):
    model_config = ConfigDict(from_attributes=True)
    full_description: Optional[str] = None
    features: List[str] = []
    requirements: List[str] = []


class MarketplaceItemListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MarketplaceItemResponse]
    pagination: PaginationMeta


# Chat Schemas
class ChatBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(max_length=255)
    project_id: Optional[str] = None
    user_id: str
    is_archived: bool = False
    last_message_at: Optional[datetime] = None


class ChatCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(max_length=255, min_length=1)
    project_id: Optional[str] = None


class ChatResponse(ChatBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    project_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ChatMessageBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    chat_id: str
    role: Literal["user", "assistant"]
    content: str


class ChatMessageResponse(ChatMessageBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime


class ChatDetailResponse(ChatResponse):
    model_config = ConfigDict(from_attributes=True)
    messages: List[ChatMessageResponse] = []


class ChatListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ChatResponse]


class ChatMessageRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    content: str = Field(min_length=1, max_length=10000)
    agent: Optional[str] = Field(default=None, max_length=50)
    mode: Literal["auto", "manual"] = "auto"


class ChatMessagePairResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    user_message: ChatMessageResponse
    assistant_message: ChatMessageResponse


class ChatArchiveRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    archived: bool


# Notification Schemas
class NotificationBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    user_id: str
    type: Literal["task_assigned", "task_completed", "mention", "system"]
    title: str = Field(max_length=255)
    message: str = Field(max_length=1000)
    is_read: bool = False
    link_url: Optional[str] = None


class NotificationResponse(NotificationBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime


class NotificationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[NotificationResponse]
    unread_count: int


class MarkAllReadResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    marked_count: int