from datetime import datetime, date
from typing import Optional, List, Any
from pydantic import BaseModel, Field, ConfigDict
from typing import Literal


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# User schemas
class UserBase(BaseModel):
    name: str = Field(..., max_length=255)
    email: str = Field(..., max_length=255)
    role: str = Field(..., max_length=100)
    avatar_url: Optional[str] = Field(None, max_length=500)


class UserCreate(UserBase):
    pass


class UserUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=255)
    email: Optional[str] = Field(None, max_length=255)
    role: Optional[str] = Field(None, max_length=100)
    avatar_url: Optional[str] = Field(None, max_length=500)


class UserResponse(UserBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime


# Notification schemas
class NotificationBase(BaseModel):
    title: str = Field(..., max_length=255)
    message: str
    notification_type: Literal["info", "success", "warning", "error"]


class NotificationCreate(NotificationBase):
    user_id: str


class NotificationResponse(NotificationBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    is_read: bool = False
    created_at: datetime


# Project schemas
class ProjectBase(BaseModel):
    name: str = Field(..., max_length=255)
    description: Optional[str] = None


class ProjectCreate(ProjectBase):
    pass


class ProjectUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=255)
    description: Optional[str] = None


class ProjectResponse(ProjectBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_by: str
    created_at: datetime
    updated_at: datetime
    agent_count: int = 0


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    projects: List["ProjectResponse"]
    pagination: dict[str, Any]


# Intelligence Model schemas
class IntelligenceModelBase(BaseModel):
    name: str = Field(..., max_length=100)
    description: str
    capability_level: Literal["basic", "standard", "advanced", "premium"]
    optimization_type: Literal["speed", "balanced", "quality", "creative"]
    is_recommended: bool = False


class IntelligenceModelCreate(IntelligenceModelBase):
    pass


class IntelligenceModelResponse(IntelligenceModelBase):
    model_config = ConfigDict(from_attributes=True)
    id: str


class ModelRecommendationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    model: IntelligenceModelResponse
    reasoning: str


# Instruction Template schemas
class InstructionTemplateBase(BaseModel):
    name: str = Field(..., max_length=100)
    type: Literal["news_digest", "data_analyst", "support_agent", "researcher", "custom"]
    description: Optional[str] = None
    template_content: str


class InstructionTemplateResponse(InstructionTemplateBase):
    model_config = ConfigDict(from_attributes=True)
    id: str


# Agent schemas
class AgentBase(BaseModel):
    name: str = Field(..., max_length=255)
    description: Optional[str] = None
    icon: Optional[str] = Field(None, max_length=100)
    instructions: Optional[str] = None
    template_type: Optional[Literal["news_digest", "data_analyst", "support_agent", "researcher", "custom"]] = None


class AgentCreate(AgentBase):
    model_id: Optional[str] = None
    project_id: Optional[str] = None


class AgentUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=255)
    description: Optional[str] = None
    icon: Optional[str] = Field(None, max_length=100)
    instructions: Optional[str] = None
    template_type: Optional[Literal["news_digest", "data_analyst", "support_agent", "researcher", "custom"]] = None
    model_id: Optional[str] = None
    project_id: Optional[str] = None


class AgentResponse(AgentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal["draft", "published", "archived"] = "draft"
    model_id: Optional[str] = None
    project_id: Optional[str] = None
    created_by: str
    created_at: datetime
    updated_at: datetime
    published_at: Optional[datetime] = None
    model: Optional[IntelligenceModelResponse] = None
    knowledge_files: List["KnowledgeFileResponse"] = []
    prompt_examples: List["PromptExampleResponse"] = []


class AgentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    agents: List[AgentResponse]
    pagination: dict[str, Any]


class AgentTestRequest(BaseModel):
    message: str
    conversation_history: Optional[List[dict[str, str]]] = None


class AgentTestResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    response: str
    agent_id: str


# Knowledge File schemas
class KnowledgeFileBase(BaseModel):
    filename: str = Field(..., max_length=255)
    file_type: Literal["pdf", "docx", "csv", "txt"]
    file_size: int = Field(..., gt=0)
    file_path: str = Field(..., max_length=500)


class KnowledgeFileCreate(KnowledgeFileBase):
    agent_id: str


class KnowledgeFileResponse(KnowledgeFileBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    agent_id: str
    upload_date: datetime


# Prompt Example schemas
class PromptExampleBase(BaseModel):
    prompt_text: str = Field(..., max_length=1000)
    order: int = Field(default=0, ge=0)


class PromptExampleCreate(PromptExampleBase):
    pass


class PromptExampleUpdate(BaseModel):
    prompt_text: Optional[str] = Field(None, max_length=1000)
    order: Optional[int] = Field(None, ge=0)


class PromptExampleResponse(PromptExampleBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    agent_id: str
    created_at: datetime


# Chat Session schemas
class ChatSessionBase(BaseModel):
    title: Optional[str] = Field(None, max_length=255)


class ChatSessionCreate(ChatSessionBase):
    agent_id: Optional[str] = None


class ChatSessionResponse(ChatSessionBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    agent_id: Optional[str] = None
    is_archived: bool = False
    created_at: datetime
    updated_at: datetime
    message_count: int = 0
    messages: List["ChatMessageResponse"] = []


class ChatSessionListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    chat_sessions: List[ChatSessionResponse]
    pagination: dict[str, Any]


# Chat Message schemas
class ChatMessageBase(BaseModel):
    content: str


class ChatMessageCreate(ChatMessageBase):
    pass


class ChatMessageResponse(ChatMessageBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    session_id: str
    role: Literal["user", "assistant"]
    created_at: datetime


# Favorite schemas
class FavoriteCreate(BaseModel):
    agent_id: str


class FavoriteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    agent_id: str
    created_at: datetime
    agent: Optional[AgentResponse] = None


class FavoriteListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    favorites: List[FavoriteResponse]
    pagination: dict[str, Any]


# Worklist Item schemas
class WorklistItemBase(BaseModel):
    title: str = Field(..., max_length=255)
    description: Optional[str] = None
    priority: Literal["low", "medium", "high"] = "medium"
    due_date: Optional[date] = None


class WorklistItemCreate(WorklistItemBase):
    agent_id: Optional[str] = None


class WorklistItemUpdate(BaseModel):
    title: Optional[str] = Field(None, max_length=255)
    description: Optional[str] = None
    priority: Optional[Literal["low", "medium", "high"]] = None
    due_date: Optional[date] = None
    agent_id: Optional[str] = None


class WorklistItemStatusUpdate(BaseModel):
    status: Literal["pending", "in_progress", "completed"]


class WorklistItemResponse(WorklistItemBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    status: Literal["pending", "in_progress", "completed"] = "pending"
    agent_id: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    is_overdue: bool = False


class WorklistItemListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    worklist_items: List[WorklistItemResponse]
    pagination: dict[str, Any]


# Activity Log schemas
class ActivityLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    activity_type: Literal["agent_created", "agent_published", "chat_started", "project_created", "file_uploaded"]
    entity_type: str
    entity_id: str
    entity_name: Optional[str] = None
    description: Optional[str] = None
    created_at: datetime


# Connector schemas
class ConnectorBase(BaseModel):
    name: str = Field(..., max_length=100)
    type: Literal["database", "api", "file_storage", "saas"]
    description: Optional[str] = None
    icon: Optional[str] = Field(None, max_length=100)
    is_available: bool = True


class ConnectorResponse(ConnectorBase):
    model_config = ConfigDict(from_attributes=True)
    id: str


class ConnectorListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    connectors: List[ConnectorResponse]
    pagination: dict[str, Any]


# Uploaded File schemas
class UploadedFileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    project_id: Optional[str] = None
    filename: str
    file_type: str
    file_size: int
    file_path: str
    upload_date: datetime


# Dashboard schemas
class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_agents: int
    published_agents: int
    draft_agents: int
    total_projects: int
    total_chats: int
    pending_worklist_items: int
    favorites_count: int


# Search schemas
class SearchResult(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    type: str
    id: str
    name: str
    description: Optional[str] = None


class GlobalSearchResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    results: List[SearchResult]
    total: int


# Instruction generation schemas
class GenerateInstructionsRequest(BaseModel):
    agent_name: str
    agent_description: str
    template_type: Optional[Literal["news_digest", "data_analyst", "support_agent", "researcher", "custom"]] = None


class GenerateInstructionsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    instructions: str


class ImproveInstructionsRequest(BaseModel):
    current_instructions: str
    agent_name: str
    agent_description: str


class ImproveInstructionsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    instructions: str


# Icon options
class IconOption(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    icon: str


class IconOptionsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    icons: List[IconOption]


# Marketplace schemas
class MarketplaceAgentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    agents: List[AgentResponse]
    pagination: dict[str, Any]


# Notification list response
class NotificationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    notifications: List[NotificationResponse]
    pagination: dict[str, Any]


class NotificationCountResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    count: int