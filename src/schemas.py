from datetime import datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, ConfigDict, Field


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


class PaginationInfo(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    page: int
    page_size: int
    total_items: int
    total_pages: int


class WorklistTask(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    step_name: str
    status: Literal["Review", "Completed", "Input Required", "Approval"]
    can_mark_completed: bool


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


class WorklistResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[WorklistClient]
    total_tasks: int
    total_clients: int
    pagination: PaginationInfo


class FlatWorklistTask(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_name: str
    client_id: str
    client_name: str
    project_id: str
    project_name: str
    step_id: str
    step_name: str
    status: Literal["Review", "Completed", "Input Required", "Approval"]
    can_mark_completed: bool


class FlatWorklistResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    tasks: List[FlatWorklistTask]
    pagination: PaginationInfo


class FilterOption(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str


class FilterOptionsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[FilterOption]
    projects: List[FilterOption]
    steps: List[FilterOption]
    statuses: List[Literal["Review", "Completed", "Input Required", "Approval"]]


class TaskDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    status: Literal["Review", "Completed", "Input Required", "Approval"]
    step_id: str
    step_name: str
    project_id: str
    project_name: str
    client_id: str
    client_name: str
    assigned_user_id: str
    can_mark_completed: bool
    created_at: datetime
    updated_at: datetime


class TaskStatusUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Literal["Review", "Completed", "Input Required", "Approval"]


class ClientSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    project_count: int
    task_count: int


class ClientListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[ClientSummary]
    pagination: PaginationInfo


class ProjectSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    client_id: str
    client_name: str
    step_count: int
    task_count: int


class ClientDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    project_count: int
    task_count: int
    projects: List[ProjectSummary]
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    projects: List[ProjectSummary]
    pagination: PaginationInfo


class StepSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    phase_name: Optional[str] = None
    task_count: int


class ProjectDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    client_id: str
    client_name: str
    step_count: int
    task_count: int
    steps: List[StepSummary]
    created_at: datetime
    updated_at: datetime


class RecentActivity(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    description: str
    timestamp: datetime
    entity_type: Literal["task", "project", "client"]
    entity_id: str


class TasksByStatus(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    review: int = 0
    completed: int = 0
    input_required: int = 0
    approval: int = 0


class TasksByClient(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    client_name: str
    task_count: int


class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_tasks: int
    tasks_by_status: TasksByStatus
    tasks_by_client: List[TasksByClient]
    recent_activity: List[RecentActivity]


class MarketplaceItemSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: str
    category: Literal["Templates", "Accelerators", "Solutions", "Tools"]
    is_favorited: bool


class MarketplaceItemListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MarketplaceItemSummary]
    pagination: PaginationInfo


class MarketplaceItemDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: str
    category: Literal["Templates", "Accelerators", "Solutions", "Tools"]
    full_description: str
    features: List[str]
    is_favorited: bool
    created_at: datetime
    updated_at: datetime


class FavoriteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    entity_type: Literal["project", "client", "marketplace_item"]
    entity_id: str
    entity_name: str
    created_at: datetime


class FavoriteListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    favorites: List[FavoriteResponse]
    pagination: PaginationInfo


class FavoriteCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    entity_type: Literal["project", "client", "marketplace_item"]
    entity_id: str


class UserProfileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    role: str
    avatar_url: Optional[str] = None


class ChatMessage(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    role: Literal["user", "assistant"]
    content: str
    created_at: datetime


class ChatResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    is_archived: bool
    created_at: datetime
    updated_at: datetime


class ChatDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    is_archived: bool
    messages: List[ChatMessage]
    created_at: datetime
    updated_at: datetime


class ChatListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    chats: List[ChatResponse]
    pagination: PaginationInfo


class ChatCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str
    project_id: Optional[str] = None