from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


# Pagination
class PaginationMeta(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    page: int = Field(ge=1)
    page_size: int
    total_items: int = Field(ge=0)
    total_pages: int = Field(ge=0)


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
    email: str
    full_name: str
    job_title: Optional[str] = None
    avatar_url: Optional[str] = None
    role: Literal["ADMIN", "MANAGER", "ASSIGNEE", "VIEWER"]
    created_at: datetime


class UserListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[UserResponse]


# Client schemas
class ClientBase(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=1000)


class ClientCreate(ClientBase):
    pass


class ClientUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=1000)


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


# Step schemas
class StepBase(BaseModel):
    project_id: str
    name: str = Field(min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=1000)
    order_index: int = Field(default=0, ge=0)


class StepCreate(StepBase):
    pass


class StepUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=1000)
    order_index: Optional[int] = Field(default=None, ge=0)


class StepResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    project_id: str
    name: str
    description: Optional[str] = None
    order_index: int
    task_count: int = 0
    created_at: datetime
    updated_at: datetime


class StepListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[StepResponse]
    pagination: PaginationMeta


# Project schemas
class ProjectBase(BaseModel):
    client_id: str
    name: str = Field(min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)


class ProjectCreate(ProjectBase):
    pass


class ProjectUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    status: Optional[Literal["ACTIVE", "ON_HOLD", "COMPLETED", "ARCHIVED"]] = None


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    client_id: str
    client_name: str = ""
    name: str
    description: Optional[str] = None
    status: Literal["ACTIVE", "ON_HOLD", "COMPLETED", "ARCHIVED"]
    step_count: int = 0
    task_count: int = 0
    created_at: datetime
    updated_at: datetime


class ProjectDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    client_id: str
    client_name: str = ""
    name: str
    description: Optional[str] = None
    status: Literal["ACTIVE", "ON_HOLD", "COMPLETED", "ARCHIVED"]
    steps: List[StepResponse] = []
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProjectResponse]
    pagination: PaginationMeta


# Task schemas
class TaskBase(BaseModel):
    project_id: str
    step_id: str
    task_type: Literal["REVIEW", "APPROVAL", "INPUT_REQUIRED"]
    title: str = Field(min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    priority: Literal["LOW", "MEDIUM", "HIGH", "URGENT"] = "MEDIUM"
    assignee_id: Optional[str] = None
    due_date: Optional[date] = None


class TaskCreate(TaskBase):
    pass


class TaskUpdate(BaseModel):
    task_type: Optional[Literal["REVIEW", "APPROVAL", "INPUT_REQUIRED"]] = None
    title: Optional[str] = Field(default=None, min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    status: Optional[Literal["OPEN", "IN_PROGRESS", "COMPLETED", "CLOSED"]] = None
    priority: Optional[Literal["LOW", "MEDIUM", "HIGH", "URGENT"]] = None
    assignee_id: Optional[str] = None
    due_date: Optional[date] = None


class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    client_id: str = ""
    client_name: str = ""
    project_id: str
    project_name: str = ""
    step_id: str
    step_name: str = ""
    task_type: Literal["REVIEW", "APPROVAL", "INPUT_REQUIRED"]
    title: str
    description: Optional[str] = None
    status: Literal["OPEN", "IN_PROGRESS", "COMPLETED", "CLOSED"]
    priority: Literal["LOW", "MEDIUM", "HIGH", "URGENT"]
    assignee_id: Optional[str] = None
    assignee_name: str = ""
    due_date: Optional[date] = None
    completed_at: Optional[datetime] = None
    is_deleted: bool = False
    created_at: datetime
    updated_at: datetime


class TaskSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_tasks: int
    total_clients: int


class TaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskResponse]
    pagination: PaginationMeta
    summary: TaskSummary


# Assignment History schemas
class AssignmentHistoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_id: str
    previous_assignee_id: Optional[str] = None
    previous_assignee_name: Optional[str] = None
    new_assignee_id: str
    new_assignee_name: str
    changed_by_id: str
    changed_by_name: str
    reason: Optional[str] = None
    created_at: datetime


class AssignmentHistoryListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AssignmentHistoryResponse]


# Marketplace schemas
class MarketplaceItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    category: Literal["AI_STARTER", "TEMPLATE", "TOOL", "INTEGRATION"]
    icon_url: Optional[str] = None
    is_featured: bool = False
    usage_count: int = 0
    created_at: datetime
    updated_at: datetime


class MarketplaceListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MarketplaceItemResponse]
    pagination: PaginationMeta


# Favorite schemas
class FavoriteCreate(BaseModel):
    item_type: Literal["PROJECT", "CHAT", "MARKETPLACE_ITEM"]
    item_id: str


class FavoriteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    item_type: Literal["PROJECT", "CHAT", "MARKETPLACE_ITEM"]
    item_id: str
    item_name: str = ""
    created_at: datetime


class FavoriteListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[FavoriteResponse]
    pagination: PaginationMeta


# Message schemas
class MessageCreate(BaseModel):
    content: str = Field(min_length=1, max_length=10000)


class MessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    chat_id: str
    role: Literal["USER", "ASSISTANT", "SYSTEM"]
    content: str
    created_at: datetime


# Chat schemas
class ChatCreate(BaseModel):
    project_id: Optional[str] = None
    title: str = Field(default="New Chat", max_length=255)
    agent_type: Literal["AUTO", "REINVENT", "ANALYZE", "CUSTOM"] = "AUTO"


class ChatUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=255)
    is_archived: Optional[bool] = None


class ChatResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    project_id: Optional[str] = None
    project_name: Optional[str] = None
    title: str
    agent_type: Literal["AUTO", "REINVENT", "ANALYZE", "CUSTOM"]
    is_archived: bool = False
    last_message_at: Optional[datetime] = None
    message_count: int = 0
    created_at: datetime
    updated_at: datetime


class ChatDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    project_id: Optional[str] = None
    project_name: Optional[str] = None
    title: str
    agent_type: Literal["AUTO", "REINVENT", "ANALYZE", "CUSTOM"]
    is_archived: bool
    messages: List[MessageResponse] = []
    created_at: datetime
    updated_at: datetime


class ChatListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ChatResponse]
    pagination: PaginationMeta


# Dashboard schemas
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_tasks: int = 0
    open_tasks: int = 0
    in_progress_tasks: int = 0
    completed_tasks: int = 0
    overdue_tasks: int = 0
    total_projects: int = 0
    active_projects: int = 0
    total_clients: int = 0
    recent_chats: List[ChatResponse] = []