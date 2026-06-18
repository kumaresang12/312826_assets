from datetime import datetime
from typing import Optional, List, Any, Literal
from pydantic import BaseModel, Field, ConfigDict


# Pagination
class PaginationMeta(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    page: int = Field(ge=1)
    page_size: int = Field(ge=1)
    total_items: int = Field(ge=0)
    total_pages: int = Field(ge=0)


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# User
class UserProfileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    role: str
    avatar_url: Optional[str] = None


# Notification
class NotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    message: str
    type: Literal["info", "warning", "success", "error"]
    is_read: bool
    link: Optional[str] = None
    created_at: datetime


class NotificationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[NotificationResponse]
    pagination: PaginationMeta


# Client
class ClientResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    created_at: datetime


class ClientListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ClientResponse]


# Task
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
    created_at: datetime
    updated_at: datetime


class TaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskResponse]
    pagination: PaginationMeta


class TaskStatusUpdateRequest(BaseModel):
    status: Literal["Mark as completed", "Completed"]


# Project
class ProjectBase(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    client_id: Optional[str] = None


class ProjectCreateRequest(ProjectBase):
    pass


class ProjectUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    client_id: Optional[str] = None
    status: Optional[Literal["active", "archived", "completed"]] = None


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    client_id: Optional[str] = None
    client_name: Optional[str] = None
    status: Literal["active", "archived", "completed"]
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProjectResponse]
    pagination: PaginationMeta


# Chat
class ChatResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    project_id: Optional[str] = None
    agent_id: Optional[str] = None
    last_message_preview: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ChatListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ChatResponse]
    pagination: PaginationMeta


class ChatCreateRequest(BaseModel):
    title: Optional[str] = Field(default=None, max_length=200)
    project_id: Optional[str] = None
    agent_id: Optional[str] = None
    initial_message: Optional[str] = Field(default=None, max_length=4000)


# Message
class MessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    chat_id: str
    role: Literal["user", "assistant"]
    content: str
    feedback: Optional[Literal["positive", "negative"]] = None
    response_time_ms: Optional[int] = None
    created_at: datetime


class ChatDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    project_id: Optional[str] = None
    agent_id: Optional[str] = None
    messages: List[MessageResponse]
    created_at: datetime
    updated_at: datetime


class MessageCreateRequest(BaseModel):
    content: str = Field(min_length=1, max_length=4000)


class MessageFeedbackRequest(BaseModel):
    feedback: Literal["positive", "negative"]


# Agent
class AgentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    icon: Optional[str] = None
    instructions: Optional[str] = None
    instruction_template: Optional[Literal["News Digest", "Data Analyst", "Support Agent", "Researcher", "Custom"]] = None
    model_id: Optional[str] = None
    model_name: Optional[str] = None
    prompt_examples: List[str] = []
    status: Literal["draft", "published", "archived"]
    category: Optional[Literal["Research", "Data Analysis", "Support", "Creative", "Custom"]] = None
    usage_count: int = 0
    current_step: int = 1
    created_by_id: str
    created_at: datetime
    updated_at: datetime


class AgentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AgentResponse]
    pagination: PaginationMeta


class AgentCreateRequest(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    icon: Optional[str] = Field(default=None, max_length=100)
    category: Optional[Literal["Research", "Data Analysis", "Support", "Creative", "Custom"]] = None


class AgentUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    icon: Optional[str] = Field(default=None, max_length=100)
    instructions: Optional[str] = None
    instruction_template: Optional[Literal["News Digest", "Data Analyst", "Support Agent", "Researcher", "Custom"]] = None
    model_id: Optional[str] = Field(default=None, max_length=100)
    prompt_examples: Optional[List[str]] = None
    category: Optional[Literal["Research", "Data Analysis", "Support", "Creative", "Custom"]] = None
    current_step: Optional[int] = Field(default=None, ge=1, le=6)


class AgentPreviewRequest(BaseModel):
    message: str = Field(min_length=1, max_length=4000)


class AgentPreviewResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    user_message: str
    assistant_response: str
    response_time_ms: int


# Knowledge File
class KnowledgeFileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    agent_id: str
    filename: str
    file_type: Literal["PDF", "DOCX", "CSV", "TXT"]
    file_size_bytes: int
    status: Literal["processing", "ready", "failed"]
    created_at: datetime


class KnowledgeFileListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[KnowledgeFileResponse]


# Instruction Generation
class InstructionGenerateRequest(BaseModel):
    template: Literal["News Digest", "Data Analyst", "Support Agent", "Researcher", "Custom"]
    agent_name: Optional[str] = Field(default=None, max_length=200)
    agent_description: Optional[str] = Field(default=None, max_length=1000)


class InstructionImproveRequest(BaseModel):
    current_instructions: str = Field(min_length=1)


class InstructionGenerateResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    instructions: str


# Model
class ModelResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: str
    is_recommended: bool = False
    capabilities: List[str] = []


class ModelListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ModelResponse]


class ModelRecommendRequest(BaseModel):
    instructions: str = Field(min_length=1)


class ModelRecommendResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    recommended_model_id: str
    reason: str


# Favorite
class FavoriteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    item_type: Literal["agent", "project", "chat"]
    item_id: str
    item_name: str
    item_description: Optional[str] = None
    created_at: datetime


class FavoriteListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[FavoriteResponse]
    pagination: PaginationMeta


class FavoriteCreateRequest(BaseModel):
    item_type: Literal["agent", "project", "chat"]
    item_id: str


# Dashboard
class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_projects: int = 0
    active_projects: int = 0
    pending_tasks: int = 0
    completed_tasks_today: int = 0
    total_agents: int = 0
    published_agents: int = 0
    total_chats: int = 0
    chats_today: int = 0


# Connector
class ConnectorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: str
    icon: str
    is_available: bool = True


class ConnectorListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ConnectorResponse]


# Archive
class ArchiveResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    item_type: Literal["project", "chat", "agent"]
    item_id: str
    item_name: str
    archived_at: datetime


class ArchiveListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ArchiveResponse]
    pagination: PaginationMeta