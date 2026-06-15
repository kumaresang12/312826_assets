from datetime import datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, ConfigDict, Field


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


# User schemas
class User(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    role: str
    avatar_url: Optional[str] = None
    created_at: datetime


# Client schemas
class ClientBase(BaseModel):
    name: str = Field(max_length=255, min_length=1)
    description: Optional[str] = Field(default=None, max_length=1000)
    industry: Optional[str] = Field(default=None, max_length=100)
    logo_url: Optional[str] = Field(default=None, max_length=500)


class ClientCreate(ClientBase):
    pass


class ClientUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=255, min_length=1)
    description: Optional[str] = Field(default=None, max_length=1000)
    industry: Optional[str] = Field(default=None, max_length=100)
    logo_url: Optional[str] = Field(default=None, max_length=500)


class Client(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    industry: Optional[str] = None
    logo_url: Optional[str] = None
    project_count: int = 0
    created_at: datetime
    updated_at: datetime


class ClientListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[Client]
    pagination: PaginationMeta


# Project schemas
class ProjectBase(BaseModel):
    name: str = Field(max_length=255, min_length=1)
    description: Optional[str] = Field(default=None, max_length=2000)


class ProjectCreate(ProjectBase):
    client_id: str
    status: Optional[Literal["active", "completed", "on_hold", "archived"]] = "active"


class ProjectUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=255, min_length=1)
    description: Optional[str] = Field(default=None, max_length=2000)
    status: Optional[Literal["active", "completed", "on_hold", "archived"]] = None


class Project(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    client_id: str
    client_name: str
    status: Literal["active", "completed", "on_hold", "archived"]
    is_favorite: bool = False
    step_count: int = 0
    task_count: int = 0
    created_at: datetime
    updated_at: datetime


class Step(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    project_id: str
    order_index: int
    task_count: int = 0
    created_at: datetime
    updated_at: datetime


class ProjectDetail(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    client_id: str
    client_name: str
    status: Literal["active", "completed", "on_hold", "archived"]
    is_favorite: bool = False
    steps: List[Step] = []
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    projects: List[Project]
    pagination: PaginationMeta


# Worklist Task schemas
class WorklistTask(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    client_id: str
    client_name: str
    project_id: str
    project_name: str
    step_id: str
    step_name: str
    task_type: Literal["Review", "Approval", "Input Required"]
    status: Literal["pending", "completed"]
    assigned_to_user_id: str
    assigned_at: datetime
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class WorklistTaskStatusUpdate(BaseModel):
    status: Literal["pending", "completed"]


class WorklistTaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    tasks: List[WorklistTask]
    pagination: PaginationMeta


class ProjectTaskGroup(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    project_id: str
    project_name: str
    step_count: int = 0
    task_count: int = 0
    tasks: List[WorklistTask] = []


class ClientTaskGroup(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    client_id: str
    client_name: str
    project_count: int = 0
    task_count: int = 0
    projects: List[ProjectTaskGroup] = []


class WorklistGroupedResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[ClientTaskGroup]
    total_tasks: int = 0
    total_clients: int = 0
    pagination: PaginationMeta


class FilterOption(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str


class ProjectFilterOption(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    client_id: str


class WorklistFilterOptions(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[FilterOption]
    projects: List[ProjectFilterOption]
    task_types: List[Literal["Review", "Approval", "Input Required"]]


# Dashboard schemas
class TasksByType(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    review: int = 0
    approval: int = 0
    input_required: int = 0


class DashboardSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_tasks: int = 0
    pending_tasks: int = 0
    completed_tasks: int = 0
    tasks_by_type: TasksByType
    active_projects: int = 0
    total_clients: int = 0
    recent_activity_count: int = 0


class RecentTasksResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    tasks: List[WorklistTask]


# Marketplace schemas
class MarketplaceItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: str
    category: Literal["ai_starter", "template", "accelerator", "integration"]
    icon_url: Optional[str] = None
    features: List[str] = []
    popularity_score: int = 0
    created_at: datetime
    updated_at: datetime


class MarketplaceItemListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MarketplaceItem]
    pagination: PaginationMeta


# Chat schemas
class ChatBase(BaseModel):
    title: Optional[str] = Field(default="New Chat", max_length=255)
    project_id: Optional[str] = None


class ChatCreate(ChatBase):
    pass


class Chat(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    project_id: Optional[str] = None
    project_name: Optional[str] = None
    user_id: str
    is_archived: bool = False
    message_count: int = 0
    last_message_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class ChatMessage(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    chat_id: str
    role: Literal["user", "assistant"]
    content: str
    created_at: datetime


class ChatDetail(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    project_id: Optional[str] = None
    project_name: Optional[str] = None
    user_id: str
    is_archived: bool = False
    messages: List[ChatMessage] = []
    created_at: datetime
    updated_at: datetime


class ChatMessageCreate(BaseModel):
    content: str = Field(min_length=1, max_length=10000)


class ChatMessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    user_message: ChatMessage
    assistant_message: ChatMessage


class ChatListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    chats: List[Chat]
    pagination: PaginationMeta