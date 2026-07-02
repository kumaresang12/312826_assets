from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime, date


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# User Schemas
class UserBase(BaseModel):
    name: str = Field(..., max_length=255)
    email: str = Field(..., max_length=255)
    role: str = Field(..., max_length=100)
    avatar_url: Optional[str] = Field(None, max_length=500)


class UserCreate(UserBase):
    pass


class UserUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=255)
    role: Optional[str] = Field(None, max_length=100)
    avatar_url: Optional[str] = Field(None, max_length=500)


class UserResponse(UserBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime


# Intelligence Model Schemas
class IntelligenceModelBase(BaseModel):
    model_name: str = Field(..., max_length=100)
    description: str = Field(..., max_length=500)
    capability_level: Literal["basic", "standard", "advanced", "premium"]
    is_recommended: bool = False
    optimization_type: Literal["reasoning", "speed", "creative", "balanced"]


class IntelligenceModelResponse(IntelligenceModelBase):
    model_config = ConfigDict(from_attributes=True)
    id: str


# Prompt Example Schemas
class PromptExampleBase(BaseModel):
    prompt_text: str = Field(..., min_length=1, max_length=1000)
    sequence_order: int = Field(default=0, ge=0)


class PromptExampleCreate(PromptExampleBase):
    pass


class PromptExampleUpdate(BaseModel):
    prompt_text: Optional[str] = Field(None, min_length=1, max_length=1000)
    sequence_order: Optional[int] = Field(None, ge=0)


class PromptExampleResponse(PromptExampleBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    agent_id: str
    created_at: datetime


# Knowledge File Schemas
class KnowledgeFileBase(BaseModel):
    file_name: str = Field(..., max_length=255)
    file_type: Literal["pdf", "docx", "csv", "txt"]
    file_size: int = Field(..., ge=0)
    file_path: str = Field(..., max_length=500)


class KnowledgeFileResponse(KnowledgeFileBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    agent_id: str
    upload_date: datetime


# Agent Schemas
class AgentBase(BaseModel):
    agent_name: str = Field(..., min_length=1, max_length=255)
    agent_description: Optional[str] = Field(None, max_length=2000)
    agent_icon: Optional[str] = Field(None, max_length=100)
    instructions: Optional[str] = Field(None, max_length=10000)
    template_type: Optional[Literal["news_digest", "data_analyst", "support_agent", "researcher", "custom"]] = None
    intelligence_model_id: Optional[str] = None
    project_id: Optional[str] = None


class AgentCreate(AgentBase):
    pass


class AgentUpdate(BaseModel):
    agent_name: Optional[str] = Field(None, min_length=1, max_length=255)
    agent_description: Optional[str] = Field(None, max_length=2000)
    agent_icon: Optional[str] = Field(None, max_length=100)
    instructions: Optional[str] = Field(None, max_length=10000)
    template_type: Optional[Literal["news_digest", "data_analyst", "support_agent", "researcher", "custom"]] = None
    intelligence_model_id: Optional[str] = None
    project_id: Optional[str] = None


class AgentResponse(AgentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal["draft", "published"]
    created_by: str
    usage_count: int
    created_at: datetime
    updated_at: datetime
    published_at: Optional[datetime] = None
    intelligence_model: Optional[IntelligenceModelResponse] = None
    prompt_examples: Optional[List[PromptExampleResponse]] = None
    knowledge_files: Optional[List[KnowledgeFileResponse]] = None


class AgentListResponse(BaseModel):
    agents: List[AgentResponse]
    pagination: dict


# Project Schemas
class ProjectBase(BaseModel):
    project_name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)


class ProjectCreate(ProjectBase):
    pass


class ProjectUpdate(BaseModel):
    project_name: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)


class ProjectResponse(ProjectBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_by: str
    created_at: datetime
    updated_at: datetime
    agent_count: int = 0
    file_count: int = 0


class ProjectListResponse(BaseModel):
    projects: List[ProjectResponse]
    pagination: dict


# Chat Message Schemas
class ChatMessageBase(BaseModel):
    role: Literal["user", "assistant"]
    content: str


class ChatMessageCreate(BaseModel):
    content: str


class ChatMessageResponse(ChatMessageBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    chat_id: str
    response_time_ms: Optional[int] = None
    created_at: datetime


class ChatMessageListResponse(BaseModel):
    messages: List[ChatMessageResponse]
    pagination: dict


# Chat Schemas
class ChatBase(BaseModel):
    title: Optional[str] = Field(default="New Chat", max_length=255)
    agent_id: Optional[str] = None


class ChatCreate(ChatBase):
    pass


class ChatUpdate(BaseModel):
    title: Optional[str] = Field(None, max_length=255)


class ChatResponse(ChatBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    is_archived: bool
    created_at: datetime
    updated_at: datetime
    message_count: int = 0
    agent_name: Optional[str] = None
    messages: Optional[List[ChatMessageResponse]] = None


class ChatListResponse(BaseModel):
    chats: List[ChatResponse]
    pagination: dict


# Favorite Schemas
class FavoriteBase(BaseModel):
    entity_type: Literal["agent", "project", "chat"]
    entity_id: str


class FavoriteCreate(FavoriteBase):
    pass


class FavoriteResponse(FavoriteBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    created_at: datetime
    entity_name: Optional[str] = None


class FavoriteListResponse(BaseModel):
    favorites: List[FavoriteResponse]
    pagination: dict


# Worklist Item Schemas
class WorklistItemBase(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    status: Literal["pending", "in_progress", "completed", "cancelled"] = "pending"
    priority: Literal["low", "medium", "high", "urgent"] = "medium"
    due_date: Optional[date] = None
    agent_id: Optional[str] = None
    project_id: Optional[str] = None


class WorklistItemCreate(WorklistItemBase):
    pass


class WorklistItemUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    status: Optional[Literal["pending", "in_progress", "completed", "cancelled"]] = None
    priority: Optional[Literal["low", "medium", "high", "urgent"]] = None
    due_date: Optional[date] = None
    agent_id: Optional[str] = None
    project_id: Optional[str] = None


class WorklistItemResponse(WorklistItemBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    created_at: datetime
    updated_at: datetime
    is_overdue: bool = False


class WorklistItemListResponse(BaseModel):
    worklist_items: List[WorklistItemResponse]
    pagination: dict


# Notification Schemas
class NotificationBase(BaseModel):
    title: str = Field(..., max_length=255)
    message: str = Field(..., max_length=1000)
    notification_type: Literal["info", "success", "warning", "error"]
    entity_type: Optional[Literal["agent", "project", "chat", "worklist_item", "system"]] = None
    entity_id: Optional[str] = None


class NotificationCreate(NotificationBase):
    pass


class NotificationResponse(NotificationBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    is_read: bool
    user_id: str
    created_at: datetime


class NotificationListResponse(BaseModel):
    notifications: List[NotificationResponse]
    pagination: dict


class NotificationCountResponse(BaseModel):
    count: int


# Connector Schemas
class ConnectorBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=1000)
    category: Literal["data_source", "storage", "communication", "analytics"]
    connection_config: dict[str, Any]
    is_enabled: bool = True


class ConnectorCreate(ConnectorBase):
    pass


class ConnectorUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=1000)
    category: Optional[Literal["data_source", "storage", "communication", "analytics"]] = None
    connection_config: Optional[dict[str, Any]] = None
    is_enabled: Optional[bool] = None


class ConnectorResponse(ConnectorBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    connection_status: Literal["connected", "disconnected", "error"]
    last_connected_at: Optional[datetime] = None
    user_id: str
    created_at: datetime
    updated_at: datetime


class ConnectorListResponse(BaseModel):
    connectors: List[ConnectorResponse]


# File Schemas
class FileBase(BaseModel):
    file_name: str = Field(..., max_length=255)
    file_type: str = Field(..., max_length=50)
    file_size: int = Field(..., ge=0)
    file_path: str = Field(..., max_length=500)
    project_id: Optional[str] = None


class FileResponse(FileBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    created_at: datetime


# Activity Schemas
class ActivityResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    activity_type: Literal["agent_created", "agent_published", "project_created", "chat_started", "file_uploaded", "worklist_completed"]
    entity_type: Literal["agent", "project", "chat", "file", "worklist_item"]
    entity_id: str
    entity_name: str
    description: str
    user_id: str
    created_at: datetime


# Dashboard Schemas
class DashboardStatsResponse(BaseModel):
    total_agents: int
    published_agents: int
    draft_agents: int
    total_projects: int
    total_chats: int
    pending_worklist_items: int
    weekly_stats: dict[str, Any]


class RecentActivityResponse(BaseModel):
    activities: List[ActivityResponse]


# AI Generation Schemas
class GenerateInstructionsRequest(BaseModel):
    template_type: Optional[Literal["news_digest", "data_analyst", "support_agent", "researcher", "custom"]] = None
    context: Optional[str] = None


class GenerateInstructionsResponse(BaseModel):
    purpose: str
    core_responsibilities: List[str]
    behavior_guidelines: List[str]
    instructions: str


class ImproveInstructionsRequest(BaseModel):
    current_instructions: str


class ImproveInstructionsResponse(BaseModel):
    improved_instructions: str
    changes_summary: List[str]


class ModelRecommendationResponse(BaseModel):
    recommended_model: IntelligenceModelResponse
    reasoning: str


# Chat with Agent
class ChatWithAgentRequest(BaseModel):
    message: str
    session_id: Optional[str] = None


class ChatWithAgentResponse(BaseModel):
    response: str
    session_id: str
    response_time_ms: int


# Clone Agent
class CloneAgentRequest(BaseModel):
    new_name: Optional[str] = None


# Marketplace Schemas
class MarketplaceAgentResponse(AgentResponse):
    creator_name: str


class MarketplaceListResponse(BaseModel):
    agents: List[MarketplaceAgentResponse]
    pagination: dict


# Search Schemas
class GlobalSearchRequest(BaseModel):
    q: str
    entity_types: Optional[List[Literal["agent", "project", "chat", "file"]]] = None
    limit: int = Field(default=10, ge=1, le=50)


class SearchResultItem(BaseModel):
    entity_type: str
    entity_id: str
    name: str
    description: Optional[str] = None


class GlobalSearchResponse(BaseModel):
    results: dict[str, List[SearchResultItem]]
    total: int


# Health Check
class HealthResponse(BaseModel):
    status: str