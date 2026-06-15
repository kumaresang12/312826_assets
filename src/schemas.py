"""Pydantic schemas for request/response validation."""
from datetime import datetime, date
from typing import Optional, List, Any, Literal
from pydantic import BaseModel, ConfigDict, Field


# Pagination
class PaginationMeta(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    page: int = 1
    page_size: int = 10
    total_items: int = 0
    total_pages: int = 0


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Client
class ClientBase(BaseModel):
    name: str = Field(..., max_length=255)
    industry: Optional[str] = Field(default=None, max_length=100)


class ClientResponse(ClientBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    project_count: int = 0
    created_at: datetime


class ClientListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ClientResponse] = []
    pagination: PaginationMeta


# User
class UserBase(BaseModel):
    email: str
    name: str = Field(..., max_length=255)
    role: Optional[str] = Field(default=None, max_length=100)
    avatar_url: Optional[str] = None


class UserResponse(UserBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime


# Team Member
class TeamMemberResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    name: str
    role: Optional[str] = None
    avatar_url: Optional[str] = None
    assigned_task_count: int = 0


class TeamMemberListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TeamMemberResponse] = []
    pagination: PaginationMeta


# Assignee Info
class AssigneeInfo(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    user_id: str
    name: str
    email: str
    avatar_url: Optional[str] = None


# Project
class ProjectBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)


class ProjectCreate(ProjectBase):
    client_id: str
    status: Literal["active", "completed", "on_hold", "archived"] = "active"


class ProjectUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    status: Optional[Literal["active", "completed", "on_hold", "archived"]] = None


class ProjectResponse(ProjectBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    client_id: str
    client_name: str = ""
    owner_id: str
    owner_name: str = ""
    status: Literal["active", "completed", "on_hold", "archived"]
    task_count: int = 0
    member_count: int = 0
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProjectResponse] = []
    pagination: PaginationMeta


# Task
class TaskBase(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    task_type: Literal["Review", "Approval", "Input Required"]
    priority: Literal["low", "medium", "high", "urgent"] = "medium"


class TaskCreate(TaskBase):
    project_id: str
    step_id: Optional[str] = None
    due_date: Optional[date] = None
    assignee_ids: Optional[List[str]] = None


class TaskUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    step_id: Optional[str] = None
    task_type: Optional[Literal["Review", "Approval", "Input Required"]] = None
    priority: Optional[Literal["low", "medium", "high", "urgent"]] = None
    status: Optional[Literal["pending", "in_progress", "completed", "cancelled"]] = None
    due_date: Optional[date] = None


class TaskResponse(TaskBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    project_id: str
    project_name: str = ""
    step_id: Optional[str] = None
    step_name: Optional[str] = None
    status: Literal["pending", "in_progress", "completed", "cancelled"]
    due_date: Optional[date] = None
    created_by: str
    created_by_name: str = ""
    assignees: List[AssigneeInfo] = []
    created_at: datetime
    updated_at: datetime


class TaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskResponse] = []
    pagination: PaginationMeta


# Task Assignment
class TaskAssignRequest(BaseModel):
    user_id: str


class TaskAssignmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_id: str
    user_id: str
    user_name: str = ""
    user_email: str = ""
    user_avatar_url: Optional[str] = None
    assigned_at: datetime


class BulkAssignRequest(BaseModel):
    task_ids: List[str] = Field(..., min_length=1)
    user_ids: List[str] = Field(..., min_length=1)


class BulkAssignResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    assigned_count: int = 0
    skipped_count: int = 0
    assignments: List[TaskAssignmentResponse] = []


# Worklist Task
class WorklistTaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    client_id: str
    client_name: str
    project_id: str
    project_name: str
    step_id: Optional[str] = None
    step_name: Optional[str] = None
    task_type: Literal["Review", "Approval", "Input Required"]
    status: Literal["pending", "completed"]
    assigned_at: datetime
    completed_at: Optional[datetime] = None


class WorklistTaskDetailResponse(WorklistTaskResponse):
    model_config = ConfigDict(from_attributes=True)
    project_description: Optional[str] = None
    step_description: Optional[str] = None
    journey_id: Optional[str] = None
    journey_name: Optional[str] = None
    instructions: Optional[str] = None
    created_at: datetime


class WorklistResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[WorklistTaskResponse] = []
    pagination: PaginationMeta


class TaskCompletionRequest(BaseModel):
    completed: bool


# Grouped worklist
class ProjectGroup(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    project_id: str
    project_name: str
    step_count: int = 0
    task_count: int = 0
    tasks: List[WorklistTaskResponse] = []


class ClientGroup(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    client_id: str
    client_name: str
    project_count: int = 0
    task_count: int = 0
    projects: List[ProjectGroup] = []


class WorklistGroupedResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[ClientGroup] = []
    total_tasks: int = 0
    total_clients: int = 0


# Dashboard
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_tasks: int = 0
    pending_tasks: int = 0
    completed_tasks: int = 0
    overdue_tasks: int = 0
    total_projects: int = 0
    active_projects: int = 0
    total_clients: int = 0
    tasks_by_type: dict[str, int] = {}
    tasks_by_priority: dict[str, int] = {}


class ActivityItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    type: Literal["task_created", "task_completed", "task_assigned", "project_created", "comment_added"]
    description: str
    entity_type: Literal["task", "project", "comment"]
    entity_id: str
    actor_name: str
    actor_avatar_url: Optional[str] = None
    created_at: datetime


# Marketplace
class MarketplaceItemBase(BaseModel):
    name: str = Field(..., max_length=255)
    description: str
    category: Literal["ai_starter", "template", "integration", "tool"]
    icon_url: Optional[str] = None
    is_featured: bool = False
    tags: List[str] = []


class MarketplaceItemResponse(MarketplaceItemBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    usage_count: int = 0
    created_at: datetime


class MarketplaceListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MarketplaceItemResponse] = []
    pagination: PaginationMeta


# Favorite
class FavoriteCreate(BaseModel):
    item_type: Literal["project", "chat", "marketplace_item"]
    item_id: str


class FavoriteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    item_type: Literal["project", "chat", "marketplace_item"]
    item_id: str
    item_name: str = ""
    created_at: datetime


class FavoriteListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[FavoriteResponse] = []
    pagination: PaginationMeta


# Chat
class ChatBase(BaseModel):
    title: str = Field(default="New Chat", max_length=255)
    project_id: Optional[str] = None


class ChatCreate(ChatBase):
    pass


class ChatArchiveRequest(BaseModel):
    archived: bool


class ChatMessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    role: Literal["user", "assistant"]
    content: str
    created_at: datetime


class ChatResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    project_id: Optional[str] = None
    project_name: Optional[str] = None
    is_archived: bool = False
    message_count: int = 0
    last_message_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class ChatDetailResponse(ChatResponse):
    model_config = ConfigDict(from_attributes=True)
    messages: List[ChatMessageResponse] = []


class ChatListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ChatResponse] = []
    pagination: PaginationMeta


# Filter Options
class FilterOptionItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str


class FilterOptionProject(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    client_id: str


class FilterOptions(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[FilterOptionItem] = []
    projects: List[FilterOptionProject] = []
    task_types: List[str] = []