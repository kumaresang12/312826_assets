from datetime import datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Pagination
class PaginationMeta(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    page: int
    page_size: int
    total_items: int
    total_pages: int


# Client Schemas
class ClientResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    created_at: Optional[datetime] = None


class ClientListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ClientResponse]


# Task Schemas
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
    completed_at: Optional[datetime] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


class TaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskResponse]
    pagination: PaginationMeta


class TaskStatusUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Literal["Mark as completed", "Completed"]


# Project Schemas
class ProjectBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)


class ProjectCreateRequest(ProjectBase):
    client_id: str


class ProjectUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    status: Optional[Literal["Active", "Completed", "On Hold", "Archived"]] = None


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    client_id: str
    client_name: str
    status: Literal["Active", "Completed", "On Hold", "Archived"]
    task_count: Optional[int] = 0
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProjectResponse]
    pagination: PaginationMeta


# Agent Schemas
class AgentBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    icon: Optional[str] = Field(None, max_length=100)
    category: Optional[Literal["Research", "Data Analysis", "Support", "Creative", "Custom"]] = "Custom"
    instructions: Optional[str] = None
    instruction_template: Optional[Literal["News Digest", "Data Analyst", "Support Agent", "Researcher", "Custom"]] = None
    model: Literal["GPT-5.4", "GPT-5.3", "GPT-40", "Claude Sonnet"]
    prompt_examples: Optional[List[str]] = Field(default_factory=list)


class AgentCreateRequest(AgentBase):
    pass


class AgentUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    icon: Optional[str] = Field(None, max_length=100)
    category: Optional[Literal["Research", "Data Analysis", "Support", "Creative", "Custom"]] = None
    instructions: Optional[str] = None
    instruction_template: Optional[Literal["News Digest", "Data Analyst", "Support Agent", "Researcher", "Custom"]] = None
    model: Optional[Literal["GPT-5.4", "GPT-5.3", "GPT-40", "Claude Sonnet"]] = None
    prompt_examples: Optional[List[str]] = None


class AgentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    icon: Optional[str] = None
    category: Optional[Literal["Research", "Data Analysis", "Support", "Creative", "Custom"]] = None
    instructions: Optional[str] = None
    instruction_template: Optional[Literal["News Digest", "Data Analyst", "Support Agent", "Researcher", "Custom"]] = None
    model: Literal["GPT-5.4", "GPT-5.3", "GPT-40", "Claude Sonnet"]
    prompt_examples: Optional[List[str]] = None
    status: Literal["Draft", "Published", "Archived"]
    usage_count: Optional[int] = 0
    knowledge_file_count: Optional[int] = 0
    created_by_id: Optional[str] = None
    created_by_name: Optional[str] = None
    published_at: Optional[datetime] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


class AgentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AgentResponse]
    pagination: PaginationMeta


class AgentPreviewRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    message: str = Field(..., min_length=1, max_length=4000)


class AgentPreviewResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    response: str
    response_time_ms: int


# Knowledge File Schemas
class KnowledgeFileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    agent_id: str
    filename: str
    file_type: Literal["PDF", "DOCX", "CSV", "TXT"]
    file_size_bytes: int
    status: Literal["Processing", "Ready", "Failed"]
    uploaded_at: Optional[datetime] = None


class KnowledgeFileListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[KnowledgeFileResponse]


# Chat Schemas
class ChatResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    agent_id: Optional[str] = None
    agent_name: Optional[str] = None
    project_id: Optional[str] = None
    project_name: Optional[str] = None
    is_archived: bool
    last_message_at: Optional[datetime] = None
    created_at: Optional[datetime] = None


class ChatListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ChatResponse]
    pagination: PaginationMeta


class ChatCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(None, max_length=255)
    agent_id: Optional[str] = None
    project_id: Optional[str] = None
    initial_message: Optional[str] = Field(None, max_length=4000)


class ChatMessageItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    role: Literal["user", "assistant"]
    content: str
    response_time_ms: Optional[int] = None
    feedback: Optional[Literal["thumbs_up", "thumbs_down"]] = None
    created_at: datetime


class ChatDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    agent_id: Optional[str] = None
    agent_name: Optional[str] = None
    project_id: Optional[str] = None
    project_name: Optional[str] = None
    is_archived: Optional[bool] = False
    messages: List[ChatMessageItem]
    created_at: Optional[datetime] = None


class ChatMessageRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    content: str = Field(..., min_length=1, max_length=4000)


class ChatMessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    user_message: ChatMessageItem
    assistant_message: ChatMessageItem


class MessageFeedbackRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    feedback: Literal["thumbs_up", "thumbs_down"]


class MessageFeedbackResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    message_id: str
    feedback: Literal["thumbs_up", "thumbs_down"]


# Favorite Schemas
class FavoriteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    item_type: Literal["agent", "project"]
    item_id: str
    item_name: str
    item_description: Optional[str] = None
    created_at: Optional[datetime] = None


class FavoriteListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[FavoriteResponse]
    pagination: PaginationMeta


class FavoriteCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    item_type: Literal["agent", "project"]
    item_id: str


# Notification Schemas
class NotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    type: Literal["task_assigned", "agent_published", "project_update", "system"]
    title: str
    message: str
    is_read: bool
    link_url: Optional[str] = None
    created_at: Optional[datetime] = None


class NotificationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[NotificationResponse]
    pagination: PaginationMeta
    unread_count: int


# Connector Schemas
class ConnectorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    type: Literal["database", "api", "file", "cloud_storage"]
    icon: Optional[str] = None
    is_available: bool


class ConnectorListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ConnectorResponse]


# AI Model Schemas
class AIModelResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: str
    is_recommended: bool
    capabilities: Optional[List[str]] = None


class AIModelListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AIModelResponse]


# Instruction Template Schemas
class InstructionTemplateResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    content: str


class InstructionTemplateListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[InstructionTemplateResponse]


class GenerateInstructionsRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    agent_name: str = Field(..., max_length=255)
    agent_description: str = Field(..., max_length=2000)


class ImproveInstructionsRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    current_instructions: str = Field(..., min_length=10)


class GenerateInstructionsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    instructions: str


# Dashboard Schemas
class ActivityItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    type: Literal["task", "project", "agent", "chat"]
    description: str
    link_url: Optional[str] = None
    timestamp: datetime


class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    pending_tasks: int
    active_projects: int
    published_agents: int
    total_chats: int
    recent_activity: Optional[List[ActivityItem]] = None


# Global Search Schemas
class SearchResultItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    type: Literal["agent", "project", "chat", "task"]
    id: str
    title: str
    subtitle: Optional[str] = None
    url: str


class GlobalSearchResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    results: List[SearchResultItem]