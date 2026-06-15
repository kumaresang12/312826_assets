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


# User
class User(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    name: str
    avatar_url: Optional[str] = None
    role: Optional[str] = None
    created_at: datetime


# Team Member
class TeamMember(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    name: str
    avatar_url: Optional[str] = None
    role: Optional[str] = None


class TeamMemberListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TeamMember]
    pagination: PaginationMeta


# Client
class Client(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    logo_url: Optional[str] = None
    project_count: int = 0
    created_at: datetime
    updated_at: datetime


class ClientListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[Client]
    pagination: PaginationMeta


# Project
class Project(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    client_id: str
    client_name: Optional[str] = None
    owner_id: str
    status: Literal["active", "completed", "on_hold", "archived"]
    task_count: int = 0
    step_count: int = 0
    created_at: datetime
    updated_at: datetime


class ProjectMember(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    user: Optional[TeamMember] = None
    role: Literal["owner", "member", "viewer"]
    joined_at: datetime


class Step(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    project_id: str
    journey_id: Optional[str] = None
    order: int = 0
    task_count: int = 0
    created_at: datetime


class ProjectDetail(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    client_id: str
    client: Optional[Client] = None
    owner_id: str
    owner: Optional[TeamMember] = None
    status: Literal["active", "completed", "on_hold", "archived"]
    steps: List[Step] = []
    members: List[ProjectMember] = []
    task_count: int = 0
    created_at: datetime
    updated_at: datetime


class ProjectCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    client_id: str
    status: Literal["active", "completed", "on_hold", "archived"] = "active"


class ProjectUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    status: Optional[Literal["active", "completed", "on_hold", "archived"]] = None


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[Project]
    pagination: PaginationMeta


# Task
class Task(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    description: Optional[str] = None
    project_id: str
    step_id: Optional[str] = None
    created_by: str
    task_type: Literal["Review", "Approval", "Input Required"]
    priority: Literal["low", "medium", "high"]
    status: Literal["pending", "completed"]
    due_date: Optional[date] = None
    created_at: datetime
    updated_at: datetime


class TaskAssignee(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    user: Optional[TeamMember] = None
    assigned_at: datetime


class TaskDetail(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    description: Optional[str] = None
    project_id: str
    project: Optional[Project] = None
    step_id: Optional[str] = None
    step: Optional[Step] = None
    created_by: str
    creator: Optional[TeamMember] = None
    task_type: Literal["Review", "Approval", "Input Required"]
    priority: Literal["low", "medium", "high"]
    status: Literal["pending", "completed"]
    due_date: Optional[date] = None
    assignees: List[TaskAssignee] = []
    created_at: datetime
    updated_at: datetime


class TaskCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=5000)
    project_id: str
    step_id: Optional[str] = None
    task_type: Literal["Review", "Approval", "Input Required"]
    priority: Literal["low", "medium", "high"] = "medium"
    due_date: Optional[date] = None
    assignee_ids: Optional[List[str]] = None


class TaskUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=5000)
    step_id: Optional[str] = None
    task_type: Optional[Literal["Review", "Approval", "Input Required"]] = None
    priority: Optional[Literal["low", "medium", "high"]] = None
    status: Optional[Literal["pending", "completed"]] = None
    due_date: Optional[date] = None


class TaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[Task]
    pagination: PaginationMeta


class TaskAssignmentsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    task_id: str
    assignees: List[TaskAssignee]


class TaskAssignmentUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    user_ids: List[str]


class BulkAssignRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    task_ids: List[str] = Field(..., min_length=1)
    user_ids: List[str] = Field(..., min_length=1)


class BulkAssignResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    assigned_count: int
    task_ids: List[str]
    user_ids: List[str]


# Worklist
class WorklistTask(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    client_id: str
    client_name: str
    project_id: str
    project_name: str
    step_id: Optional[str] = None
    step_name: str
    task_type: Literal["Review", "Approval", "Input Required"]
    status: Literal["pending", "completed"]
    assigned_at: datetime


class WorklistTaskDetail(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    client_id: str
    client_name: str
    project_id: str
    project_name: str
    step_id: Optional[str] = None
    step_name: str
    task_type: Literal["Review", "Approval", "Input Required"]
    status: Literal["pending", "completed"]
    description: Optional[str] = None
    navigation_url: str
    assigned_at: datetime


class TaskCompletionRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    completed: bool


class WorklistResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[WorklistTask]
    pagination: PaginationMeta


class GroupedWorklistTask(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    step_name: str
    task_type: Literal["Review", "Approval", "Input Required"]
    status: Literal["pending", "completed"]


class GroupedWorklistProject(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    project_id: str
    project_name: str
    step_count: int
    task_count: int
    tasks: List[GroupedWorklistTask]


class GroupedWorklistClient(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    client_id: str
    client_name: str
    project_count: int
    task_count: int
    projects: List[GroupedWorklistProject]


class GroupedWorklistResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[GroupedWorklistClient]
    total_tasks: int
    total_clients: int


class FilterOption(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str


class WorklistFilterOptions(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    clients: List[FilterOption]
    projects: List[FilterOption]
    task_types: List[str]


# Dashboard
class ActivityItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    type: Literal["task_assigned", "task_completed", "project_created", "chat_created"]
    title: str
    description: str
    timestamp: datetime


class TasksByType(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    Review: int = 0
    Approval: int = 0
    Input_Required: int = Field(0, alias="Input Required")


class DashboardResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    pending_tasks_count: int
    completed_tasks_today: int
    active_projects_count: int
    overdue_tasks_count: int
    recent_activity: List[ActivityItem]
    tasks_by_type: dict[str, int]


# Marketplace
class MarketplaceItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: str
    category: Literal["templates", "integrations", "starters", "tools"]
    icon_url: Optional[str] = None
    popularity_score: int = 0
    created_at: datetime


class MarketplaceItemDetail(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: str
    long_description: Optional[str] = None
    category: Literal["templates", "integrations", "starters", "tools"]
    icon_url: Optional[str] = None
    screenshots: List[str] = []
    features: List[str] = []
    popularity_score: int = 0
    created_at: datetime


class MarketplaceListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MarketplaceItem]
    pagination: PaginationMeta


# Favorites
class Favorite(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    item_type: Literal["project", "chat", "marketplace_item"]
    item_id: str
    item_name: Optional[str] = None
    created_at: datetime


class FavoriteCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    item_type: Literal["project", "chat", "marketplace_item"]
    item_id: str


class FavoriteListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[Favorite]
    pagination: PaginationMeta


# Chat
class Chat(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: Optional[str] = None
    user_id: str
    project_id: Optional[str] = None
    status: Literal["active", "archived"]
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
    title: Optional[str] = None
    user_id: str
    project_id: Optional[str] = None
    project: Optional[Project] = None
    status: Literal["active", "archived"]
    messages: List[ChatMessage] = []
    created_at: datetime
    updated_at: datetime


class ChatCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(None, max_length=255)
    project_id: Optional[str] = None
    initial_message: Optional[str] = Field(None, max_length=10000)


class ChatUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(None, max_length=255)
    status: Optional[Literal["active", "archived"]] = None


class ChatMessageRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    content: str = Field(..., min_length=1, max_length=10000)
    agent: Optional[str] = Field("auto", max_length=50)


class ChatMessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    user_message: ChatMessage
    assistant_message: ChatMessage


class ChatListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[Chat]
    pagination: PaginationMeta


class RecentChatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    chats: List[Chat]


# Sidebar
class SidebarDataResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    user: User
    recent_projects: List[Project]
    recent_chats: List[Chat]
    worklist_count: int
    favorites_count: int