from datetime import datetime
from typing import Optional, List, Literal, Any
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


# User Schemas
class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    full_name: str
    email: str
    role: str
    avatar_url: Optional[str] = None
    created_at: datetime
    updated_at: datetime


# Client Schemas
class ClientCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=1000)


class ClientUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=1000)


class ClientResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    project_count: int = 0
    task_count: int = 0
    created_at: datetime
    updated_at: datetime


class ClientListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ClientResponse]
    pagination: PaginationMeta


# Project Types
ProjectTypeEnum = Literal[
    "SAP S/4HANA Enhancement",
    "SAP S/4HANA Optimization",
    "SAP S/4HANA Maintenance",
    "SAP S/4HANA Security",
    "SAP S/4HANA Improvement",
    "SAP S/4HANA Future",
    "SAP S/4HANA Documentation",
    "Technology Reinvention"
]


# Project Schemas
class ProjectCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    client_id: str
    project_type: ProjectTypeEnum


class ProjectUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    project_type: Optional[ProjectTypeEnum] = None


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    project_type: ProjectTypeEnum
    client_id: str
    client_name: str = ""
    step_count: int = 0
    task_count: int = 0
    is_favorite: bool = False
    created_at: datetime
    updated_at: datetime


class StepResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    phase_name: Optional[str] = None
    display_name: str = ""
    project_id: str
    project_name: str = ""
    order_index: int = 0
    task_count: int = 0
    created_at: datetime
    updated_at: datetime


class ProjectDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    project_type: ProjectTypeEnum
    client_id: str
    client_name: str = ""
    step_count: int = 0
    task_count: int = 0
    is_favorite: bool = False
    steps: List[StepResponse] = []
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProjectResponse]
    pagination: PaginationMeta


class ProjectFavoriteRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    is_favorite: bool


class RecentProjectsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProjectResponse]


# Step Schemas
class StepCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=255)
    phase_name: Optional[str] = Field(None, max_length=255)
    project_id: str
    order_index: int = 0


class StepUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    phase_name: Optional[str] = Field(None, max_length=255)
    order_index: Optional[int] = None


class StepListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[StepResponse]
    pagination: PaginationMeta


# Task Status
TaskStatusEnum = Literal["Review", "Completed", "Input Required", "Approval"]


# Task Schemas
class TaskCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    step_id: str
    assigned_user_id: Optional[str] = None
    status: TaskStatusEnum = "Input Required"


class TaskUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    assigned_user_id: Optional[str] = None
    status: Optional[TaskStatusEnum] = None


class TaskStatusUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: TaskStatusEnum


class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    status: TaskStatusEnum
    step_id: str
    step_name: str = ""
    step_display_name: str = ""
    project_id: str
    project_name: str = ""
    client_id: str
    client_name: str = ""
    assigned_user_id: Optional[str] = None
    assigned_user_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class TaskDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    status: TaskStatusEnum
    step: Optional[StepResponse] = None
    project: Optional[ProjectResponse] = None
    client: Optional[ClientResponse] = None
    assigned_user: Optional[UserResponse] = None
    created_at: datetime
    updated_at: datetime


class TaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskResponse]
    pagination: PaginationMeta


# Worklist Schemas
class WorklistProjectGroup(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    project: ProjectResponse
    tasks: List[TaskResponse]


class WorklistClientGroup(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    client: ClientResponse
    projects: List[WorklistProjectGroup]


class WorklistSummaryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_tasks: int = 0
    total_clients: int = 0
    tasks_by_status: dict[str, int] = {}


class WorklistResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[WorklistClientGroup]
    summary: WorklistSummaryResponse
    pagination: PaginationMeta


# Dashboard Schemas
class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_tasks: int = 0
    total_clients: int = 0
    total_projects: int = 0
    tasks_completed: int = 0
    tasks_pending: int = 0
    tasks_in_review: int = 0
    tasks_requiring_input: int = 0


class TaskStatusCount(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: TaskStatusEnum
    count: int


class TasksByStatusResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskStatusCount]


class TaskClientCount(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    client_id: str
    client_name: str
    count: int


class TasksByClientResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskClientCount]


# Marketplace Schemas
MarketplaceCategoryEnum = Literal["Template", "Accelerator", "Tool", "Integration"]


class MarketplaceItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: str
    category: MarketplaceCategoryEnum
    icon_url: Optional[str] = None
    popularity_score: int = 0
    created_at: datetime
    updated_at: datetime


class MarketplaceItemListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MarketplaceItemResponse]
    pagination: PaginationMeta


# Chat Schemas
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
    is_archived: bool = False
    last_message_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class ChatMessage(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    role: Literal["user", "assistant"]
    content: str
    created_at: datetime


class ChatDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    project_id: Optional[str] = None
    project_name: Optional[str] = None
    is_archived: bool = False
    messages: List[ChatMessage] = []
    created_at: datetime
    updated_at: datetime


class ChatListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ChatResponse]
    pagination: PaginationMeta


class RecentChatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ChatResponse]


# Filter Options
class FilterClientOption(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str


class FilterProjectOption(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    client_id: str


class FilterOptionsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[FilterClientOption]
    projects: List[FilterProjectOption]
    statuses: List[str]