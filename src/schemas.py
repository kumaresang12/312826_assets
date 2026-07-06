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


# User Schemas
class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_name: str
    role: str
    email: str
    avatar_url: Optional[str] = None
    created_at: Optional[datetime] = None


# Client Schemas
class ClientResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    client_name: str
    project_count: int
    total_task_count: int


# Project Schemas
class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    project_name: str
    client_id: str
    client_name: Optional[str] = None
    step_count: int
    task_count: int
    created_at: Optional[datetime] = None


class StepResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    step_name: str
    phase_name: Optional[str] = None
    project_id: str
    task_count: Optional[int] = None


class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_name: str
    step_id: str
    status: Literal["review", "completed", "input_required", "approval"]
    assigned_user_id: Optional[str] = None


class StepWithTasksResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    step_name: str
    phase_name: Optional[str] = None
    project_id: str
    tasks: List[TaskResponse]


class ProjectDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    project_name: str
    client_id: str
    client_name: str
    description: Optional[str] = None
    step_count: Optional[int] = None
    task_count: Optional[int] = None
    steps: List[StepWithTasksResponse]
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


# Task Schemas
class TaskDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_name: str
    description: Optional[str] = None
    step_id: str
    step_name: str
    project_id: str
    project_name: str
    client_id: str
    client_name: str
    status: Literal["review", "completed", "input_required", "approval"]
    assigned_user_id: Optional[str] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


class TaskSummaryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_name: str
    status: Literal["review", "completed", "input_required", "approval"]
    client_name: str
    project_name: str
    updated_at: Optional[datetime] = None


class TaskStatusUpdateRequest(BaseModel):
    status: Literal["review", "completed", "input_required", "approval"]


class TaskStatusCountResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Literal["review", "completed", "input_required", "approval"]
    count: int


# Worklist Schemas
class WorklistTaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_name: str
    status: Literal["review", "completed", "input_required", "approval"]


class WorklistStepResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    step_name: str
    phase_name: Optional[str] = None
    tasks: List[WorklistTaskResponse]


class WorklistProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    project_name: str
    step_count: int
    task_count: int
    steps: List[WorklistStepResponse]


class WorklistClientResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    client_name: str
    project_count: int
    total_task_count: int
    projects: List[WorklistProjectResponse]


class PaginationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    page: int
    page_size: int
    total_items: int
    total_pages: int


class WorklistResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[WorklistClientResponse]
    pagination: PaginationResponse
    total_tasks: int
    total_clients: int


class WorklistFlatItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    task_id: str
    task_name: str
    status: Literal["review", "completed", "input_required", "approval"]
    step_id: str
    step_name: str
    project_id: str
    project_name: str
    client_id: str
    client_name: str


class WorklistFlatResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[WorklistFlatItemResponse]
    pagination: PaginationResponse


class FilterOptionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str


class WorklistFilterOptionsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[FilterOptionResponse]
    projects: List[FilterOptionResponse]
    steps: List[FilterOptionResponse]
    statuses: List[Literal["review", "completed", "input_required", "approval"]]


# Dashboard Schemas
class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_tasks: int
    tasks_review: int
    tasks_input_required: int
    tasks_approval: int
    tasks_completed: int
    total_clients: int
    total_projects: int


# Marketplace Schemas
class MarketplaceItemSummaryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    category: Literal["template", "accelerator", "tool", "integration"]
    description_short: str
    icon_url: Optional[str] = None
    is_favorited: Optional[bool] = None


class MarketplaceItemListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MarketplaceItemSummaryResponse]
    pagination: PaginationResponse


class MarketplaceItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    category: Literal["template", "accelerator", "tool", "integration"]
    description: str
    description_short: Optional[str] = None
    version: str
    icon_url: Optional[str] = None
    documentation_url: Optional[str] = None
    is_favorited: Optional[bool] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


# Favorite Schemas
class FavoriteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    entity_type: Literal["project", "client", "marketplace_item"]
    entity_id: str
    entity_name: str
    created_at: Optional[datetime] = None


class FavoriteCreateRequest(BaseModel):
    entity_type: Literal["project", "client", "marketplace_item"]
    entity_id: str


# Chat Schemas
class ChatResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    is_archived: bool
    project_id: Optional[str] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


class ChatMessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    role: Literal["user", "assistant"]
    content: str
    created_at: Optional[datetime] = None


class ChatDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    is_archived: bool
    project_id: Optional[str] = None
    messages: List[ChatMessageResponse]
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


class ChatCreateRequest(BaseModel):
    title: str
    project_id: Optional[str] = None


class ChatUpdateRequest(BaseModel):
    title: Optional[str] = None
    is_archived: Optional[bool] = None