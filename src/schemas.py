"""Pydantic schemas for request/response validation."""
from datetime import datetime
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


# Client Schemas
class ClientResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    created_at: Optional[datetime] = None


class ClientListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ClientResponse]
    pagination: PaginationMeta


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
    status: Optional[Literal["active", "completed", "archived"]] = None


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    client_id: str
    client_name: Optional[str] = None
    status: Literal["active", "completed", "archived"]
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProjectResponse]
    pagination: PaginationMeta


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
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


class TaskListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TaskResponse]
    pagination: PaginationMeta


class TaskStatusUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Literal["Mark as completed", "Completed"]


# Agent Schemas
class AgentBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    icon: Optional[str] = Field(None, max_length=100)
    category: Optional[Literal["Research", "Data Analysis", "Support", "Creative", "Custom"]] = None
    instructions: Optional[str] = None
    instruction_template: Optional[Literal["News Digest", "Data Analyst", "Support Agent", "Researcher", "Custom"]] = None
    model: str = Field(default="GPT-5.4", max_length=100)
    prompt_examples: Optional[List[str]] = None


class AgentCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    icon: Optional[str] = Field(None, max_length=100)
    category: Optional[Literal["Research", "Data Analysis", "Support", "Creative", "Custom"]] = None
    instructions: Optional[str] = None
    instruction_template: Optional[Literal["News Digest", "Data Analyst", "Support Agent", "Researcher", "Custom"]] = None
    model: str = Field(default="GPT-5.4", max_length=100)
    prompt_examples: Optional[List[str]] = None


class AgentUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    icon: Optional[str] = Field(None, max_length=100)
    category: Optional[Literal["Research", "Data Analysis", "Support", "Creative", "Custom"]] = None
    instructions: Optional[str] = None
    instruction_template: Optional[Literal["News Digest", "Data Analyst", "Support Agent", "Researcher", "Custom"]] = None
    model: Optional[str] = Field(None, max_length=100)
    prompt_examples: Optional[List[str]] = None
    status: Optional[Literal["draft", "published", "archived"]] = None


class AgentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    icon: Optional[str] = None
    category: Optional[Literal["Research", "Data Analysis", "Support", "Creative", "Custom"]] = None
    instructions: Optional[str] = None
    instruction_template: Optional[Literal["News Digest", "Data Analyst", "Support Agent", "Researcher", "Custom"]] = None
    model: str
    model_description: Optional[str] = None
    prompt_examples: Optional[List[str]] = None
    status: Literal["draft", "published", "archived"]
    rating: Optional[float] = None
    usage_count: int = 0
    knowledge_files_count: int = 0
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


class AgentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AgentResponse]
    pagination: PaginationMeta


# Knowledge File Schemas
class KnowledgeFileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    agent_id: str
    filename: str
    file_type: Literal["PDF", "DOCX", "CSV", "TXT"]
    file_size: int
    created_at: Optional[datetime] = None


class KnowledgeFileListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[KnowledgeFileResponse]


# Chat Message Schemas
class ChatMessageRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    message: str = Field(..., min_length=1, max_length=10000)
    chat_id: Optional[str] = None


class ChatMessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    chat_id: Optional[str] = None
    role: Literal["user", "assistant"]
    content: str
    response_time_ms: Optional[int] = None
    created_at: datetime


# Generate Instructions Schemas
class GenerateInstructionsRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    template: Literal["News Digest", "Data Analyst", "Support Agent", "Researcher", "Custom"]
    current_instructions: Optional[str] = None
    action: Literal["generate", "improve"] = "generate"


class GenerateInstructionsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    instructions: str


# AI Model Schemas
class AIModelResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: str
    is_recommended: Optional[bool] = False
    capabilities: Optional[List[str]] = None


class AIModelListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AIModelResponse]


# Chat Schemas
class ChatResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    project_id: Optional[str] = None
    agent_id: Optional[str] = None
    is_archived: Optional[bool] = False
    message_count: Optional[int] = 0
    created_at: datetime
    updated_at: Optional[datetime] = None


class ChatListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ChatResponse]
    pagination: PaginationMeta


class ChatDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    project_id: Optional[str] = None
    agent_id: Optional[str] = None
    is_archived: Optional[bool] = False
    messages: List[ChatMessageResponse]
    created_at: datetime
    updated_at: Optional[datetime] = None


class ChatCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(None, max_length=255)
    project_id: Optional[str] = None
    agent_id: Optional[str] = None
    initial_message: Optional[str] = Field(None, max_length=10000)


# Favorite Schemas
class FavoriteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    item_type: Literal["agent", "chat", "project"]
    item_id: str
    item_name: str
    created_at: datetime


class FavoriteListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[FavoriteResponse]
    pagination: PaginationMeta


class FavoriteCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    item_type: Literal["agent", "chat", "project"]
    item_id: str


# Notification Schemas
class NotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    type: Literal["task_assigned", "agent_published", "chat_message", "system"]
    title: str
    message: Optional[str] = None
    is_read: bool = False
    link: Optional[str] = None
    created_at: datetime


class NotificationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[NotificationResponse]
    pagination: PaginationMeta
    unread_count: int


# Dashboard Stats Schemas
class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_agents: int
    published_agents: Optional[int] = 0
    total_projects: int
    active_projects: Optional[int] = 0
    pending_tasks: int
    recent_chats: int


# Connector Schemas
class ConnectorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    type: Literal["database", "api", "file", "cloud"]
    description: Optional[str] = None
    icon: Optional[str] = None


class ConnectorListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ConnectorResponse]


# User Profile Schemas
class UserProfileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    role: str
    avatar_url: Optional[str] = None