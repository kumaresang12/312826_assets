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
class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    role: str
    avatar_url: Optional[str] = None
    created_at: datetime
    updated_at: datetime


# Project schemas
class ProjectCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)


class ProjectUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    status: Optional[Literal["active", "archived", "completed"]] = None


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    status: Literal["active", "archived", "completed"]
    chat_count: int
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProjectResponse]
    pagination: PaginationMeta


# Chat schemas
class ChatCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(None, max_length=255)
    project_id: Optional[str] = None
    agent_id: Optional[str] = None
    initial_message: Optional[str] = Field(None, max_length=10000)


class ChatUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(None, max_length=255)
    project_id: Optional[str] = None
    is_archived: Optional[bool] = None


class ChatResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    project_id: Optional[str] = None
    project_name: Optional[str] = None
    agent_id: Optional[str] = None
    agent_name: Optional[str] = None
    is_archived: bool
    message_count: int
    created_at: datetime
    updated_at: datetime


class MessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    chat_id: str
    role: Literal["user", "assistant", "system"]
    content: str
    feedback: Optional[Literal["positive", "negative", "none"]] = None
    response_time_seconds: Optional[float] = None
    created_at: datetime


class ChatDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    project_id: Optional[str] = None
    project_name: Optional[str] = None
    agent_id: Optional[str] = None
    agent_name: Optional[str] = None
    is_archived: bool
    messages: List[MessageResponse]
    created_at: datetime
    updated_at: datetime


class ChatListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ChatResponse]
    pagination: PaginationMeta


# Message schemas
class MessageCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    content: str = Field(..., min_length=1, max_length=10000)
    agent_id: Optional[str] = None
    model_id: Optional[str] = None
    attachments: Optional[List[str]] = None


class MessagePairResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    user_message: MessageResponse
    assistant_message: MessageResponse


class MessageFeedbackUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    feedback: Literal["positive", "negative", "none"]


# Agent schemas
class AgentCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    icon: Optional[str] = Field(None, max_length=100)
    instructions: Optional[str] = Field(None, max_length=50000)
    instruction_template_id: Optional[str] = None
    model_id: Optional[str] = None
    prompt_examples: Optional[List[str]] = None


class AgentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    icon: Optional[str] = Field(None, max_length=100)
    instructions: Optional[str] = Field(None, max_length=50000)
    instruction_template_id: Optional[str] = None
    model_id: Optional[str] = None
    prompt_examples: Optional[List[str]] = None
    current_step: Optional[int] = Field(None, ge=1, le=6)


class AgentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    icon: Optional[str] = None
    instructions: Optional[str] = None
    instruction_template_id: Optional[str] = None
    instruction_template_name: Optional[str] = None
    model_id: Optional[str] = None
    model_name: Optional[str] = None
    prompt_examples: List[str]
    status: Literal["draft", "published", "archived"]
    current_step: int
    completion_percentage: int
    knowledge_file_count: int
    created_at: datetime
    updated_at: datetime


class AgentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AgentResponse]
    pagination: PaginationMeta


class AgentPreviewRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    message: str = Field(..., min_length=1, max_length=10000)


class AgentPreviewResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    response: str
    response_time_seconds: float


# Instruction schemas
class GenerateInstructionsRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    template_id: str
    agent_name: Optional[str] = Field(None, max_length=255)
    agent_description: Optional[str] = Field(None, max_length=2000)


class ImproveInstructionsRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    instructions: str = Field(..., min_length=1, max_length=50000)


class GenerateInstructionsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    instructions: str


class InstructionTemplateResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    template_content: str
    category: Literal["news_digest", "data_analyst", "support_agent", "researcher", "custom"]


# AI Model schemas
class AIModelResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: str
    is_recommended: bool
    capabilities: List[str]
    speed_rating: Literal["fast", "balanced", "slow"]
    quality_rating: Literal["good", "great", "excellent"]


class ModelRecommendationRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    instructions: str = Field(..., max_length=50000)


class ModelRecommendationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    recommended_model_id: str
    reason: str


# Knowledge File schemas
class KnowledgeFileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    agent_id: str
    filename: str
    file_type: Literal["pdf", "docx", "csv", "txt"]
    file_size_bytes: int
    status: Literal["uploading", "processing", "ready", "failed"]
    created_at: datetime


class KnowledgeFileListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[KnowledgeFileResponse]
    pagination: PaginationMeta


# Favorite schemas
class FavoriteCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    entity_type: Literal["agent", "chat", "project"]
    entity_id: str


class FavoriteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    entity_type: Literal["agent", "chat", "project"]
    entity_id: str
    entity_name: str
    created_at: datetime


class FavoriteListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[FavoriteResponse]
    pagination: PaginationMeta


# Marketplace schemas
class MarketplaceAgentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: str
    icon: Optional[str] = None
    category: Literal["research", "data_analysis", "support", "creative", "automation"]
    author: str
    install_count: int
    rating: float
    is_installed: bool
    created_at: datetime


class MarketplaceAgentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MarketplaceAgentResponse]
    pagination: PaginationMeta


# Worklist schemas
class WorklistItemCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    priority: Literal["low", "medium", "high", "urgent"] = "medium"
    due_date: Optional[datetime] = None
    project_id: Optional[str] = None


class WorklistItemUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    priority: Optional[Literal["low", "medium", "high", "urgent"]] = None
    status: Optional[Literal["pending", "in_progress", "completed", "cancelled"]] = None
    due_date: Optional[datetime] = None


class WorklistItemStatusUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Literal["pending", "in_progress", "completed", "cancelled"]


class WorklistItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    description: Optional[str] = None
    priority: Literal["low", "medium", "high", "urgent"]
    status: Literal["pending", "in_progress", "completed", "cancelled"]
    due_date: Optional[datetime] = None
    is_overdue: bool
    project_id: Optional[str] = None
    project_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class WorklistItemListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[WorklistItemResponse]
    pagination: PaginationMeta


# Notification schemas
class NotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    type: Literal["agent_published", "chat_message", "worklist_due", "system"]
    title: str
    message: str
    is_read: bool
    entity_type: Optional[str] = None
    entity_id: Optional[str] = None
    created_at: datetime


class NotificationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[NotificationResponse]
    pagination: PaginationMeta


# Connector schemas
class ConnectorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: str
    icon: Optional[str] = None
    category: Literal["data", "communication", "storage", "api"]
    is_connected: bool
    connected_at: Optional[datetime] = None


class ConnectorConnectRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    config: Optional[dict[str, Any]] = None


# Dashboard schemas
class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_agents: int
    published_agents: int
    total_chats: int
    total_projects: int
    pending_worklist_items: int
    recent_chats: List[ChatResponse]


# Search schemas
class GlobalSearchResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    agents: List[AgentResponse]
    chats: List[ChatResponse]
    projects: List[ProjectResponse]