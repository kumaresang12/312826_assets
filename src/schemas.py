"""Pydantic schemas for request/response validation."""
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


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# User Schemas
class UserRegisterRequest(BaseModel):
    email: str = Field(max_length=255)
    password: str = Field(min_length=8, max_length=128)
    name: str = Field(min_length=1, max_length=255)
    role: Optional[Literal['buyer', 'seller', 'both']] = 'both'
    job_title: Optional[str] = Field(default=None, max_length=100)


class UserUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, max_length=255)
    job_title: Optional[str] = Field(default=None, max_length=100)
    avatar_url: Optional[str] = None


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    name: str
    role: Literal['buyer', 'seller', 'both']
    job_title: Optional[str] = None
    avatar_url: Optional[str] = None
    created_at: datetime


# Auth Schemas
class LoginRequest(BaseModel):
    email: str
    password: str


class AuthResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    access_token: str
    token_type: str = "bearer"
    expires_in: int
    user: UserResponse


# Category Schemas
class CategoryCreateRequest(BaseModel):
    name: str = Field(min_length=1, max_length=100)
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


class CategoryListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[CategoryResponse]


# AI Model Schemas
class AIModelResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    provider: str
    capabilities: List[str] = []
    is_recommended: bool = False
    max_tokens: int
    cost_tier: Literal['low', 'medium', 'high']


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
    category: Optional[str] = None


class InstructionTemplateListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[InstructionTemplateResponse]


# Agent Schemas
class AgentCreateRequest(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    icon: Optional[str] = Field(default=None, max_length=100)
    category_id: Optional[str] = None


class AgentUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    icon: Optional[str] = Field(default=None, max_length=100)
    category_id: Optional[str] = None
    price: Optional[float] = Field(default=None, ge=0)
    pricing_type: Optional[Literal['free', 'one_time', 'subscription']] = None


class AgentIdentityRequest(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=2000)
    icon: Optional[str] = Field(default=None, max_length=100)


class AgentInstructionsRequest(BaseModel):
    instructions: str = Field(min_length=10, max_length=50000)
    template_id: Optional[str] = None


class GenerateInstructionsRequest(BaseModel):
    template_id: Optional[str] = None
    action: Optional[Literal['generate', 'improve']] = 'generate'
    current_instructions: Optional[str] = Field(default=None, max_length=50000)


class GeneratedInstructionsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    instructions: str
    template_name: Optional[str] = None


class AgentIntelligenceRequest(BaseModel):
    model_id: str = Field(max_length=100)
    prompt_examples: Optional[List[str]] = Field(default=None, max_length=20)
    temperature: Optional[float] = Field(default=0.7, ge=0, le=2)
    max_tokens: Optional[int] = Field(default=4096, ge=100, le=32000)


class ModelRecommendationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    recommended_model_id: str
    model_name: str
    reason: str


class PublishAgentRequest(BaseModel):
    price: Optional[float] = Field(default=None, ge=0)
    pricing_type: Optional[Literal['free', 'one_time', 'subscription']] = 'free'
    category_id: Optional[str] = None


class AgentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    icon: Optional[str] = None
    status: Literal['draft', 'published', 'archived']
    instructions: Optional[str] = None
    template_id: Optional[str] = None
    template_name: Optional[str] = None
    model_id: Optional[str] = None
    model_name: Optional[str] = None
    prompt_examples: Optional[List[str]] = None
    temperature: Optional[float] = None
    max_tokens: Optional[int] = None
    price: Optional[float] = None
    pricing_type: Optional[Literal['free', 'one_time', 'subscription']] = None
    category_id: Optional[str] = None
    category_name: Optional[str] = None
    seller_id: str
    seller_name: Optional[str] = None
    average_rating: Optional[float] = None
    review_count: Optional[int] = None
    sales_count: Optional[int] = None
    completion_percentage: Optional[int] = None
    created_at: datetime
    updated_at: datetime
    published_at: Optional[datetime] = None


class AgentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AgentResponse]
    pagination: PaginationMeta


# Document Schemas
class DocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    agent_id: str
    name: str
    file_type: str
    file_size: int
    status: Literal['processing', 'ready', 'failed']
    created_at: datetime


class DocumentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[DocumentResponse]


# Preview Chat Schemas
class PreviewChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=10000)
    conversation_id: Optional[str] = None


class PreviewChatResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    conversation_id: str
    user_message: str
    agent_response: str
    response_time_ms: int


# Order Schemas
class OrderCreateRequest(BaseModel):
    agent_id: str
    pricing_plan_id: Optional[str] = None


class OrderResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    order_number: str
    agent_id: str
    agent_name: Optional[str] = None
    buyer_id: str
    seller_id: str
    amount: float
    status: Literal['pending', 'completed', 'cancelled', 'refunded']
    pricing_type: Literal['free', 'one_time', 'subscription']
    created_at: datetime
    completed_at: Optional[datetime] = None


class OrderListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[OrderResponse]
    pagination: PaginationMeta


# Purchased Agent Schemas
class PurchasedAgentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    agent_id: str
    agent_name: Optional[str] = None
    agent_description: Optional[str] = None
    agent_icon: Optional[str] = None
    order_id: str
    access_status: Literal['active', 'expired', 'revoked']
    usage_count: int = 0
    last_used_at: Optional[datetime] = None
    purchased_at: datetime
    expires_at: Optional[datetime] = None


class PurchasedAgentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[PurchasedAgentResponse]
    pagination: PaginationMeta


# Chat Schemas
class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=10000)
    conversation_id: Optional[str] = None


class ChatResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    conversation_id: str
    message_id: str
    user_message: str
    agent_response: str
    response_time_ms: int
    created_at: datetime


# Conversation Schemas
class ConversationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    purchased_agent_id: str
    agent_name: Optional[str] = None
    title: Optional[str] = None
    message_count: int = 0
    is_archived: bool = False
    last_message_at: Optional[datetime] = None
    created_at: datetime


class MessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    conversation_id: str
    role: Literal['user', 'assistant']
    content: str
    created_at: datetime


class ConversationDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    purchased_agent_id: str
    agent_name: Optional[str] = None
    title: Optional[str] = None
    messages: List[MessageResponse] = []
    created_at: datetime


class ConversationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ConversationResponse]
    pagination: PaginationMeta


class MessageRequest(BaseModel):
    content: str = Field(min_length=1, max_length=10000)


class MessagePairResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    user_message: MessageResponse
    assistant_message: MessageResponse
    response_time_ms: int


# Review Schemas
class ReviewCreateRequest(BaseModel):
    agent_id: str
    rating: int = Field(ge=1, le=5)
    title: Optional[str] = Field(default=None, max_length=200)
    content: Optional[str] = Field(default=None, max_length=5000)


class ReviewUpdateRequest(BaseModel):
    rating: Optional[int] = Field(default=None, ge=1, le=5)
    title: Optional[str] = Field(default=None, max_length=200)
    content: Optional[str] = Field(default=None, max_length=5000)


class ReviewResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    agent_id: str
    agent_name: Optional[str] = None
    user_id: str
    user_name: Optional[str] = None
    rating: int
    title: Optional[str] = None
    content: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ReviewListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ReviewResponse]
    pagination: PaginationMeta


# Seller Dashboard Schemas
class SellerDashboardResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_agents: int
    published_agents: int
    draft_agents: int
    total_sales: int
    total_revenue: float
    average_rating: float
    total_reviews: int
    recent_sales: List[OrderResponse] = []
    top_agents: List[AgentResponse] = []


class SalesListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[OrderResponse]
    pagination: PaginationMeta


class RevenueDataPoint(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    date: date
    revenue: float
    sales_count: int


class AgentPerformance(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    agent_id: str
    agent_name: str
    sales_count: int
    revenue: float
    average_rating: float


class SellerAnalyticsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    period: str
    revenue_data: List[RevenueDataPoint] = []
    agent_performance: List[AgentPerformance] = []


# Project Schemas
class ProjectCreateRequest(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=1000)


class ProjectUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=255)
    description: Optional[str] = Field(default=None, max_length=1000)


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    conversation_count: int = 0
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProjectResponse]
    pagination: PaginationMeta


# Favorite Schemas
class FavoriteCreateRequest(BaseModel):
    agent_id: str


class FavoriteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    agent_id: str
    agent: Optional[AgentResponse] = None
    created_at: datetime


class FavoriteListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[FavoriteResponse]
    pagination: PaginationMeta


# Notification Schemas
class NotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    type: Literal['sale', 'review', 'system', 'agent_published', 'purchase']
    title: str
    message: str
    is_read: bool = False
    data: Optional[dict[str, Any]] = None
    created_at: datetime


class NotificationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[NotificationResponse]
    pagination: PaginationMeta


class NotificationCountResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    unread_count: int


# Recent Chat Schemas
class RecentChatListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ConversationResponse]


# Worklist Schemas
class WorklistItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    description: Optional[str] = None
    type: Literal['agent_review', 'order_pending', 'document_processing', 'custom']
    status: Literal['pending', 'in_progress', 'completed']
    priority: Literal['low', 'medium', 'high']
    related_entity_id: Optional[str] = None
    related_entity_type: Optional[str] = None
    due_date: Optional[datetime] = None
    created_at: datetime


class WorklistItemUpdateRequest(BaseModel):
    status: Optional[Literal['pending', 'in_progress', 'completed']] = None
    priority: Optional[Literal['low', 'medium', 'high']] = None


class WorklistResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[WorklistItemResponse]
    pagination: PaginationMeta


# Connector Schemas
class ConnectorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    type: Literal['database', 'api', 'file_storage', 'webhook']
    description: Optional[str] = None
    icon: Optional[str] = None
    config_schema: Optional[dict[str, Any]] = None


class ConnectorListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ConnectorResponse]


class AgentConnectorCreateRequest(BaseModel):
    connector_id: str
    config: Optional[dict[str, Any]] = None


class AgentConnectorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    agent_id: str
    connector_id: str
    connector_name: Optional[str] = None
    connector_type: Optional[str] = None
    status: Literal['active', 'inactive', 'error']
    config: Optional[dict[str, Any]] = None
    created_at: datetime


class AgentConnectorListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AgentConnectorResponse]