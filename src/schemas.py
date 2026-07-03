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
class Pagination(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    page: int
    page_size: int
    total_items: int
    total_pages: int


# User
class UserBase(BaseModel):
    name: str = Field(max_length=255)
    email: str = Field(max_length=255)
    title: Optional[str] = Field(default=None, max_length=255)
    role: Literal['Solution Architect', 'Project Manager', 'Consultant', 'Developer', 'Analyst']
    avatar_url: Optional[str] = Field(default=None, max_length=500)


class UserResponse(UserBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime


# Client
class ClientBase(BaseModel):
    name: str = Field(max_length=255)


class ClientResponse(ClientBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    project_count: int = 0
    task_count: int = 0
    created_at: datetime
    updated_at: datetime


class ClientListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ClientResponse]


# Project
class ProjectBase(BaseModel):
    name: str = Field(max_length=255)
    client_id: str


class ProjectCreate(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    client_id: str
    description: Optional[str] = Field(default=None, max_length=2000)


class ProjectUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    status: Optional[Literal['Active', 'On Hold', 'Completed', 'Archived']] = None


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    client_id: str
    client_name: str
    step_count: int = 0
    task_count: int = 0
    status: Literal['Active', 'On Hold', 'Completed', 'Archived']
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProjectResponse]
    pagination: Pagination


# Task (basic)
class TaskBase(BaseModel):
    name: str = Field(max_length=255)
    status: Literal['Review', 'Completed', 'Input Required', 'Approval']
    step_id: str
    step_name: str
    assigned_user_id: str


class TaskResponse(TaskBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime


class TaskStatusUpdate(BaseModel):
    status: Literal['Review', 'Completed', 'Input Required', 'Approval']


class TaskDetail(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    status: Literal['Review', 'Completed', 'Input Required', 'Approval']
    step_id: str
    step_name: str
    phase_name: Optional[str] = None
    project_id: str
    project_name: str
    client_id: str
    client_name: str
    assigned_user_id: str
    assigned_user_name: str
    created_at: datetime
    updated_at: datetime


# Step
class StepBase(BaseModel):
    name: str = Field(max_length=255)
    phase_name: Optional[str] = Field(default=None, max_length=255)
    project_id: str


class StepResponse(StepBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_count: int = 0
    tasks: List[TaskResponse] = []
    created_at: datetime
    updated_at: datetime


# Project Detail (with steps)
class ProjectDetail(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    client_id: str
    client_name: str
    status: Literal['Active', 'On Hold', 'Completed', 'Archived']
    step_count: int = 0
    task_count: int = 0
    steps: List[StepResponse] = []
    created_at: datetime
    updated_at: datetime


# Worklist
class WorklistTask(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    status: Literal['Review', 'Completed', 'Input Required', 'Approval']
    step_name: str
    phase_name: Optional[str] = None


class WorklistProject(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    step_count: int = 0
    task_count: int = 0
    tasks: List[WorklistTask] = []


class WorklistClient(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    project_count: int = 0
    task_count: int = 0
    projects: List[WorklistProject] = []


class WorklistSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_tasks: int = 0
    total_clients: int = 0
    tasks_by_status: dict[str, int] = {}


class WorklistResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: Optional[List[WorklistClient]] = None
    flat_items: Optional[List[TaskDetail]] = None
    pagination: Pagination
    summary: WorklistSummary


# Dashboard
class ClientTaskCount(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    client_id: str
    client_name: str
    task_count: int


class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_tasks: int = 0
    tasks_pending_review: int = 0
    tasks_input_required: int = 0
    tasks_awaiting_approval: int = 0
    tasks_completed: int = 0
    active_clients: int = 0
    active_projects: int = 0
    tasks_by_client: List[ClientTaskCount] = []


class RecentTasksResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskDetail]


# Marketplace
class MarketplaceItemBase(BaseModel):
    name: str = Field(max_length=255)
    description: str = Field(max_length=500)
    category: Literal['Template', 'Accelerator', 'Tool', 'Framework']
    tags: List[str] = []


class MarketplaceItemResponse(MarketplaceItemBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    is_favorited: bool = False
    created_at: datetime


class MarketplaceItemDetail(MarketplaceItemBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    full_description: Optional[str] = None
    version: Optional[str] = None
    author: Optional[str] = None
    is_favorited: bool = False
    usage_count: int = 0
    created_at: datetime
    updated_at: datetime


class MarketplaceListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MarketplaceItemResponse]
    pagination: Pagination


# Favorites
class FavoriteBase(BaseModel):
    item_type: Literal['project', 'marketplace_item']
    item_id: str


class FavoriteCreate(FavoriteBase):
    pass


class FavoriteResponse(FavoriteBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    item_name: str
    created_at: datetime


class FavoriteListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[FavoriteResponse]
    pagination: Pagination


# Chat
class ChatBase(BaseModel):
    title: str = Field(default="New Chat", max_length=255)


class ChatCreate(BaseModel):
    title: Optional[str] = Field(default="New Chat", max_length=255)


class ChatResponse(ChatBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    is_archived: bool = False
    created_at: datetime
    updated_at: datetime


class ChatListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ChatResponse]
    pagination: Pagination


class ChatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ChatResponse]