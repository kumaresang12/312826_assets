"""Pydantic schemas for request/response validation."""
from datetime import datetime
from typing import Optional, List, Any, Literal
from pydantic import BaseModel, ConfigDict, Field


class PaginationMeta(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    page: int
    page_size: int
    total_items: int
    total_pages: int


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# User schemas
class UserUpdateRequest(BaseModel):
    full_name: Optional[str] = Field(None, max_length=255)
    title: Optional[str] = Field(None, max_length=255)
    avatar_url: Optional[str] = None


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    full_name: str
    title: Optional[str] = None
    avatar_url: Optional[str] = None
    created_at: datetime
    updated_at: datetime


# AI Model schemas
class AIModelResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: str
    capabilities: List[str]
    is_recommended: bool
    speed_rating: Literal["fast", "balanced", "slow"]
    quality_rating: Literal["standard", "high", "best"]


# Instruction Template schemas
class InstructionTemplateResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: str
    template_content: str


# File schemas
class FileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    filename: str
    original_filename: str
    file_type: Literal["pdf", "docx", "csv", "txt", "image"]
    mime_type: str
    file_size: int
    agent_id: Optional[str] = None
    project_id: Optional[str] = None
    uploaded_by: str
    created_at: datetime


class FileListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[FileResponse]
    pagination: PaginationMeta


# Agent schemas
class AgentCreateRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    icon: Optional[str] = Field(None, max_length=100)
    instructions: Optional[str] = None
    instruction_template: Optional[Literal["news_digest", "data_analyst", "support_agent", "researcher", "custom"]] = None
    model_id: Optional[str] = None
    prompt_examples: Optional[List[str]] = Field(default_factory=list, max_length=10)
    category: Optional[Literal["research", "data_analysis", "support", "creative", "custom"]] = "custom"


class AgentUpdateRequest(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    icon: Optional[str] = Field(None, max_length=100)
    instructions: Optional[str] = None
    instruction_template: Optional[Literal["news_digest", "data_analyst", "support_agent", "researcher", "custom"]] = None
    model_id: Optional[str] = None
    prompt_examples: Optional[List[str]] = None
    category: Optional[Literal["research", "data_analysis", "support", "creative", "custom"]] = None


class AgentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    icon: Optional[str] = None
    instructions: Optional[str] = None
    instruction_template: Optional[Literal["news_digest", "data_analyst", "support_agent", "researcher", "custom"]] = None
    model_id: Optional[str] = None
    model: Optional[AIModelResponse] = None
    prompt_examples: List[str] = Field(default_factory=list)
    category: Literal["research", "data_analysis", "support", "creative", "custom"]
    status: Literal["draft", "published", "archived"]
    usage_count: int
    created_by: str
    creator: Optional[UserResponse] = None
    knowledge_files: List[FileResponse] = Field(default_factory=list)
    created_at: datetime
    updated_at: datetime


class AgentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AgentResponse]
    pagination: PaginationMeta


class GenerateInstructionsRequest(BaseModel):
    agent_name: str = Field(..., min_length=1, max_length=255)
    agent_description: Optional[str] = Field(None, max_length=2000)
    template: Optional[Literal["news_digest", "data_analyst", "support_agent", "researcher", "custom"]] = None


class ImproveInstructionsRequest(BaseModel):
    current_instructions: str = Field(..., min_length=1)
    agent_name: Optional[str] = Field(None, max_length=255)
    agent_description: Optional[str] = Field(None, max_length=2000)


class GenerateInstructionsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    instructions: str
    sections: Optional[dict[str, str]] = None


class ModelRecommendationRequest(BaseModel):
    instructions: str = Field(..., min_length=1)
    agent_name: Optional[str] = Field(None, max_length=255)
    use_case: Optional[str] = Field(None, max_length=500)


class ModelRecommendationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    recommended_model_id: str
    recommended_model: AIModelResponse
    reasoning: str


# Project schemas
class ProjectCreateRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)


class ProjectUpdateRequest(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    owner_id: str
    agent_count: int = 0
    file_count: int = 0
    chat_count: int = 0
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProjectResponse]
    pagination: PaginationMeta


# Message schemas
class MessageCreateRequest(BaseModel):
    content: str = Field(..., min_length=1)
    attachments: Optional[List[str]] = Field(default_factory=list)


class MessageFeedbackRequest(BaseModel):
    feedback: Literal["positive", "negative"]


class MessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    chat_id: str
    role: Literal["user", "assistant", "system"]
    content: str
    attachments: List[FileResponse] = Field(default_factory=list)
    feedback: Optional[Literal["positive", "negative"]] = None
    response_time_ms: Optional[int] = None
    created_at: datetime


class MessagePairResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    user_message: MessageResponse
    assistant_message: MessageResponse


class MessageListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MessageResponse]
    pagination: PaginationMeta


# Chat schemas
class ChatCreateRequest(BaseModel):
    title: Optional[str] = Field(None, max_length=255)
    agent_id: Optional[str] = None
    project_id: Optional[str] = None
    initial_message: Optional[str] = None


class ChatUpdateRequest(BaseModel):
    title: Optional[str] = Field(None, max_length=255)
    project_id: Optional[str] = None


class ChatResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: Optional[str] = None
    agent_id: Optional[str] = None
    agent: Optional[AgentResponse] = None
    project_id: Optional[str] = None
    is_archived: bool
    message_count: int = 0
    last_message_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class ChatDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: Optional[str] = None
    agent_id: Optional[str] = None
    agent: Optional[AgentResponse] = None
    project_id: Optional[str] = None
    is_archived: bool
    messages: List[MessageResponse] = Field(default_factory=list)
    created_at: datetime
    updated_at: datetime


class ChatListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ChatResponse]
    pagination: PaginationMeta


# Marketplace schemas
class MarketplaceAgentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    icon: Optional[str] = None
    category: Literal["research", "data_analysis", "support", "creative", "custom"]
    model: Optional[AIModelResponse] = None
    creator: UserResponse
    usage_count: int
    favorite_count: int
    is_favorited: bool
    created_at: datetime


class MarketplaceAgentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MarketplaceAgentResponse]
    pagination: PaginationMeta


class MarketplaceAgentDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    icon: Optional[str] = None
    instructions: Optional[str] = None
    category: Literal["research", "data_analysis", "support", "creative", "custom"]
    model: Optional[AIModelResponse] = None
    prompt_examples: List[str] = Field(default_factory=list)
    creator: UserResponse
    usage_count: int
    favorite_count: int
    is_favorited: bool
    created_at: datetime


# Favorite schemas
class FavoriteCreateRequest(BaseModel):
    item_type: Literal["agent", "project"]
    item_id: str


class FavoriteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    item_type: Literal["agent", "project"]
    item_id: str
    agent: Optional[AgentResponse] = None
    project: Optional[ProjectResponse] = None
    created_at: datetime


class FavoriteListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[FavoriteResponse]
    pagination: PaginationMeta


# Connector schemas
class ConnectorCreateRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    type: Literal["database", "api", "file_storage", "communication"]
    description: Optional[str] = Field(None, max_length=1000)
    configuration: dict[str, Any]


class ConnectorUpdateRequest(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=1000)
    configuration: Optional[dict[str, Any]] = None
    status: Optional[Literal["active", "inactive"]] = None


class ConnectorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    type: Literal["database", "api", "file_storage", "communication"]
    description: Optional[str] = None
    status: Literal["active", "inactive", "error"]
    configuration: dict[str, Any]
    last_tested_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class ConnectorListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ConnectorResponse]
    pagination: PaginationMeta


class ConnectorTestResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    success: bool
    message: str
    tested_at: datetime


# Notification schemas
class NotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    message: str
    type: Literal["info", "success", "warning", "error"]
    is_read: bool
    action_url: Optional[str] = None
    created_at: datetime


class NotificationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[NotificationResponse]
    pagination: PaginationMeta
    unread_count: int


# Worklist schemas
class WorklistItemCreateRequest(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    priority: Optional[Literal["high", "medium", "low"]] = "medium"
    due_date: Optional[datetime] = None
    agent_id: Optional[str] = None
    project_id: Optional[str] = None


class WorklistItemUpdateRequest(BaseModel):
    title: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    priority: Optional[Literal["high", "medium", "low"]] = None
    status: Optional[Literal["pending", "in_progress", "completed", "cancelled"]] = None
    due_date: Optional[datetime] = None


class WorklistItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    description: Optional[str] = None
    priority: Literal["high", "medium", "low"]
    status: Literal["pending", "in_progress", "completed", "cancelled"]
    due_date: Optional[datetime] = None
    is_overdue: bool
    agent_id: Optional[str] = None
    project_id: Optional[str] = None
    owner_id: str
    created_at: datetime
    updated_at: datetime


class WorklistItemListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[WorklistItemResponse]
    pagination: PaginationMeta


# Dashboard schemas
class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_agents: int
    published_agents: int
    total_projects: int
    total_chats: int
    total_messages: int
    pending_tasks: int
    recent_activity: List[dict[str, Any]]