from datetime import datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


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


# Client Schemas
class ClientBase(BaseModel):
    name: str = Field(max_length=255)


class ClientResponse(ClientBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime


class ClientListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ClientResponse]


# Project Schemas
class ProjectBase(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)


class ProjectCreate(ProjectBase):
    client_id: str


class ProjectResponse(ProjectBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    client_id: str
    client_name: str
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProjectResponse]


# WorklistTask Schemas
class WorklistTaskBase(BaseModel):
    client_id: str
    client_name: str = Field(max_length=255)
    project_id: str
    project_name: str = Field(max_length=255)
    step_id: str
    step_name: str = Field(max_length=255)
    task_type: Literal["Review", "Approval", "Input Required"]
    status: Literal["pending", "completed"]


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


class WorklistTaskStatusUpdate(BaseModel):
    status: Literal["pending", "completed"]


class ProjectGroupTasks(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    project_id: str
    project_name: str = Field(max_length=255)
    step_count: int = Field(ge=0)
    task_count: int = Field(ge=0)
    tasks: List[WorklistTaskResponse]


class ClientGroupTasks(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    client_id: str
    client_name: str = Field(max_length=255)
    project_count: int = Field(ge=0)
    task_count: int = Field(ge=0)
    projects: List[ProjectGroupTasks]


class WorklistGroupedResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[ClientGroupTasks]
    total_tasks: int = Field(ge=0)
    total_clients: int = Field(ge=0)


# Dashboard Schemas
class TasksByType(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    review: int = Field(ge=0)
    approval: int = Field(ge=0)
    input_required: int = Field(ge=0)


class DashboardSummaryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_pending_tasks: int = Field(ge=0)
    total_completed_tasks: int = Field(ge=0)
    tasks_by_type: TasksByType
    recent_projects: List[ProjectResponse]
    recent_tasks: List[WorklistTaskResponse]


# Marketplace Schemas
class MarketplaceItemBase(BaseModel):
    name: str = Field(max_length=255)
    description: str = Field(max_length=2000)
    category: Literal["ai_starter", "template", "accelerator", "tool"]
    icon_url: Optional[str] = Field(default=None, max_length=500)
    is_featured: bool = False


class MarketplaceItemResponse(MarketplaceItemBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime


class MarketplaceItemListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MarketplaceItemResponse]
    pagination: PaginationMeta


# Favorite Schemas
class FavoriteCreate(BaseModel):
    item_type: Literal["project", "marketplace_item", "chat"]
    item_id: str


class FavoriteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    item_type: Literal["project", "marketplace_item", "chat"]
    item_id: str
    item_name: str = Field(max_length=255)
    created_at: datetime


class FavoriteListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[FavoriteResponse]


# Chat Schemas
class ChatCreate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=255)
    project_id: Optional[str] = None


class ChatUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=255)
    archived: Optional[bool] = None


class ChatResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str = Field(max_length=255)
    project_id: Optional[str] = None
    project_name: Optional[str] = Field(default=None, max_length=255)
    archived: bool = False
    message_count: int = Field(ge=0)
    created_at: datetime
    updated_at: datetime


class ChatListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ChatResponse]
    pagination: PaginationMeta


class ChatMessageCreate(BaseModel):
    content: str = Field(min_length=1, max_length=10000)


class ChatMessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    chat_id: str
    role: Literal["user", "assistant"]
    content: str
    created_at: datetime


class ChatDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str = Field(max_length=255)
    project_id: Optional[str] = None
    project_name: Optional[str] = Field(default=None, max_length=255)
    archived: bool = False
    messages: List[ChatMessageResponse]
    created_at: datetime
    updated_at: datetime


# User Schemas
class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str = Field(max_length=255)
    email: str = Field(max_length=255)
    role: str = Field(max_length=100)
    avatar_url: Optional[str] = Field(default=None, max_length=500)
    created_at: datetime