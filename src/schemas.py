from pydantic import BaseModel, Field, EmailStr
from typing import Optional, List
from enum import Enum
from datetime import datetime


# Enums
class TaskStatus(str, Enum):
    pending = "pending"
    in_progress = "in_progress"
    approval = "approval"
    input_required = "input_required"
    completed = "completed"


class ProjectStatus(str, Enum):
    active = "active"
    completed = "completed"
    archived = "archived"


class ChatContext(str, Enum):
    worklist = "worklist"
    project = "project"
    general = "general"


class MessageRole(str, Enum):
    user = "user"
    assistant = "assistant"


class ActivityType(str, Enum):
    task_completed = "task_completed"
    task_assigned = "task_assigned"
    project_created = "project_created"
    chat_started = "chat_started"
    status_changed = "status_changed"


class MarketplaceCategory(str, Enum):
    template = "template"
    accelerator = "accelerator"
    integration = "integration"
    tool = "tool"


class ArchiveType(str, Enum):
    project = "project"
    chat = "chat"


# Base schemas
class PaginationInfo(BaseModel):
    page: int = Field(ge=1)
    page_size: int = Field(ge=1)
    total_items: int = Field(ge=0)
    total_pages: int = Field(ge=0)


class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None


# Client schemas
class ClientInfo(BaseModel):
    id: str
    name: str


class ClientListResponse(BaseModel):
    data: List[ClientInfo]
    pagination: PaginationInfo


# Project schemas
class ProjectInfo(BaseModel):
    id: str
    name: str


class StepInfo(BaseModel):
    id: str
    name: str
    phase: Optional[str] = None


class TaskInfo(BaseModel):
    id: str
    name: str
    description: Optional[str] = None


class TaskSummary(BaseModel):
    total: int = 0
    completed: int = 0
    pending: int = 0
    in_progress: int = 0


class CreateProjectRequest(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    client_id: str
    description: Optional[str] = Field(default=None, max_length=2000)


class UpdateProjectRequest(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    status: Optional[ProjectStatus] = None


class ProjectResponse(BaseModel):
    id: str
    name: str
    description: Optional[str] = None
    client: ClientInfo
    status: ProjectStatus
    is_favorite: Optional[bool] = False
    created_at: datetime
    updated_at: Optional[datetime] = None


class ProjectDetailResponse(BaseModel):
    id: str
    name: str
    description: Optional[str] = None
    client: ClientInfo
    status: ProjectStatus
    is_favorite: Optional[bool] = False
    steps: List[StepInfo] = []
    task_summary: TaskSummary
    created_at: datetime
    updated_at: Optional[datetime] = None


class ProjectListResponse(BaseModel):
    data: List[ProjectResponse]
    pagination: PaginationInfo


# Worklist Task schemas
class WorklistTaskItem(BaseModel):
    id: str
    client: ClientInfo
    project: ProjectInfo
    step: StepInfo
    task: TaskInfo
    status: TaskStatus
    assigned_at: datetime
    due_date: Optional[datetime] = None
    can_complete: Optional[bool] = True


class WorklistTaskListResponse(BaseModel):
    data: List[WorklistTaskItem]
    pagination: PaginationInfo


class TaskStatusUpdateRequest(BaseModel):
    status: TaskStatus


class TaskStatusUpdateResponse(BaseModel):
    id: str
    status: TaskStatus
    updated_at: datetime
    updated_by: str


# Chat schemas
class RecentChatItem(BaseModel):
    id: str
    project_name: str
    last_message: datetime
    truncated_name: str


class RecentChatsResponse(BaseModel):
    chats: List[RecentChatItem]


class CreateChatRequest(BaseModel):
    project_id: Optional[str] = None
    context: ChatContext = ChatContext.general
    title: Optional[str] = Field(default=None, max_length=255)


class ChatResponse(BaseModel):
    id: str
    project_id: Optional[str] = None
    project_name: Optional[str] = None
    title: Optional[str] = None
    context: ChatContext
    is_archived: bool
    created_at: datetime
    updated_at: Optional[datetime] = None


class ChatMessageItem(BaseModel):
    id: str
    role: MessageRole
    content: str
    created_at: datetime


class ChatDetailResponse(BaseModel):
    id: str
    project_id: Optional[str] = None
    project_name: Optional[str] = None
    title: Optional[str] = None
    context: ChatContext
    is_archived: bool
    messages: List[ChatMessageItem] = []
    created_at: datetime
    updated_at: Optional[datetime] = None


class ChatListResponse(BaseModel):
    data: List[ChatResponse]
    pagination: PaginationInfo


class ArchiveChatRequest(BaseModel):
    is_archived: bool


class SendMessageRequest(BaseModel):
    content: str = Field(min_length=1, max_length=10000)


class ChatMessageResponse(BaseModel):
    user_message: ChatMessageItem
    assistant_message: ChatMessageItem


# Dashboard schemas
class DashboardStatsResponse(BaseModel):
    tasks_pending: int = Field(ge=0)
    tasks_in_progress: int = Field(ge=0)
    tasks_completed_today: int = Field(ge=0)
    tasks_requiring_input: int = Field(ge=0)
    active_projects: int = Field(ge=0)
    recent_completions: int = Field(ge=0)


class ActivityItem(BaseModel):
    id: str
    type: ActivityType
    description: str
    project_name: Optional[str] = None
    client_name: Optional[str] = None
    timestamp: datetime


class ActivityListResponse(BaseModel):
    data: List[ActivityItem]


# Favorite schemas
class FavoriteResponse(BaseModel):
    id: str
    project_id: str
    project: Optional[ProjectResponse] = None
    created_at: datetime


class FavoriteListResponse(BaseModel):
    data: List[FavoriteResponse]
    pagination: PaginationInfo


# Marketplace schemas
class MarketplaceItemResponse(BaseModel):
    id: str
    name: str
    category: MarketplaceCategory
    description: str
    icon_url: Optional[str] = None
    popularity: int = Field(ge=0)
    created_at: datetime


class MarketplaceItemDetailResponse(BaseModel):
    id: str
    name: str
    category: MarketplaceCategory
    description: str
    long_description: Optional[str] = None
    icon_url: Optional[str] = None
    features: List[str] = []
    popularity: int = Field(ge=0)
    documentation_url: Optional[str] = None
    created_at: datetime


class MarketplaceItemListResponse(BaseModel):
    data: List[MarketplaceItemResponse]
    pagination: PaginationInfo


# Archive schemas
class ArchiveItem(BaseModel):
    id: str
    type: ArchiveType
    name: str
    original_id: Optional[str] = None
    client_name: Optional[str] = None
    archived_at: datetime


class ArchiveListResponse(BaseModel):
    data: List[ArchiveItem]
    pagination: PaginationInfo


class RestoreArchiveResponse(BaseModel):
    id: str
    type: ArchiveType
    restored_id: str
    message: str


# User schemas
class UserProfileResponse(BaseModel):
    id: str
    name: str
    email: str
    role: str
    avatar_url: Optional[str] = None
    tenant_id: str
