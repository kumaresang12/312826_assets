from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime


# Pagination
class PaginationMeta(BaseModel):
    page: int
    page_size: int
    total_items: int
    total_pages: int


# Error
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# FAQ Schemas
class FAQBase(BaseModel):
    question: str = Field(..., max_length=500)
    answer: str
    category: str = Field(..., max_length=100)
    tags: List[str] = []
    is_published: bool = False
    sort_order: int = Field(default=0, ge=0)


class FAQCreate(FAQBase):
    pass


class FAQUpdate(BaseModel):
    question: Optional[str] = Field(default=None, max_length=500)
    answer: Optional[str] = None
    category: Optional[str] = Field(default=None, max_length=100)
    tags: Optional[List[str]] = None
    is_published: Optional[bool] = None
    sort_order: Optional[int] = Field(default=None, ge=0)


class FAQResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    question: str
    answer: str
    category: str
    tags: List[str]
    is_published: bool
    view_count: int
    sort_order: int
    created_at: datetime
    updated_at: datetime


class FAQListResponse(BaseModel):
    items: List[FAQResponse]
    pagination: PaginationMeta


# Support Guide Schemas
class SupportGuideBase(BaseModel):
    title: str = Field(..., max_length=200)
    content: str
    category: str = Field(..., max_length=100)
    difficulty: Literal["beginner", "intermediate", "advanced"] = "beginner"
    tags: List[str] = []
    is_published: bool = False
    estimated_time_minutes: Optional[int] = Field(default=None, ge=1)


class SupportGuideCreate(SupportGuideBase):
    pass


class SupportGuideUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=200)
    content: Optional[str] = None
    category: Optional[str] = Field(default=None, max_length=100)
    difficulty: Optional[Literal["beginner", "intermediate", "advanced"]] = None
    tags: Optional[List[str]] = None
    is_published: Optional[bool] = None
    estimated_time_minutes: Optional[int] = Field(default=None, ge=1)


class SupportGuideResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    content: str
    category: str
    difficulty: Literal["beginner", "intermediate", "advanced"]
    tags: List[str]
    is_published: bool
    view_count: int
    estimated_time_minutes: Optional[int]
    created_at: datetime
    updated_at: datetime


class SupportGuideListResponse(BaseModel):
    items: List[SupportGuideResponse]
    pagination: PaginationMeta


# Client Schemas
class ClientResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    created_at: datetime


class ClientListResponse(BaseModel):
    items: List[ClientResponse]
    pagination: PaginationMeta


# Project Schemas
class ProjectBase(BaseModel):
    name: str = Field(..., max_length=200)
    description: Optional[str] = None
    client_id: str
    status: Literal["active", "completed", "archived"] = "active"


class ProjectCreate(ProjectBase):
    pass


class ProjectUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = None
    status: Optional[Literal["active", "completed", "archived"]] = None


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str]
    client_id: str
    client_name: str
    status: Literal["active", "completed", "archived"]
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    items: List[ProjectResponse]
    pagination: PaginationMeta


# Task Schemas
class TaskStatusUpdateRequest(BaseModel):
    status: Literal["Mark as completed", "Completed"]


class TaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    client_id: str
    client_name: str
    project_id: str
    project_name: str
    step_name: str
    task_type: Literal["Review", "Approve", "Input Required"]
    status: Literal["Mark as completed", "Completed"]
    assigned_at: datetime
    completed_at: Optional[datetime]
    created_at: datetime
    updated_at: datetime


class TaskListResponse(BaseModel):
    items: List[TaskResponse]
    pagination: PaginationMeta


# AI Model Schemas
class AIModelResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str]
    is_recommended: bool


class AIModelListResponse(BaseModel):
    items: List[AIModelResponse]


# Agent Schemas
class AgentBase(BaseModel):
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    icon: Optional[str] = Field(default=None, max_length=50)
    instructions: Optional[str] = None
    instruction_template: Optional[Literal["News Digest", "Data Analyst", "Support Agent", "Researcher", "Custom"]] = None
    model_id: Optional[str] = None
    prompt_examples: List[str] = []


class AgentCreate(AgentBase):
    pass


class AgentUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    icon: Optional[str] = Field(default=None, max_length=50)
    instructions: Optional[str] = None
    instruction_template: Optional[Literal["News Digest", "Data Analyst", "Support Agent", "Researcher", "Custom"]] = None
    model_id: Optional[str] = None
    prompt_examples: Optional[List[str]] = None


class AgentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str]
    icon: Optional[str]
    instructions: Optional[str]
    instruction_template: Optional[str]
    model_id: Optional[str]
    model_name: Optional[str]
    prompt_examples: List[str]
    status: Literal["draft", "published", "archived"]
    completion_percentage: int
    created_at: datetime
    updated_at: datetime


class AgentListResponse(BaseModel):
    items: List[AgentResponse]
    pagination: PaginationMeta


# Knowledge File Schemas
class KnowledgeFileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    agent_id: str
    filename: str
    file_type: str
    file_size_bytes: int
    status: Literal["processing", "ready", "failed"]
    created_at: datetime


class KnowledgeFileListResponse(BaseModel):
    items: List[KnowledgeFileResponse]


# Agent Preview Schemas
class AgentPreviewRequest(BaseModel):
    message: str = Field(..., max_length=2000)


class AgentPreviewResponse(BaseModel):
    response: str
    response_time_ms: int


# Chat Schemas
class ChatCreateRequest(BaseModel):
    title: Optional[str] = Field(default=None, max_length=200)
    project_id: Optional[str] = None
    agent_id: Optional[str] = None
    initial_message: Optional[str] = None


class ChatUpdateRequest(BaseModel):
    title: Optional[str] = Field(default=None, max_length=200)
    is_archived: Optional[bool] = None


class ChatMessageItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    role: Literal["user", "assistant"]
    content: str
    response_time_ms: Optional[int]
    feedback: Optional[Literal["positive", "negative"]]
    created_at: datetime


class ChatResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: Optional[str]
    project_id: Optional[str]
    project_name: Optional[str]
    agent_id: Optional[str]
    agent_name: Optional[str]
    is_archived: bool
    message_count: int
    created_at: datetime
    updated_at: datetime


class ChatDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: Optional[str]
    project_id: Optional[str]
    project_name: Optional[str]
    agent_id: Optional[str]
    agent_name: Optional[str]
    is_archived: bool
    messages: List[ChatMessageItem]
    created_at: datetime
    updated_at: datetime


class ChatListResponse(BaseModel):
    items: List[ChatResponse]
    pagination: PaginationMeta


class ChatMessageRequest(BaseModel):
    content: str = Field(..., max_length=4000)


class ChatMessageResponse(BaseModel):
    user_message: ChatMessageItem
    assistant_message: ChatMessageItem


class MessageFeedbackRequest(BaseModel):
    feedback: Literal["positive", "negative"]


class MessageFeedbackResponse(BaseModel):
    message_id: str
    feedback: Literal["positive", "negative"]


# Favorite Schemas
class FavoriteCreateRequest(BaseModel):
    item_type: Literal["project", "chat", "agent"]
    item_id: str


class FavoriteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    item_type: Literal["project", "chat", "agent"]
    item_id: str
    item_name: str
    created_at: datetime


class FavoriteListResponse(BaseModel):
    items: List[FavoriteResponse]
    pagination: PaginationMeta


# Notification Schemas
class NotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    message: str
    type: Literal["task", "agent", "system"]
    is_read: bool
    action_url: Optional[str]
    created_at: datetime


class NotificationListResponse(BaseModel):
    items: List[NotificationResponse]
    pagination: PaginationMeta
    unread_count: int


# Dashboard Schemas
class DashboardStatsResponse(BaseModel):
    pending_tasks: int
    active_projects: int
    published_agents: int
    recent_chats: int


# Marketplace Agent Schemas
class MarketplaceAgentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str]
    category: str
    icon: Optional[str]
    rating: float
    downloads: int
    author: str
    is_installed: bool
    created_at: datetime


class MarketplaceAgentListResponse(BaseModel):
    items: List[MarketplaceAgentResponse]
    pagination: PaginationMeta


# Connector Schemas
class ConnectorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str]
    icon: Optional[str]
    category: str
    is_connected: bool


class ConnectorListResponse(BaseModel):
    items: List[ConnectorResponse]