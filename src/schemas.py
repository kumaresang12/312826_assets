from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime, date


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


class PaginationMeta(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    page: int
    page_size: int
    total_items: int
    total_pages: int


# User schemas
class UserBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: str
    full_name: str
    job_title: Optional[str] = None
    avatar_url: Optional[str] = None
    theme_preference: Literal["light", "dark", "auto"] = "auto"


class UserUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    full_name: Optional[str] = None
    job_title: Optional[str] = None
    avatar_url: Optional[str] = None
    theme_preference: Optional[Literal["light", "dark", "auto"]] = None


class UserResponse(UserBase):
    id: str
    created_at: datetime
    updated_at: datetime


# Workspace schemas
class WorkspaceBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str
    description: Optional[str] = None


class WorkspaceCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str
    description: Optional[str] = None


class WorkspaceUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = None
    description: Optional[str] = None


class WorkspaceResponse(WorkspaceBase):
    id: str
    owner_id: str
    created_at: datetime
    updated_at: datetime


class WorkspaceListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[WorkspaceResponse]
    pagination: PaginationMeta


# Project schemas
class ProjectBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str
    description: Optional[str] = None
    workspace_id: str
    status: Literal["active", "archived", "draft"] = "active"


class ProjectCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str
    description: Optional[str] = None
    workspace_id: str


class ProjectUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = None
    description: Optional[str] = None
    status: Optional[Literal["active", "archived", "draft"]] = None


class ProjectResponse(ProjectBase):
    id: str
    file_count: int = 0
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProjectResponse]
    pagination: PaginationMeta


# ProjectFile schemas
class ProjectFileBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    project_id: str
    file_name: str
    file_type: Literal["pdf", "docx", "csv", "txt", "image"]
    file_size: int
    file_url: str
    description: Optional[str] = None


class ProjectFileResponse(ProjectFileBase):
    id: str
    created_at: datetime


class ProjectFileListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProjectFileResponse]
    pagination: PaginationMeta


# Agent schemas
class AgentBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str
    description: Optional[str] = None
    icon: str = "default-agent"
    instructions: Optional[str] = None
    instruction_template_id: Optional[str] = None
    model_id: Optional[str] = None
    workspace_id: str
    status: Literal["draft", "published", "archived"] = "draft"
    creation_step: int = 1


class AgentCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str
    description: Optional[str] = None
    icon: Optional[str] = None
    workspace_id: str


class AgentUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = None
    description: Optional[str] = None
    icon: Optional[str] = None
    instructions: Optional[str] = None
    instruction_template_id: Optional[str] = None
    model_id: Optional[str] = None
    creation_step: Optional[int] = None


class AgentResponse(AgentBase):
    id: str
    model_name: Optional[str] = None
    completion_percentage: int = 0
    published_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class AgentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AgentResponse]
    pagination: PaginationMeta


# InstructionTemplate schemas
class InstructionTemplateBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str
    category: Literal["news_digest", "data_analyst", "support_agent", "researcher", "custom"]
    template_content: str
    description: str


class InstructionTemplateResponse(InstructionTemplateBase):
    id: str
    created_at: datetime


class InstructionTemplateListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[InstructionTemplateResponse]
    pagination: PaginationMeta


class InstructionGenerateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    agent_name: str
    agent_description: Optional[str] = None
    template_id: Optional[str] = None


class InstructionImproveRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    current_instructions: str
    improvement_focus: Optional[str] = None


class InstructionGenerateResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    generated_instructions: str


# IntelligenceModel schemas
class IntelligenceModelBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str
    display_name: str
    description: str
    capability: Literal["reasoning", "speed", "creative", "balanced"]
    is_recommended: bool = False


class IntelligenceModelResponse(IntelligenceModelBase):
    id: str
    created_at: datetime


class IntelligenceModelListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[IntelligenceModelResponse]
    pagination: PaginationMeta


class ModelRecommendRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    instructions: str


class ModelRecommendResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    recommended_model_id: str
    recommended_model_name: str
    reason: str


# PromptExample schemas
class PromptExampleBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    agent_id: str
    prompt_text: str
    is_visible: bool = True
    display_order: int = 0


class PromptExampleCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    agent_id: str
    prompt_text: str
    is_visible: bool = True


class PromptExampleUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    prompt_text: Optional[str] = None
    is_visible: Optional[bool] = None
    display_order: Optional[int] = None


class PromptExampleResponse(PromptExampleBase):
    id: str
    created_at: datetime
    updated_at: datetime


class PromptExampleListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[PromptExampleResponse]
    pagination: PaginationMeta


# KnowledgeFile schemas
class KnowledgeFileBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    agent_id: str
    file_name: str
    file_type: Literal["pdf", "docx", "csv", "txt"]
    file_size: int
    status: Literal["uploading", "processing", "ready", "failed"] = "uploading"


class KnowledgeFileResponse(KnowledgeFileBase):
    id: str
    created_at: datetime


class KnowledgeFileListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[KnowledgeFileResponse]
    pagination: PaginationMeta


# Chat schemas
class ChatBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = None
    agent_id: Optional[str] = None
    project_id: Optional[str] = None
    user_id: str
    status: Literal["active", "archived"] = "active"


class ChatCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = None
    agent_id: Optional[str] = None
    project_id: Optional[str] = None


class ChatUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = None
    project_id: Optional[str] = None


class ChatResponse(ChatBase):
    id: str
    agent_name: Optional[str] = None
    message_count: int = 0
    created_at: datetime
    updated_at: datetime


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
    title: Optional[str] = None
    agent_id: Optional[str] = None
    agent_name: Optional[str] = None
    project_id: Optional[str] = None
    user_id: str
    status: Literal["active", "archived"]
    messages: List[MessageResponse]
    created_at: datetime
    updated_at: datetime


class ChatListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ChatResponse]
    pagination: PaginationMeta


# Message schemas
class MessageCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    chat_id: str
    content: str


class MessagePairResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    user_message: MessageResponse
    assistant_message: MessageResponse


class MessageFeedbackRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    feedback: Literal["positive", "negative"]


class MessageListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MessageResponse]
    pagination: PaginationMeta


class MessageCopyResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    content: str


# Connector schemas
class ConnectorBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str
    type: Literal["database", "api", "file_system", "cloud_storage", "messaging"]
    configuration: dict[str, Any]
    status: Literal["active", "inactive", "error"] = "inactive"


class ConnectorCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str
    type: Literal["database", "api", "file_system", "cloud_storage", "messaging"]
    configuration: dict[str, Any]


class ConnectorUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = None
    configuration: Optional[dict[str, Any]] = None


class ConnectorResponse(ConnectorBase):
    id: str
    last_connected_at: Optional[datetime] = None
    error_message: Optional[str] = None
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
    latency_ms: int


# Favorite schemas
class FavoriteBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    user_id: str
    entity_type: Literal["agent", "chat", "project"]
    entity_id: str


class FavoriteCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    entity_type: Literal["agent", "chat", "project"]
    entity_id: str


class FavoriteResponse(FavoriteBase):
    id: str
    entity_name: str = ""
    created_at: datetime


class FavoriteListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[FavoriteResponse]
    pagination: PaginationMeta


# Notification schemas
class NotificationBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    user_id: str
    title: str
    message: str
    type: Literal["info", "success", "warning", "error"] = "info"
    is_read: bool = False
    link: Optional[str] = None


class NotificationResponse(NotificationBase):
    id: str
    created_at: datetime


class NotificationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[NotificationResponse]
    pagination: PaginationMeta


class NotificationCountResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    unread_count: int


class NotificationReadAllResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    updated_count: int


# WorklistItem schemas
class WorklistItemBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str
    description: Optional[str] = None
    status: Literal["pending", "in_progress", "completed", "cancelled"] = "pending"
    priority: Literal["low", "medium", "high", "urgent"] = "medium"
    due_date: Optional[date] = None
    assigned_to: str
    project_id: Optional[str] = None


class WorklistItemCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str
    description: Optional[str] = None
    priority: Literal["low", "medium", "high", "urgent"] = "medium"
    due_date: Optional[date] = None
    project_id: Optional[str] = None


class WorklistItemUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = None
    description: Optional[str] = None
    status: Optional[Literal["pending", "in_progress", "completed", "cancelled"]] = None
    priority: Optional[Literal["low", "medium", "high", "urgent"]] = None
    due_date: Optional[date] = None


class WorklistItemResponse(WorklistItemBase):
    id: str
    is_overdue: bool = False
    created_at: datetime
    updated_at: datetime


class WorklistItemListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[WorklistItemResponse]
    pagination: PaginationMeta


# MarketplaceAgent schemas
class MarketplaceAgentBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str
    description: str
    icon: str
    category: Literal["productivity", "research", "data_analysis", "creative", "support", "automation"]
    author_name: str
    rating: float = 0.0
    install_count: int = 0
    preview_instructions: Optional[str] = None


class MarketplaceAgentResponse(MarketplaceAgentBase):
    id: str
    created_at: datetime


class MarketplaceAgentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MarketplaceAgentResponse]
    pagination: PaginationMeta


class MarketplaceInstallRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    workspace_id: str


# Dashboard schemas
class RecentActivity(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    type: str
    message: str
    timestamp: datetime


class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_agents: int
    published_agents: int
    total_chats: int
    active_chats: int
    total_projects: int
    pending_worklist_items: int
    recent_activity: List[RecentActivity]


# Archive schemas
class ArchiveItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    entity_type: Literal["chat", "project"]
    entity_id: str
    entity_name: str
    archived_at: datetime


class ArchiveListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ArchiveItemResponse]
    pagination: PaginationMeta