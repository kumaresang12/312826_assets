from datetime import datetime, date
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


# Filter Option
class FilterOption(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str


# User Schemas
class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    name: str
    title: Optional[str] = None
    avatar_url: Optional[str] = None
    created_at: datetime


class TeamMemberListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[UserResponse]
    pagination: PaginationMeta


# Client Schemas
class ClientResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    industry: Optional[str] = None
    project_count: int
    created_at: datetime
    updated_at: datetime


class ClientListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ClientResponse]
    pagination: PaginationMeta


# Project Member Schema
class ProjectMember(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    user_id: str
    name: str
    email: str
    role: Literal["owner", "admin", "member", "viewer"]
    avatar_url: Optional[str] = None


# Project Schemas
class ProjectCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = None
    client_id: str


class ProjectUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = None
    status: Optional[Literal["active", "completed", "on_hold", "archived"]] = None


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    client_id: str
    client_name: str
    owner_id: str
    status: Literal["active", "completed", "on_hold", "archived"]
    created_at: datetime
    updated_at: datetime


class ProjectDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    client_id: str
    client_name: str
    owner_id: str
    owner_name: str
    status: Literal["active", "completed", "on_hold", "archived"]
    member_count: int
    task_count: int
    members: List[ProjectMember]
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProjectResponse]
    pagination: PaginationMeta


# Task Assignee Schema
class TaskAssignee(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    user_id: str
    name: str
    email: str
    avatar_url: Optional[str] = None
    assigned_at: datetime


# Task Schemas
class TaskCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = None
    project_id: str
    step_id: Optional[str] = None
    task_type: Literal["Review", "Approval", "Input Required"]
    priority: Literal["low", "medium", "high"] = "medium"
    due_date: Optional[date] = None
    assignee_ids: Optional[List[str]] = None


class TaskUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = None
    step_id: Optional[str] = None
    task_type: Optional[Literal["Review", "Approval", "Input Required"]] = None
    status: Optional[Literal["pending", "completed"]] = None
    priority: Optional[Literal["low", "medium", "high"]] = None
    due_date: Optional[date] = None


class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    description: Optional[str] = None
    project_id: str
    project_name: str
    step_id: Optional[str] = None
    step_name: Optional[str] = None
    task_type: Literal["Review", "Approval", "Input Required"]
    status: Literal["pending", "completed"]
    priority: Literal["low", "medium", "high"]
    due_date: Optional[date] = None
    created_by: str
    assignees: List[TaskAssignee]
    created_at: datetime
    updated_at: datetime


class TaskDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    description: Optional[str] = None
    project_id: str
    project_name: str
    client_id: str
    client_name: str
    step_id: Optional[str] = None
    step_name: Optional[str] = None
    task_type: Literal["Review", "Approval", "Input Required"]
    status: Literal["pending", "completed"]
    priority: Literal["low", "medium", "high"]
    due_date: Optional[date] = None
    created_by: str
    created_by_name: str
    assignees: List[TaskAssignee]
    created_at: datetime
    updated_at: datetime


class TaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskResponse]
    pagination: PaginationMeta


# Task Assignment Schemas
class TaskAssignRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    user_id: str


class TaskAssignmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    task_id: str
    user_id: str
    user_name: str
    assigned_at: datetime


class BulkAssignRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    task_ids: List[str] = Field(..., min_length=1)
    user_ids: List[str] = Field(..., min_length=1)


class BulkAssignResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    assignments_created: int
    assignments: List[TaskAssignmentResponse]


# Worklist Task Schemas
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
    assigned_at: datetime
    completed_at: Optional[datetime] = None


class WorklistTaskResponse(BaseModel):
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
    assigned_at: datetime
    completed_at: Optional[datetime] = None


class WorklistTaskDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    client_id: str
    client_name: str
    project_id: str
    project_name: str
    step_id: str
    step_name: str
    journey_id: Optional[str] = None
    journey_name: Optional[str] = None
    task_type: Literal["Review", "Approval", "Input Required"]
    status: Literal["pending", "completed"]
    description: Optional[str] = None
    navigation_url: str
    assigned_at: datetime
    completed_at: Optional[datetime] = None


class WorklistTaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[WorklistTask]
    pagination: PaginationMeta


class TaskStatusUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Literal["pending", "completed"]


# Grouped Worklist Schemas
class ProjectWorklistGroup(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    project_id: str
    project_name: str
    step_count: int
    task_count: int
    tasks: List[WorklistTask]


class ClientWorklistGroup(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    client_id: str
    client_name: str
    project_count: int
    task_count: int
    projects: List[ProjectWorklistGroup]


class GroupedWorklistResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[ClientWorklistGroup]
    total_tasks: int
    total_clients: int


class WorklistFiltersResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[FilterOption]
    projects: List[FilterOption]
    task_types: List[Literal["Review", "Approval", "Input Required"]]


# Dashboard Schemas
class ActivityItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    type: Literal["task_completed", "task_assigned", "project_created", "chat_message"]
    description: str
    timestamp: datetime


class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    pending_tasks: int
    completed_tasks_today: int
    overdue_tasks: int
    active_projects: int
    tasks_by_type: dict[str, int]
    recent_activity: List[ActivityItem]


# Marketplace Schemas
class MarketplaceItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: str
    category: Literal["ai_starter", "template", "tool", "integration"]
    icon_url: Optional[str] = None
    is_favorited: bool
    usage_count: int
    created_at: datetime


class MarketplaceItemDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: str
    long_description: Optional[str] = None
    category: Literal["ai_starter", "template", "tool", "integration"]
    icon_url: Optional[str] = None
    features: List[str]
    is_favorited: bool
    usage_count: int
    created_at: datetime


class MarketplaceItemListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MarketplaceItemResponse]
    pagination: PaginationMeta


# Favorite Schemas
class FavoriteCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    item_type: Literal["project", "chat", "marketplace_item"]
    item_id: str


class FavoriteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    item_type: Literal["project", "chat", "marketplace_item"]
    item_id: str
    item_name: str
    created_at: datetime


class FavoriteListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[FavoriteResponse]
    pagination: PaginationMeta


# Chat Schemas
class ChatMessage(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    role: Literal["user", "assistant"]
    content: str
    created_at: datetime


class ChatCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(None, max_length=255)
    project_id: Optional[str] = None
    initial_message: Optional[str] = None


class ChatUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(None, max_length=255)


class ChatArchiveRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    is_archived: bool


class ChatMessageCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    content: str = Field(..., min_length=1)


class ChatResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    project_id: Optional[str] = None
    project_name: Optional[str] = None
    is_archived: bool
    last_message_at: Optional[datetime] = None
    message_count: int
    created_at: datetime
    updated_at: datetime


class ChatDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    project_id: Optional[str] = None
    project_name: Optional[str] = None
    is_archived: bool
    messages: List[ChatMessage]
    created_at: datetime
    updated_at: datetime


class ChatMessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    user_message: ChatMessage
    assistant_message: ChatMessage


class ChatListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ChatResponse]
    pagination: PaginationMeta