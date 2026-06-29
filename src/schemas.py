from datetime import datetime, date
from typing import Optional, List, Any, Literal
from pydantic import BaseModel, ConfigDict, Field


# Pagination
class PaginationMeta(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    page: int
    page_size: int
    total_items: int
    total_pages: int


# Error
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# User
class UserUpdateRequest(BaseModel):
    full_name: Optional[str] = Field(default=None, max_length=200)
    job_title: Optional[str] = Field(default=None, max_length=100)
    avatar_url: Optional[str] = None
    preferences: Optional[dict[str, Any]] = None


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    full_name: str
    job_title: Optional[str] = None
    avatar_url: Optional[str] = None
    workspace_id: Optional[str] = None
    preferences: dict[str, Any] = {}
    created_at: datetime
    updated_at: datetime


# Workspace
class WorkspaceCreateRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = None


class WorkspaceUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=200)
    description: Optional[str] = None


class WorkspaceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    owner_id: str
    created_at: datetime
    updated_at: datetime


class WorkspaceListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[WorkspaceResponse]
    pagination: PaginationMeta


# Project
class ProjectCreateRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = None
    workspace_id: Optional[str] = None


class ProjectUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=200)
    description: Optional[str] = None


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    workspace_id: str
    owner_id: str
    is_favorite: bool = False
    is_archived: bool = False
    chat_count: int = 0
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProjectResponse]
    pagination: PaginationMeta


# Chat Message
class ChatMessageCreateRequest(BaseModel):
    content: str = Field(..., min_length=1)


class MessageFeedbackRequest(BaseModel):
    feedback: Literal["positive", "negative"]


class ChatMessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    chat_id: str
    role: Literal["user", "assistant", "system"]
    content: str
    response_time_ms: Optional[int] = None
    feedback: Optional[Literal["positive", "negative"]] = None
    created_at: datetime


# Chat
class ChatCreateRequest(BaseModel):
    title: Optional[str] = Field(default=None, max_length=300)
    project_id: Optional[str] = None
    agent_id: Optional[str] = None
    initial_message: Optional[str] = None


class ChatUpdateRequest(BaseModel):
    title: Optional[str] = Field(default=None, max_length=300)
    project_id: Optional[str] = None


class ChatResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    project_id: Optional[str] = None
    agent_id: Optional[str] = None
    agent_name: Optional[str] = None
    owner_id: str
    is_archived: bool = False
    message_count: int = 0
    last_message_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class ChatDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    project_id: Optional[str] = None
    agent_id: Optional[str] = None
    agent_name: Optional[str] = None
    owner_id: str
    is_archived: bool = False
    messages: List[ChatMessageResponse] = []
    created_at: datetime
    updated_at: datetime


class ChatListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ChatResponse]
    pagination: PaginationMeta


# Intelligence Model
class IntelligenceModelResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    display_name: str
    description: str
    provider: Literal["openai", "anthropic", "google", "internal"]
    capabilities: List[str] = []
    is_recommended: bool = False
    is_available: bool = True


class IntelligenceModelListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[IntelligenceModelResponse]


# Knowledge File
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


# Example Prompt
class ExamplePromptCreateRequest(BaseModel):
    prompt_text: str = Field(..., min_length=1, max_length=1000)
    is_visible: bool = True


class ExamplePromptUpdateRequest(BaseModel):
    prompt_text: Optional[str] = Field(default=None, min_length=1, max_length=1000)
    is_visible: Optional[bool] = None


class ExamplePromptResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    agent_id: str
    prompt_text: str
    is_visible: bool = True
    display_order: int = 0
    created_at: datetime
    updated_at: datetime


class ExamplePromptListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ExamplePromptResponse]


# Agent
class AgentCreateRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = None
    icon: str = Field(default="stars-01", max_length=100)
    workspace_id: Optional[str] = None


class AgentUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=200)
    description: Optional[str] = None
    icon: Optional[str] = Field(default=None, max_length=100)
    instructions: Optional[str] = None
    instruction_template: Optional[Literal["news_digest", "data_analyst", "support_agent", "researcher", "custom"]] = None
    intelligence_model_id: Optional[str] = None
    current_step: Optional[Literal["identity", "instructions", "intelligence", "knowledge", "preview", "publish"]] = None


class AgentPreviewRequest(BaseModel):
    message: str = Field(..., min_length=1)


class AgentPreviewResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    agent_id: str
    user_message: str
    agent_response: str
    response_time_ms: int


class AgentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    icon: str = "stars-01"
    status: Literal["draft", "published", "archived"]
    workspace_id: str
    owner_id: str
    intelligence_model_id: Optional[str] = None
    intelligence_model_name: Optional[str] = None
    instructions: Optional[str] = None
    instruction_template: Optional[Literal["news_digest", "data_analyst", "support_agent", "researcher", "custom"]] = None
    is_favorite: bool = False
    completion_percentage: int = 0
    current_step: Literal["identity", "instructions", "intelligence", "knowledge", "preview", "publish"] = "identity"
    knowledge_file_count: int = 0
    example_prompt_count: int = 0
    published_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class AgentDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    icon: str = "stars-01"
    status: Literal["draft", "published", "archived"]
    workspace_id: str
    owner_id: str
    intelligence_model_id: Optional[str] = None
    intelligence_model: Optional[IntelligenceModelResponse] = None
    instructions: Optional[str] = None
    instruction_template: Optional[Literal["news_digest", "data_analyst", "support_agent", "researcher", "custom"]] = None
    is_favorite: bool = False
    completion_percentage: int = 0
    current_step: Literal["identity", "instructions", "intelligence", "knowledge", "preview", "publish"] = "identity"
    knowledge_files: List[KnowledgeFileResponse] = []
    example_prompts: List[ExamplePromptResponse] = []
    published_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class AgentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AgentResponse]
    pagination: PaginationMeta


# Instruction Templates
class InstructionTemplateResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: Literal["news_digest", "data_analyst", "support_agent", "researcher", "custom"]
    name: str
    description: str
    template_text: str


class InstructionTemplateListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[InstructionTemplateResponse]


class InstructionGenerateRequest(BaseModel):
    agent_name: str = Field(..., min_length=1)
    agent_description: str = Field(..., min_length=1)
    template_type: Optional[Literal["news_digest", "data_analyst", "support_agent", "researcher", "custom"]] = None


class InstructionImproveRequest(BaseModel):
    current_instructions: str = Field(..., min_length=1)
    agent_name: Optional[str] = None
    agent_description: Optional[str] = None


class InstructionGenerateResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    instructions: str
    sections: Optional[dict[str, str]] = None


# Connector
class ConnectorConnectRequest(BaseModel):
    credentials: Optional[dict[str, Any]] = None


class ConnectorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: str
    icon: str
    category: Literal["data", "communication", "productivity", "custom"]
    is_connected: bool = False
    connected_at: Optional[datetime] = None


class ConnectorListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ConnectorResponse]
    pagination: PaginationMeta


# Dashboard
class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_agents: int = 0
    published_agents: int = 0
    draft_agents: int = 0
    total_chats: int = 0
    total_projects: int = 0
    total_messages_today: int = 0
    pending_worklist_items: int = 0
    recent_agents: List[AgentResponse] = []
    recent_chats: List[ChatResponse] = []


# Worklist Item
class WorklistItemCreateRequest(BaseModel):
    title: str = Field(..., min_length=1, max_length=300)
    description: Optional[str] = None
    status: Literal["pending", "in_progress", "completed", "blocked"] = "pending"
    priority: Literal["low", "medium", "high", "critical"] = "medium"
    due_date: Optional[date] = None
    project_id: Optional[str] = None
    agent_id: Optional[str] = None


class WorklistItemUpdateRequest(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=300)
    description: Optional[str] = None
    status: Optional[Literal["pending", "in_progress", "completed", "blocked"]] = None
    priority: Optional[Literal["low", "medium", "high", "critical"]] = None
    due_date: Optional[date] = None


class WorklistItemStatusUpdate(BaseModel):
    status: Literal["pending", "in_progress", "completed", "blocked"]


class WorklistItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    description: Optional[str] = None
    status: Literal["pending", "in_progress", "completed", "blocked"]
    priority: Literal["low", "medium", "high", "critical"]
    due_date: Optional[date] = None
    assignee_id: Optional[str] = None
    owner_id: str
    project_id: Optional[str] = None
    agent_id: Optional[str] = None
    is_overdue: bool = False
    created_at: datetime
    updated_at: datetime


class WorklistItemListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[WorklistItemResponse]
    pagination: PaginationMeta


# Marketplace
class MarketplaceAgentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: str
    icon: str
    category: Literal["productivity", "research", "analysis", "creative", "support", "custom"]
    author_name: str
    rating: float = 0.0
    install_count: int = 0
    is_installed: bool = False
    created_at: datetime


class MarketplaceAgentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MarketplaceAgentResponse]
    pagination: PaginationMeta


# Favorites
class FavoriteItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    type: Literal["agent", "project", "chat"]
    name: str
    description: Optional[str] = None
    icon: Optional[str] = None
    created_at: datetime


class FavoriteListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[FavoriteItem]
    pagination: PaginationMeta


# Notification
class NotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    type: Literal["agent_published", "chat_message", "worklist_due", "system"]
    title: str
    message: str
    is_read: bool = False
    action_url: Optional[str] = None
    created_at: datetime


class NotificationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[NotificationResponse]
    pagination: PaginationMeta
    unread_count: int = 0


# File Upload
class FileUploadResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    filename: str
    file_type: str
    file_size_bytes: int
    url: str
    created_at: datetime


# Search
class SearchResultItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    type: Literal["agent", "project", "chat"]
    name: str
    description: Optional[str] = None
    highlight: Optional[str] = None
    created_at: datetime


class SearchResultsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[SearchResultItem]
    pagination: PaginationMeta
    query: str