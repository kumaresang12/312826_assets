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
class PaginationInfo(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    page: int
    page_size: int
    total_items: int
    total_pages: int


# User Schemas
class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    role: str
    email: str
    avatar_url: Optional[str] = None
    created_at: Optional[datetime] = None


# Client Schemas
class ClientSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str


class ClientResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    project_count: int
    task_count: int
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


# Project Schemas
class ProjectSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    client_id: str
    step_count: int
    task_count: int
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


class ProjectListItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    client_id: Optional[str] = None
    client_name: str
    status: Literal["Active", "On Hold", "Completed", "Archived"]
    task_count: int
    completed_task_count: int
    created_at: Optional[datetime] = None


class ProjectsListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    projects: List[ProjectListItem]
    pagination: PaginationInfo


# Step Schemas
class StepSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str


# Task Schemas
class TaskWorklistItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    step_name: str
    status: Literal["Review", "Completed", "Input Required", "Approval"]
    can_complete: bool


class TaskFlatItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_name: str
    step_name: str
    project_name: str
    client_name: str
    client_id: Optional[str] = None
    project_id: Optional[str] = None
    step_id: Optional[str] = None
    status: Literal["Review", "Completed", "Input Required", "Approval"]
    can_complete: bool


class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    step_id: str
    status: Literal["Review", "Completed", "Input Required", "Approval"]
    assigned_user_id: str
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


class TaskDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    step: StepSummary
    project: ProjectSummary
    client: ClientSummary
    status: Literal["Review", "Completed", "Input Required", "Approval"]
    assigned_user_id: str
    can_complete: bool
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


class StepWithTasks(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    tasks: List[TaskWorklistItem]


class ProjectDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    client: ClientSummary
    status: Literal["Active", "On Hold", "Completed", "Archived"]
    description: Optional[str] = None
    steps: List[StepWithTasks]
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


# Worklist Schemas
class ProjectWorklistItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    step_count: int
    task_count: int
    tasks: List[TaskWorklistItem]


class ClientWorklistItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    project_count: int
    task_count: int
    projects: List[ProjectWorklistItem]


class WorklistResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[ClientWorklistItem]
    total_tasks: int
    total_clients: int
    pagination: PaginationInfo


class WorklistFlatResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    tasks: List[TaskFlatItem]
    total_tasks: int
    total_clients: int
    pagination: PaginationInfo


# Dashboard Schemas
class StatusCount(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Literal["Review", "Completed", "Input Required", "Approval"]
    count: int


class ClientCount(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    client_id: Optional[str] = None
    client_name: str
    count: int


class ActivityItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    type: Literal["task_completed", "task_assigned", "project_updated"]
    description: str
    timestamp: datetime


class DashboardResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_tasks: int
    tasks_by_status: List[StatusCount]
    tasks_by_client: List[ClientCount]
    recent_activity: List[ActivityItem]


# Marketplace Schemas
class MarketplaceItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: str
    category: Literal["Template", "Accelerator", "Tool", "Integration"]
    icon_url: Optional[str] = None
    is_favorite: bool
    created_at: Optional[datetime] = None


class MarketplaceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MarketplaceItem]
    pagination: PaginationInfo


# Favorites Schemas
class FavoriteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    item_id: str
    item_type: Literal["project", "marketplace_item", "chat"]
    item_name: str
    created_at: Optional[datetime] = None


class FavoritesResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    favorites: List[FavoriteResponse]
    pagination: PaginationInfo


class AddFavoriteRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    item_type: Literal["project", "marketplace_item", "chat"]


# Chat Schemas
class ChatResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    project_id: Optional[str] = None
    last_message_at: Optional[datetime] = None
    created_at: Optional[datetime] = None


class ChatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    chats: List[ChatResponse]
    pagination: PaginationInfo


class CreateChatRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(max_length=255)
    project_id: Optional[str] = None


# Archive Schemas
class ArchiveItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    type: Literal["project", "chat"]
    name: str
    archived_at: datetime


class ArchivesResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    archives: List[ArchiveItem]
    pagination: PaginationInfo