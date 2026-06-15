from datetime import datetime, date
from typing import Optional, List, Any
from pydantic import BaseModel, ConfigDict, Field
from typing import Literal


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


# User schemas
class UserSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    avatar_url: Optional[str] = None


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    role: Literal["ADMIN", "MANAGER", "ASSIGNEE", "VIEWER"]
    title: Optional[str] = None
    avatar_url: Optional[str] = None
    created_at: datetime


class UserListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[UserResponse]
    pagination: PaginationMeta


# Client schemas
class ClientSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str


class ClientCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=255)
    description: Optional[str] = Field(default=None, max_length=1000)
    industry: Optional[str] = Field(default=None, max_length=100)
    website: Optional[str] = None


class ClientUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=255)
    description: Optional[str] = Field(default=None, max_length=1000)
    industry: Optional[str] = Field(default=None, max_length=100)
    website: Optional[str] = None


class ClientResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    industry: Optional[str] = None
    website: Optional[str] = None
    project_count: Optional[int] = 0
    created_at: datetime
    updated_at: datetime


class ProjectSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    status: Optional[Literal["ACTIVE", "ON_HOLD", "COMPLETED", "ARCHIVED"]] = None


class ClientDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    industry: Optional[str] = None
    website: Optional[str] = None
    projects: List[ProjectSummary]
    created_at: datetime
    updated_at: datetime


class ClientListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ClientResponse]
    pagination: PaginationMeta


# Project schemas
class ProjectCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    client_id: str
    status: Optional[Literal["ACTIVE", "ON_HOLD", "COMPLETED", "ARCHIVED"]] = "ACTIVE"
    start_date: Optional[date] = None
    end_date: Optional[date] = None


class ProjectUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    status: Optional[Literal["ACTIVE", "ON_HOLD", "COMPLETED", "ARCHIVED"]] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    client_id: str
    client_name: str
    status: Literal["ACTIVE", "ON_HOLD", "COMPLETED", "ARCHIVED"]
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    step_count: Optional[int] = 0
    task_count: Optional[int] = 0
    created_at: datetime
    updated_at: datetime


class StepSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str


class StepResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    project_id: str
    order_index: int
    task_count: Optional[int] = 0
    created_at: datetime
    updated_at: datetime


class ProjectDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    client: ClientSummary
    status: Literal["ACTIVE", "ON_HOLD", "COMPLETED", "ARCHIVED"]
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    steps: List[StepResponse]
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProjectResponse]
    pagination: PaginationMeta


# Step schemas
class StepCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=255)
    description: Optional[str] = Field(default=None, max_length=1000)
    order_index: Optional[int] = Field(default=0, ge=0)


class StepUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=255)
    description: Optional[str] = Field(default=None, max_length=1000)
    order_index: Optional[int] = Field(default=None, ge=0)


class StepListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[StepResponse]


class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    task_type: Literal["REVIEW", "APPROVAL", "INPUT_REQUIRED"]
    status: Literal["REVIEW", "APPROVAL", "INPUT_REQUIRED", "COMPLETED"]
    step_id: str
    step_name: Optional[str] = None
    project_id: str
    project_name: Optional[str] = None
    client_id: str
    client_name: Optional[str] = None
    assignee_id: Optional[str] = None
    assignee_name: Optional[str] = None
    priority: Literal["LOW", "MEDIUM", "HIGH", "URGENT"]
    due_date: Optional[date] = None
    marketplace_item_id: Optional[str] = None
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class StepDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    project: ProjectSummary
    order_index: int
    tasks: List[TaskResponse]
    created_at: datetime
    updated_at: datetime


# Task schemas
class TaskCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    task_type: Literal["REVIEW", "APPROVAL", "INPUT_REQUIRED"]
    step_id: str
    assignee_id: Optional[str] = None
    priority: Optional[Literal["LOW", "MEDIUM", "HIGH", "URGENT"]] = "MEDIUM"
    due_date: Optional[date] = None
    marketplace_item_id: Optional[str] = None


class TaskUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    task_type: Optional[Literal["REVIEW", "APPROVAL", "INPUT_REQUIRED"]] = None
    assignee_id: Optional[str] = None
    priority: Optional[Literal["LOW", "MEDIUM", "HIGH", "URGENT"]] = None
    due_date: Optional[date] = None
    marketplace_item_id: Optional[str] = None


class TaskCompleteRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    completion_notes: Optional[str] = Field(default=None, max_length=1000)


class MarketplaceItemSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    category: Literal["AI_STARTER", "TEMPLATE", "ACCELERATOR", "TOOL"]


class AssignmentHistoryEntry(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    action: Literal["ASSIGNED", "UNASSIGNED", "REASSIGNED"]
    from_user: Optional[UserSummary] = None
    to_user: Optional[UserSummary] = None
    performed_by: Optional[UserSummary] = None
    timestamp: datetime


class TaskDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    task_type: Literal["REVIEW", "APPROVAL", "INPUT_REQUIRED"]
    status: Literal["REVIEW", "APPROVAL", "INPUT_REQUIRED", "COMPLETED"]
    step: StepSummary
    project: ProjectSummary
    client: ClientSummary
    assignee: Optional[UserSummary] = None
    priority: Literal["LOW", "MEDIUM", "HIGH", "URGENT"]
    due_date: Optional[date] = None
    marketplace_item: Optional[MarketplaceItemSummary] = None
    completion_notes: Optional[str] = None
    completed_at: Optional[datetime] = None
    assignment_history: List[AssignmentHistoryEntry]
    created_at: datetime
    updated_at: datetime


class TaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskResponse]
    pagination: PaginationMeta


class TaskInGroup(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    step_name: str
    task_type: Literal["REVIEW", "APPROVAL", "INPUT_REQUIRED"]
    status: Literal["REVIEW", "APPROVAL", "INPUT_REQUIRED", "COMPLETED"]


class ProjectTaskGroup(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    step_count: int
    task_count: int
    tasks: List[TaskInGroup]


class ClientTaskGroup(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    project_count: int
    task_count: int
    projects: List[ProjectTaskGroup]


class TaskGroupedResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[ClientTaskGroup]
    total_tasks: int
    pagination: PaginationMeta


class TaskHistoryEntry(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    action: Literal["CREATED", "UPDATED", "DELETED", "STATUS_CHANGED", "ASSIGNED", "COMPLETED", "REOPENED"]
    field: Optional[str] = None
    old_value: Optional[str] = None
    new_value: Optional[str] = None
    performed_by: UserSummary
    timestamp: datetime


class TaskHistoryListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskHistoryEntry]


# Marketplace schemas
class MarketplaceItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    category: Literal["AI_STARTER", "TEMPLATE", "ACCELERATOR", "TOOL"]
    icon_url: Optional[str] = None
    tags: List[str] = []
    created_at: datetime


class MarketplaceListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MarketplaceItemResponse]
    pagination: PaginationMeta


# Favorite schemas
class FavoriteCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    entity_type: Literal["PROJECT", "MARKETPLACE_ITEM", "CHAT"]
    entity_id: str


class FavoriteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    entity_type: Literal["PROJECT", "MARKETPLACE_ITEM", "CHAT"]
    entity_id: str
    entity_name: Optional[str] = None
    created_at: datetime


class FavoriteListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[FavoriteResponse]
    pagination: PaginationMeta


# Chat schemas
class ChatCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, max_length=255)
    project_id: Optional[str] = None
    initial_message: Optional[str] = Field(default=None, max_length=5000)


class ChatUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, max_length=255)
    is_archived: Optional[bool] = None


class ChatResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    project_id: Optional[str] = None
    project_name: Optional[str] = None
    is_archived: bool
    message_count: Optional[int] = 0
    last_message_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class MessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    role: Literal["USER", "ASSISTANT"]
    content: str
    agent: Optional[str] = None
    created_at: datetime


class ChatDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    project: Optional[ProjectSummary] = None
    messages: List[MessageResponse]
    is_archived: bool
    created_at: datetime
    updated_at: datetime


class ChatListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ChatResponse]
    pagination: PaginationMeta


class MessageCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    content: str = Field(max_length=5000)
    agent: Optional[str] = Field(default="Auto", max_length=100)


# Dashboard schemas
class TasksByStatus(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    review: int = 0
    approval: int = 0
    input_required: int = 0
    completed: int = 0


class TasksByPriority(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    low: int = 0
    medium: int = 0
    high: int = 0
    urgent: int = 0


class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_tasks: int
    tasks_by_status: TasksByStatus
    tasks_by_priority: TasksByPriority
    overdue_tasks: int
    recent_completions: int
    active_projects: Optional[int] = 0
    total_clients: Optional[int] = 0


class ActivityEntry(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    type: Literal["TASK_CREATED", "TASK_COMPLETED", "TASK_ASSIGNED", "PROJECT_CREATED", "CHAT_STARTED"]
    description: str
    entity_id: str
    entity_type: str
    performed_by: Optional[UserSummary] = None
    timestamp: datetime


class ActivityListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ActivityEntry]