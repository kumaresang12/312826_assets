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


# Error
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# User
class UserPreferences(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    theme: Literal["light", "dark", "auto"] = "auto"
    notifications_enabled: bool = True


class UserProfileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    full_name: str
    job_title: Optional[str] = None
    avatar_url: Optional[str] = None
    preferences: Optional[UserPreferences] = None
    created_at: datetime
    updated_at: datetime


class UserProfileUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    full_name: Optional[str] = Field(default=None, max_length=255, min_length=1)
    job_title: Optional[str] = Field(default=None, max_length=255)
    avatar_url: Optional[str] = Field(default=None, max_length=500)
    preferences: Optional[UserPreferences] = None


# Client
class ClientBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=255, min_length=1)
    description: Optional[str] = Field(default=None, max_length=1000)
    industry: Optional[str] = Field(default=None, max_length=100)
    is_active: bool = True


class ClientCreateRequest(ClientBase):
    pass


class ClientUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=255, min_length=1)
    description: Optional[str] = Field(default=None, max_length=1000)
    industry: Optional[str] = Field(default=None, max_length=100)
    is_active: Optional[bool] = None


class ClientResponse(ClientBase):
    id: str
    project_count: int = 0
    created_at: datetime
    updated_at: datetime


class ClientListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ClientResponse]
    pagination: PaginationMeta


# Project
class ProjectBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=255, min_length=1)
    description: Optional[str] = Field(default=None, max_length=2000)
    status: Literal["active", "on_hold", "completed", "archived"] = "active"


class ProjectCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    client_id: str
    name: str = Field(max_length=255, min_length=1)
    description: Optional[str] = Field(default=None, max_length=2000)
    status: Literal["active", "on_hold", "completed", "archived"] = "active"


class ProjectUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=255, min_length=1)
    description: Optional[str] = Field(default=None, max_length=2000)
    status: Optional[Literal["active", "on_hold", "completed", "archived"]] = None


class ProjectResponse(ProjectBase):
    id: str
    client_id: str
    client_name: str
    step_count: int = 0
    task_count: int = 0
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProjectResponse]
    pagination: PaginationMeta


# Step
class StepBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=255, min_length=1)
    description: Optional[str] = Field(default=None, max_length=1000)
    order_index: int = Field(default=0, ge=0)


class StepCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=255, min_length=1)
    description: Optional[str] = Field(default=None, max_length=1000)
    order_index: int = Field(default=0, ge=0)


class StepUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=255, min_length=1)
    description: Optional[str] = Field(default=None, max_length=1000)
    order_index: Optional[int] = Field(default=None, ge=0)


class StepResponse(StepBase):
    id: str
    project_id: str
    task_count: int = 0
    created_at: datetime
    updated_at: datetime


class StepListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[StepResponse]


class ProjectDetailResponse(ProjectBase):
    id: str
    client_id: str
    client_name: str
    steps: List[StepResponse] = []
    created_at: datetime
    updated_at: datetime


# Task
class TaskBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    task_type: Literal["Review", "Approval", "Input Required"]
    description: Optional[str] = Field(default=None, max_length=1000)
    is_completed: bool = False


class TaskCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    step_id: str
    assignee_id: str
    task_type: Literal["Review", "Approval", "Input Required"]
    description: Optional[str] = Field(default=None, max_length=1000)


class TaskUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    assignee_id: Optional[str] = None
    task_type: Optional[Literal["Review", "Approval", "Input Required"]] = None
    description: Optional[str] = Field(default=None, max_length=1000)
    is_completed: Optional[bool] = None


class TaskResponse(TaskBase):
    id: str
    step_id: str
    step_name: str
    assignee_id: str
    assignee_name: str
    assigned_at: datetime
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class TaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskResponse]
    pagination: PaginationMeta


class TaskStatusUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    is_completed: bool


# Worklist
class WorklistTaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    client_id: str
    client_name: str
    project_id: str
    project_name: str
    step_id: str
    step_name: str
    task_type: Literal["Review", "Approval", "Input Required"]
    is_completed: bool
    assigned_at: datetime
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class WorklistTaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[WorklistTaskResponse]
    pagination: PaginationMeta


class GroupedTaskItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    step_name: str
    task_type: Literal["Review", "Approval", "Input Required"]
    is_completed: bool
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


class GroupedWorklistResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[GroupedClient]
    total_tasks: int
    total_clients: int


class FilterOption(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str


class ProjectFilterOption(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    client_id: str


class WorklistFiltersResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[FilterOption]
    projects: List[ProjectFilterOption]
    task_types: List[Literal["Review", "Approval", "Input Required"]]


# Dashboard
class TasksByType(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    review: int = 0
    approval: int = 0
    input_required: int = 0


class DashboardSummaryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_tasks: int
    pending_tasks: int
    completed_tasks: int
    tasks_by_type: TasksByType
    active_projects: int
    total_clients: int


class ActivityItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    activity_type: Literal["task_completed", "task_assigned", "project_created", "chat_message"]
    description: str
    entity_type: Literal["task", "project", "chat"]
    entity_id: str
    entity_name: str
    occurred_at: datetime


class RecentActivityResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ActivityItem]


# Marketplace
class MarketplaceItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: str
    category: Literal["ai_starter", "template", "tool", "integration"]
    icon_url: Optional[str] = None
    is_featured: bool
    popularity_score: int
    created_at: datetime


class MarketplaceItemDetailResponse(MarketplaceItemResponse):
    long_description: Optional[str] = None
    features: List[str] = []
    use_cases: List[str] = []
    updated_at: datetime


class MarketplaceItemListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MarketplaceItemResponse]
    pagination: PaginationMeta


# Favorites
class FavoriteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    entity_type: Literal["project", "marketplace_item", "chat"]
    entity_id: str
    entity_name: str
    created_at: datetime


class FavoriteListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[FavoriteResponse]
    pagination: PaginationMeta


class FavoriteCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    entity_type: Literal["project", "marketplace_item", "chat"]
    entity_id: str


# Chat
class ChatMessageItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    role: Literal["user", "assistant"]
    content: str
    created_at: datetime


class ChatResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    title: str
    is_archived: bool
    message_count: int = 0
    last_message_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class ChatDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    title: str
    is_archived: bool
    messages: List[ChatMessageItem] = []
    created_at: datetime
    updated_at: datetime


class ChatListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ChatResponse]
    pagination: PaginationMeta


class ChatCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(default="New Chat", max_length=255)
    initial_message: Optional[str] = Field(default=None, max_length=50000)


class ChatUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, max_length=255)


class ChatArchiveRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    is_archived: bool


class ChatMessageCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    content: str = Field(max_length=50000, min_length=1)


class ChatMessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    user_message: ChatMessageItem
    assistant_message: ChatMessageItem


# Notifications
class NotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    title: str
    message: str
    notification_type: Literal["task_assigned", "task_completed", "mention", "system"]
    is_read: bool
    entity_type: Optional[Literal["task", "project", "chat"]] = None
    entity_id: Optional[str] = None
    created_at: datetime


class NotificationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[NotificationResponse]
    unread_count: int
    pagination: PaginationMeta