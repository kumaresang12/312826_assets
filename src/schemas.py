"""Pydantic schemas for request/response validation."""
from datetime import datetime, date
from typing import Optional, List, Any, Literal
from pydantic import BaseModel, ConfigDict, Field


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Pagination
class PaginationMeta(BaseModel):
    page: int
    page_size: int
    total_items: int
    total_pages: int


# Agent Schemas
class AgentBase(BaseModel):
    name: str = Field(max_length=255)
    description: str
    short_description: Optional[str] = Field(default=None, max_length=500)
    category_id: str
    icon_url: Optional[str] = None
    capabilities: Optional[List[str]] = None
    tags: Optional[List[str]] = None


class AgentCreateRequest(AgentBase):
    pass


class AgentUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, max_length=255)
    description: Optional[str] = None
    short_description: Optional[str] = Field(default=None, max_length=500)
    category_id: Optional[str] = None
    icon_url: Optional[str] = None
    status: Optional[Literal["active", "inactive", "pending"]] = None
    is_featured: Optional[bool] = None
    capabilities: Optional[List[str]] = None
    tags: Optional[List[str]] = None


class AgentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: str
    short_description: Optional[str] = None
    category_id: str
    category_name: Optional[str] = None
    icon_url: Optional[str] = None
    status: Literal["active", "inactive", "pending"]
    is_featured: bool
    rating: float
    usage_count: int
    creator_id: str
    creator_name: Optional[str] = None
    capabilities: Optional[List[str]] = None
    tags: Optional[List[str]] = None
    created_at: datetime
    updated_at: datetime


class AgentListResponse(BaseModel):
    items: List[AgentResponse]
    pagination: PaginationMeta


# Category Schemas
class CategoryBase(BaseModel):
    name: str = Field(max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    icon: Optional[str] = Field(default=None, max_length=50)


class CategoryCreateRequest(CategoryBase):
    pass


class CategoryUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    icon: Optional[str] = Field(default=None, max_length=50)


class CategoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    icon: Optional[str] = None
    agent_count: int = 0
    created_at: datetime
    updated_at: datetime


class CategoryListResponse(BaseModel):
    items: List[CategoryResponse]


# User Schemas
class UserUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, max_length=255)
    title: Optional[str] = Field(default=None, max_length=255)
    avatar_url: Optional[str] = None


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    title: Optional[str] = None
    avatar_url: Optional[str] = None
    created_at: datetime
    updated_at: datetime


# Project Schemas
class ProjectBase(BaseModel):
    name: str = Field(max_length=255)
    description: Optional[str] = None


class ProjectCreateRequest(ProjectBase):
    pass


class ProjectUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, max_length=255)
    description: Optional[str] = None


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    owner_id: str
    chat_count: int = 0
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    items: List[ProjectResponse]
    pagination: PaginationMeta


# Chat Schemas
class ChatCreateRequest(BaseModel):
    title: Optional[str] = Field(default=None, max_length=255)
    project_id: Optional[str] = None
    initial_message: Optional[str] = None


class ChatResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    project_id: Optional[str] = None
    project_name: Optional[str] = None
    user_id: str
    is_archived: bool
    last_message_at: Optional[datetime] = None
    message_count: int = 0
    created_at: datetime
    updated_at: datetime


class ChatListResponse(BaseModel):
    items: List[ChatResponse]
    pagination: PaginationMeta


class ChatArchiveRequest(BaseModel):
    is_archived: bool


# Message Schemas
class MessageCreateRequest(BaseModel):
    content: str
    file_ids: Optional[List[str]] = None


class MessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    chat_id: str
    role: Literal["user", "assistant"]
    content: str
    created_at: datetime


# Favorite Schemas
class FavoriteCreateRequest(BaseModel):
    agent_id: str


class FavoriteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    agent_id: str
    agent: Optional[AgentResponse] = None
    created_at: datetime


class FavoriteListResponse(BaseModel):
    items: List[FavoriteResponse]
    pagination: PaginationMeta


# Notification Schemas
class NotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    title: str
    message: str
    type: Literal["info", "success", "warning", "error"]
    is_read: bool
    link: Optional[str] = None
    created_at: datetime


class NotificationListResponse(BaseModel):
    items: List[NotificationResponse]
    pagination: PaginationMeta
    unread_count: int


# Connector Schemas
class ConnectorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    type: Literal["data_source", "api", "file_storage", "database"]
    icon_url: Optional[str] = None
    is_available: bool
    configuration_schema: Optional[dict[str, Any]] = None
    created_at: datetime


class ConnectorListResponse(BaseModel):
    items: List[ConnectorResponse]


# Worklist Item Schemas
class WorklistItemBase(BaseModel):
    title: str = Field(max_length=255)
    description: Optional[str] = None
    status: Optional[Literal["pending", "in_progress", "completed", "blocked"]] = "pending"
    priority: Optional[Literal["high", "medium", "low"]] = "medium"
    due_date: Optional[date] = None
    project_id: Optional[str] = None


class WorklistItemCreateRequest(WorklistItemBase):
    pass


class WorklistItemUpdateRequest(BaseModel):
    title: Optional[str] = Field(default=None, max_length=255)
    description: Optional[str] = None
    status: Optional[Literal["pending", "in_progress", "completed", "blocked"]] = None
    priority: Optional[Literal["high", "medium", "low"]] = None
    due_date: Optional[date] = None
    project_id: Optional[str] = None


class WorklistItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    description: Optional[str] = None
    status: Literal["pending", "in_progress", "completed", "blocked"]
    priority: Literal["high", "medium", "low"]
    due_date: Optional[date] = None
    project_id: Optional[str] = None
    project_name: Optional[str] = None
    assigned_to_id: str
    created_at: datetime
    updated_at: datetime


class WorklistItemListResponse(BaseModel):
    items: List[WorklistItemResponse]
    pagination: PaginationMeta


# Dashboard Stats
class DashboardStatsResponse(BaseModel):
    total_projects: int
    total_chats: int
    total_agents_used: int
    pending_worklist_items: int
    recent_chats: List[ChatResponse]
    favorite_agents: List[AgentResponse]


# File Upload
class FileUploadResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    filename: str
    file_size: int
    mime_type: str
    url: str
    created_at: datetime


# Agent Draft Schemas
class AgentDraftCreateRequest(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)


class AgentIdentityData(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    icon_id: Optional[str] = None


class AgentInstructionsData(BaseModel):
    template_id: Optional[str] = None
    template_name: Optional[str] = None
    content: Optional[str] = None
    purpose: Optional[str] = Field(default=None, max_length=1000)
    responsibilities: Optional[str] = None
    behavior_guidelines: Optional[str] = None


class AgentDraftResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal["in_progress", "completed", "abandoned"]
    current_step: int
    completion_percentage: int
    identity: Optional[AgentIdentityData] = None
    instructions: Optional[AgentInstructionsData] = None
    knowledge_file_count: int = 0
    created_at: datetime
    updated_at: datetime


class AgentDraftListResponse(BaseModel):
    items: List[AgentDraftResponse]
    pagination: PaginationMeta


class AgentIdentityUpdateRequest(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    icon_id: Optional[str] = None


class AgentInstructionsUpdateRequest(BaseModel):
    template_id: Optional[str] = None
    content: str = Field(min_length=1)
    purpose: Optional[str] = Field(default=None, max_length=1000)
    responsibilities: Optional[str] = None
    behavior_guidelines: Optional[str] = None


class GenerateInstructionsRequest(BaseModel):
    template_id: str
    context: Optional[str] = Field(default=None, max_length=2000)


class ImproveInstructionsRequest(BaseModel):
    current_instructions: str = Field(min_length=1)
    improvement_focus: Optional[Literal["clarity", "completeness", "specificity", "all"]] = "all"


class GeneratedInstructionsResponse(BaseModel):
    content: str
    purpose: Optional[str] = None
    responsibilities: Optional[str] = None
    behavior_guidelines: Optional[str] = None


# Knowledge File Schemas
class KnowledgeFileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    filename: str
    file_type: Literal["pdf", "docx", "csv", "txt"]
    file_size: int
    status: Literal["uploading", "processing", "ready", "failed"]
    error_message: Optional[str] = None
    created_at: datetime


class KnowledgeFileListResponse(BaseModel):
    items: List[KnowledgeFileResponse]
    total_size: int


# Draft Progress
class StepStatus(BaseModel):
    step_number: int
    name: Literal["Identity", "Instructions", "Intelligence", "Knowledge", "Test & Preview", "Publish"]
    status: Literal["not_started", "in_progress", "completed"]
    is_current: Optional[bool] = None


class DraftProgressResponse(BaseModel):
    draft_id: str
    current_step: int
    completion_percentage: int
    steps: List[StepStatus]


# Instruction Template Schemas
class InstructionTemplateResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: str
    content: str
    purpose_template: Optional[str] = None
    responsibilities_template: Optional[str] = None
    behavior_guidelines_template: Optional[str] = None
    icon: Optional[str] = None


class InstructionTemplateListResponse(BaseModel):
    items: List[InstructionTemplateResponse]


# Agent Icon Schemas
class AgentIconResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    url: str
    category: Optional[str] = None


class AgentIconListResponse(BaseModel):
    items: List[AgentIconResponse]