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


# Client
class ClientBase(BaseModel):
    client_name: str = Field(max_length=255)
    industry: Optional[str] = Field(default=None, max_length=100)
    contact_email: Optional[str] = Field(default=None, max_length=255)
    contact_phone: Optional[str] = Field(default=None, max_length=50)
    status: Literal["Active", "Inactive"] = "Active"


class ClientCreate(ClientBase):
    pass


class ClientUpdate(BaseModel):
    client_name: Optional[str] = Field(default=None, max_length=255)
    industry: Optional[str] = Field(default=None, max_length=100)
    contact_email: Optional[str] = Field(default=None, max_length=255)
    contact_phone: Optional[str] = Field(default=None, max_length=50)
    status: Optional[Literal["Active", "Inactive"]] = None


class ClientResponse(ClientBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime


class ClientListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ClientResponse]
    pagination: PaginationMeta


# Project
class ProjectBase(BaseModel):
    project_name: str = Field(max_length=255)
    client_id: str
    description: Optional[str] = Field(default=None, max_length=2000)
    phase: Optional[str] = Field(default=None, max_length=100)
    status: Literal["Active", "Completed", "On Hold", "Archived"] = "Active"


class ProjectCreate(BaseModel):
    project_name: str = Field(min_length=1, max_length=255)
    client_id: str
    description: Optional[str] = Field(default=None, max_length=2000)
    phase: Optional[str] = Field(default=None, max_length=100)


class ProjectUpdate(BaseModel):
    project_name: Optional[str] = Field(default=None, min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    phase: Optional[str] = Field(default=None, max_length=100)
    status: Optional[Literal["Active", "Completed", "On Hold", "Archived"]] = None


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    project_name: str
    client_id: str
    client_name: Optional[str] = None
    description: Optional[str] = None
    phase: Optional[str] = None
    status: Literal["Active", "Completed", "On Hold", "Archived"]
    created_at: datetime
    updated_at: datetime


class StepResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    step_name: str
    project_id: str
    sequence_order: int
    phase_name: Optional[str] = None
    status: Literal["Not Started", "In Progress", "Completed"]
    created_at: datetime
    updated_at: datetime


class ProjectDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    project_name: str
    client_id: str
    client_name: Optional[str] = None
    description: Optional[str] = None
    phase: Optional[str] = None
    status: Literal["Active", "Completed", "On Hold", "Archived"]
    steps: List[StepResponse]
    task_count: Optional[int] = 0
    completed_task_count: Optional[int] = 0
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProjectResponse]
    pagination: PaginationMeta


# Step
class StepListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[StepResponse]
    pagination: PaginationMeta


# Task
class TaskBase(BaseModel):
    task_name: str = Field(max_length=255)
    status: Literal["Review", "Approval", "Completed", "Input Required"]
    assigned_user_id: str
    project_id: str
    step_id: str
    due_date: Optional[datetime] = None


class TaskCreate(TaskBase):
    pass


class TaskStatusUpdateRequest(BaseModel):
    status: Literal["Review", "Approval", "Completed", "Input Required"]


class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_name: str
    status: Literal["Review", "Approval", "Completed", "Input Required"]
    assigned_user_id: str
    project_id: str
    project_name: Optional[str] = None
    step_id: str
    step_name: Optional[str] = None
    phase_name: Optional[str] = None
    client_id: str
    client_name: Optional[str] = None
    due_date: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class TaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskResponse]
    pagination: PaginationMeta


# User
class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_name: str
    role: Literal["AI Engineer", "Data Scientist", "Solution Architect", "Project Manager", "Team Lead"]
    email: str
    profile_image_url: Optional[str] = None
    preferences: Optional[dict[str, Any]] = None
    created_at: datetime
    updated_at: datetime


class UserPreferencesUpdateRequest(BaseModel):
    preferences: Optional[dict[str, Any]] = None


# Chat
class ChatBase(BaseModel):
    title: str = Field(default="New Chat", max_length=255)
    project_id: Optional[str] = None


class ChatCreateRequest(BaseModel):
    title: Optional[str] = Field(default="New Chat", max_length=255)
    project_id: Optional[str] = None


class ChatUpdateRequest(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=255)
    is_archived: Optional[bool] = None


class ChatMessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    chat_id: str
    role: Literal["user", "assistant", "system"]
    content: str
    created_at: datetime


class ChatResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    title: str
    project_id: Optional[str] = None
    project_name: Optional[str] = None
    is_archived: bool = False
    message_count: Optional[int] = 0
    last_activity_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class ChatDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    title: str
    project_id: Optional[str] = None
    project_name: Optional[str] = None
    is_archived: bool = False
    messages: List[ChatMessageResponse]
    created_at: datetime
    updated_at: datetime


class ChatListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ChatResponse]
    pagination: PaginationMeta


class ChatMessageCreateRequest(BaseModel):
    content: str = Field(min_length=1, max_length=10000)


# Favorite
class FavoriteCreateRequest(BaseModel):
    item_type: Literal["project", "chat"]
    item_id: str


class FavoriteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    item_type: Literal["project", "chat"]
    item_id: str
    item_name: Optional[str] = None
    created_at: datetime


class FavoriteListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[FavoriteResponse]
    pagination: PaginationMeta


# Dashboard
class TasksByStatus(BaseModel):
    review: int = 0
    approval: int = 0
    completed: int = 0
    input_required: int = 0


class RecentActivity(BaseModel):
    activity_type: Optional[str] = None
    description: Optional[str] = None
    timestamp: Optional[datetime] = None


class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_tasks: int
    tasks_by_status: TasksByStatus
    active_projects: Optional[int] = 0
    total_clients: Optional[int] = 0
    recent_activity: List[RecentActivity]


# Marketplace
class MarketplaceItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    category: Literal["AI Models", "Templates", "Tools", "Accelerators"]
    icon_url: Optional[str] = None
    popularity_score: int = 0
    rating: Optional[float] = None
    created_at: datetime
    updated_at: datetime


class MarketplaceItemDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    full_description: Optional[str] = None
    category: Literal["AI Models", "Templates", "Tools", "Accelerators"]
    icon_url: Optional[str] = None
    popularity_score: int = 0
    rating: Optional[float] = None
    documentation_url: Optional[str] = None
    version: Optional[str] = None
    tags: Optional[List[str]] = None
    created_at: datetime
    updated_at: datetime


class MarketplaceItemListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MarketplaceItemResponse]
    pagination: PaginationMeta


# Archive
class ArchiveItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    item_type: Literal["chat", "project"]
    item_id: str
    item_name: str
    archived_at: datetime


class ArchiveListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ArchiveItemResponse]
    pagination: PaginationMeta


class ArchiveRestoreResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    item_type: Literal["chat", "project"]
    item_id: str
    restored: bool