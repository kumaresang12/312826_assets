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


# User schemas
class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    role: str
    avatar_url: Optional[str] = None


class UserListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    data: List[UserResponse]
    pagination: PaginationMeta


# Client schemas
class ClientCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=1000)
    industry: Optional[str] = Field(None, max_length=100)


class ClientUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=1000)
    industry: Optional[str] = Field(None, max_length=100)


class ClientResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    industry: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ClientDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    industry: Optional[str] = None
    project_count: int
    task_count: int
    created_at: datetime
    updated_at: datetime


class ClientListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    data: List[ClientResponse]
    pagination: PaginationMeta


# Task schemas
class TaskStatusUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Literal["REVIEW", "COMPLETED", "INPUT_REQUIRED", "APPROVAL"]


class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal["REVIEW", "COMPLETED", "INPUT_REQUIRED", "APPROVAL"]
    updated_at: datetime
    updated_by: Optional[str] = None


class TaskSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    status: Literal["REVIEW", "COMPLETED", "INPUT_REQUIRED", "APPROVAL"]
    assigned_to: Optional[str] = None


class TaskStepInfo(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    phase: Optional[str] = None


class TaskProjectInfo(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str


class TaskClientInfo(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str


class TaskAssignedToInfo(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str


class TaskDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    status: Literal["REVIEW", "COMPLETED", "INPUT_REQUIRED", "APPROVAL"]
    priority: int
    step: TaskStepInfo
    project: TaskProjectInfo
    client: TaskClientInfo
    assigned_to: Optional[TaskAssignedToInfo] = None
    created_at: datetime
    updated_at: datetime


# Step schemas
class StepResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    phase: Optional[str] = None
    sequence: int
    task_count: int
    tasks: List[TaskSummary]


# Project schemas
class ProjectCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=255)
    client_id: str
    description: Optional[str] = Field(None, max_length=2000)
    status: Optional[Literal["ACTIVE", "COMPLETED", "ON_HOLD", "ARCHIVED"]] = "ACTIVE"


class ProjectUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    status: Optional[Literal["ACTIVE", "COMPLETED", "ON_HOLD", "ARCHIVED"]] = None


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    client_id: str
    client_name: str
    description: Optional[str] = None
    status: Literal["ACTIVE", "COMPLETED", "ON_HOLD", "ARCHIVED"]
    step_count: int
    task_count: int
    created_at: datetime
    updated_at: datetime


class ProjectDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    client: ClientResponse
    description: Optional[str] = None
    status: Literal["ACTIVE", "COMPLETED", "ON_HOLD", "ARCHIVED"]
    steps: List[StepResponse]
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    data: List[ProjectResponse]
    pagination: PaginationMeta


# Worklist schemas
class WorklistTask(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    step_name: str
    task_name: str
    status: Literal["REVIEW", "COMPLETED", "INPUT_REQUIRED", "APPROVAL"]
    actions: List[Literal["MARK_COMPLETE"]]


class WorklistProject(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    step_count: int
    task_count: int
    tasks: List[WorklistTask]


class WorklistClient(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    project_count: int
    task_count: int
    projects: List[WorklistProject]


class WorklistFlatTask(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    client_name: str
    client_id: str
    project_name: str
    project_id: str
    step_name: str
    task_name: str
    status: Literal["REVIEW", "COMPLETED", "INPUT_REQUIRED", "APPROVAL"]
    actions: List[Literal["MARK_COMPLETE"]]


class WorklistData(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_tasks: int
    total_clients: int
    clients: Optional[List[WorklistClient]] = None
    flat_tasks: Optional[List[WorklistFlatTask]] = None


class WorklistResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    data: WorklistData
    pagination: PaginationMeta


# Chat schemas
class ChatCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(..., min_length=1, max_length=255)
    project_id: Optional[str] = None


class ChatResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    project_id: Optional[str] = None
    project_name: Optional[str] = None
    message_count: int
    is_archived: bool
    last_message_at: Optional[datetime] = None
    created_at: datetime


class ChatMessageCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    content: str = Field(..., min_length=1, max_length=10000)


class ChatMessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    content: str
    role: Literal["USER", "ASSISTANT"]
    created_at: datetime


class ChatDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    project_id: Optional[str] = None
    project_name: Optional[str] = None
    messages: List[ChatMessageResponse]
    is_archived: bool
    created_at: datetime


class ChatListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    data: List[ChatResponse]
    pagination: PaginationMeta


# Dashboard schemas
class TasksByStatus(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    REVIEW: int = 0
    COMPLETED: int = 0
    INPUT_REQUIRED: int = 0
    APPROVAL: int = 0


class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_tasks: int
    pending_tasks: int
    completed_tasks: int
    tasks_by_status: TasksByStatus
    active_projects: int
    total_clients: int


class ActivityResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    type: Literal["TASK_COMPLETED", "TASK_ASSIGNED", "PROJECT_CREATED", "CHAT_STARTED"]
    description: str
    entity_type: Literal["TASK", "PROJECT", "CHAT"]
    entity_id: str
    entity_name: str
    created_at: datetime


class ActivityListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    data: List[ActivityResponse]


# Marketplace schemas
class MarketplaceItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: str
    category: Literal["TEMPLATE", "TOOL", "ACCELERATOR", "INTEGRATION"]
    icon_url: Optional[str] = None
    popularity_score: int
    install_count: int
    created_at: datetime


class MarketplaceItemDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: str
    long_description: Optional[str] = None
    category: Literal["TEMPLATE", "TOOL", "ACCELERATOR", "INTEGRATION"]
    icon_url: Optional[str] = None
    screenshots: List[str] = []
    popularity_score: int
    install_count: int
    version: str
    author: str
    created_at: datetime
    updated_at: datetime


class MarketplaceItemListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    data: List[MarketplaceItemResponse]
    pagination: PaginationMeta


class MarketplaceInstallRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    project_id: str


class MarketplaceInstallResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    item_id: str
    project_id: str
    installed_at: datetime


# Favorite schemas
class FavoriteCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    entity_type: Literal["PROJECT", "CHAT", "MARKETPLACE_ITEM"]
    entity_id: str


class FavoriteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    entity_type: Literal["PROJECT", "CHAT", "MARKETPLACE_ITEM"]
    entity_id: str
    entity_name: str
    created_at: datetime


class FavoriteListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    data: List[FavoriteResponse]
    pagination: PaginationMeta


# Archive schemas
class ArchiveResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    type: Literal["PROJECT", "CHAT"]
    name: str
    archived_at: datetime


class ArchiveListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    data: List[ArchiveResponse]
    pagination: PaginationMeta


class ArchiveRestoreResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    type: Literal["PROJECT", "CHAT"]
    restored: bool
    restored_at: datetime