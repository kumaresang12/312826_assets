from datetime import datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, ConfigDict, Field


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


# Client Schemas
class ClientCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)


class ClientUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)


class ClientResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    project_count: Optional[int] = 0
    created_at: datetime
    updated_at: datetime


class ClientListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ClientResponse]
    pagination: PaginationMeta


# Project Schemas
class ProjectCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=200)
    client_id: str
    description: Optional[str] = Field(default=None, max_length=1000)
    status: Optional[Literal["active", "on_hold", "completed", "archived"]] = "active"


class ProjectUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, min_length=1, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    status: Optional[Literal["active", "on_hold", "completed", "archived"]] = None


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    client_id: str
    client_name: str
    status: Literal["active", "on_hold", "completed", "archived"]
    is_favorite: bool = False
    task_count: Optional[int] = 0
    completed_task_count: Optional[int] = 0
    created_at: datetime
    updated_at: datetime


class ProjectSummaryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    client_name: str
    is_favorite: Optional[bool] = False
    last_accessed_at: Optional[datetime] = None


class StepSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    order: int
    task_count: Optional[int] = 0
    completed_task_count: Optional[int] = 0


class ClientSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str


class ProjectDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    client: ClientSummary
    status: Literal["active", "on_hold", "completed", "archived"]
    is_favorite: bool = False
    steps: List[StepSummary] = []
    task_count: Optional[int] = 0
    completed_task_count: Optional[int] = 0
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProjectResponse]
    pagination: PaginationMeta


# Worklist Schemas
class WorklistItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_name: str
    task_status: Literal["pending", "input_required", "in_review", "approval", "completed"]
    step_name: str
    step_id: Optional[str] = None
    project_id: str
    project_name: str
    client_id: str
    client_name: str
    can_complete: Optional[bool] = True
    created_at: datetime
    completed_at: Optional[datetime] = None


class WorklistResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[WorklistItemResponse]
    pagination: PaginationMeta


# Task Schemas
class StepInfo(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    order: int


class ProjectInfo(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str


class ClientInfo(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str


class AssigneeInfo(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    role: str


class TaskDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    status: Literal["pending", "input_required", "in_review", "approval", "completed"]
    description: Optional[str] = None
    step: StepInfo
    project: ProjectInfo
    client: ClientInfo
    assigned_to: AssigneeInfo
    can_complete: Optional[bool] = True
    created_at: datetime
    updated_at: datetime
    completed_at: Optional[datetime] = None


# Chat Schemas
class ChatCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, max_length=200)
    initial_message: Optional[str] = Field(default=None, max_length=4000)


class ChatUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, max_length=200)
    is_archived: Optional[bool] = None


class ChatResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: Optional[str] = None
    is_archived: bool = False
    message_count: Optional[int] = 0
    created_at: datetime
    updated_at: datetime


class ChatSummaryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: Optional[str] = None
    is_archived: bool = False
    last_message_preview: Optional[str] = None
    updated_at: datetime


class MessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    role: Literal["user", "assistant"]
    content: str
    created_at: datetime


class ChatDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: Optional[str] = None
    is_archived: bool = False
    messages: List[MessageResponse] = []
    created_at: datetime
    updated_at: datetime


class ChatListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ChatResponse]
    pagination: PaginationMeta


class MessageCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    content: str = Field(..., min_length=1, max_length=4000)


class MessagePairResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    user_message: MessageResponse
    assistant_message: MessageResponse


# User Profile Schemas
class UserProfileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    role: str
    avatar_url: Optional[str] = None
    created_at: datetime
    last_login: Optional[datetime] = None


class UserProfileUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    avatar_url: Optional[str] = Field(default=None, max_length=500)


# Dashboard Schemas
class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_tasks: int = 0
    pending_tasks: int = 0
    completed_tasks: int = 0
    input_required_tasks: Optional[int] = 0
    active_projects: int = 0
    tasks_by_status: dict[str, int] = {}
    tasks_completed_this_week: Optional[int] = 0
    tasks_due_today: Optional[int] = 0


class ActivityItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    type: Literal["task_completed", "task_assigned", "project_created", "chat_started", "comment_added"]
    description: str
    entity_type: Optional[Literal["task", "project", "chat"]] = None
    entity_id: Optional[str] = None
    entity_name: Optional[str] = None
    created_at: datetime


# Marketplace Schemas
class MarketplaceItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    category: Literal["analytics", "automation", "integration", "reporting", "ai_assistant", "workflow"]
    description_short: str
    icon_url: Optional[str] = None
    install_count: int = 0
    rating: float = 0.0
    is_installed: Optional[bool] = False


class MarketplaceItemDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    category: Literal["analytics", "automation", "integration", "reporting", "ai_assistant", "workflow"]
    description: str
    description_short: str
    icon_url: Optional[str] = None
    screenshots: Optional[List[str]] = []
    install_count: int = 0
    rating: float = 0.0
    review_count: Optional[int] = 0
    features: Optional[List[str]] = []
    requirements: Optional[List[str]] = []
    version: Optional[str] = None
    author: Optional[str] = None
    is_installed: Optional[bool] = False
    created_at: datetime
    updated_at: datetime


class MarketplaceListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MarketplaceItemResponse]
    pagination: PaginationMeta


class MarketplaceInstallRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    project_id: str


class MarketplaceInstallResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    item_id: str
    item_name: Optional[str] = None
    project_id: str
    project_name: Optional[str] = None
    installed_at: datetime