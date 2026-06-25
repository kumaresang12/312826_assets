"""Pydantic schemas for request/response validation."""
from datetime import datetime, date
from typing import Optional, List, Any
from pydantic import BaseModel, ConfigDict, Field
from typing import Literal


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


# User schemas
class UserBase(BaseModel):
    email: str
    full_name: str
    avatar_url: Optional[str] = None
    role: Literal["buyer", "seller", "admin"] = "buyer"
    job_title: Optional[str] = None
    is_active: bool = True


class UserCreate(BaseModel):
    email: str
    full_name: str
    password: str = Field(min_length=8)
    role: Literal["buyer", "seller"] = "buyer"
    job_title: Optional[str] = None


class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    avatar_url: Optional[str] = None
    job_title: Optional[str] = None


class UserResponse(UserBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime


class UserListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[UserResponse]
    pagination: PaginationMeta


# Auth schemas
class LoginRequest(BaseModel):
    email: str
    password: str


class SessionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    access_token: str
    token_type: str = "bearer"
    expires_at: datetime
    user: UserResponse


# Category schemas
class CategoryBase(BaseModel):
    name: str
    slug: str
    description: Optional[str] = None
    icon: Optional[str] = None


class CategoryCreate(BaseModel):
    name: str
    slug: str
    description: Optional[str] = None
    icon: Optional[str] = None


class CategoryUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    icon: Optional[str] = None


class CategoryResponse(CategoryBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    agent_count: int = 0
    created_at: datetime


# LLM Model schemas
class LLMModelResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    provider: str
    description: Optional[str] = None
    capabilities: List[str] = []
    is_recommended: bool = False
    speed_rating: Literal["slow", "medium", "fast"]
    cost_tier: Literal["free", "standard", "premium"]


# Agent schemas
class AgentBase(BaseModel):
    name: str
    description: Optional[str] = None
    icon: Optional[str] = None


class AgentCreate(BaseModel):
    name: str
    description: Optional[str] = None
    icon: Optional[str] = None


class AgentUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    icon: Optional[str] = None
    status: Optional[Literal["draft", "archived"]] = None


class AgentIdentityUpdate(BaseModel):
    name: str
    description: Optional[str] = None
    icon: Optional[str] = None


class AgentInstructionsUpdate(BaseModel):
    instructions: str
    instruction_template: Optional[Literal["news_digest", "data_analyst", "support_agent", "researcher", "custom"]] = None


class AgentIntelligenceUpdate(BaseModel):
    llm_model_id: str
    prompt_examples: Optional[List[str]] = None


class AgentResponse(AgentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    seller_id: str
    status: Literal["draft", "published", "archived"]
    instructions: Optional[str] = None
    instruction_template: Optional[Literal["news_digest", "data_analyst", "support_agent", "researcher", "custom"]] = None
    llm_model_id: Optional[str] = None
    prompt_examples: List[str] = []
    completion_percentage: int = 0
    created_at: datetime
    updated_at: datetime


class AgentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AgentResponse]
    pagination: PaginationMeta


# Knowledge File schemas
class KnowledgeFileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    agent_id: str
    filename: str
    file_type: Literal["pdf", "docx", "csv", "txt"]
    file_size: int
    status: Literal["processing", "ready", "failed"]
    created_at: datetime


# Agent Listing schemas
class AgentPublishRequest(BaseModel):
    pricing_type: Literal["free", "one_time", "subscription"]
    price: Optional[float] = Field(default=0, ge=0)
    subscription_period: Optional[Literal["monthly", "yearly"]] = None
    category_id: Optional[str] = None
    tags: Optional[List[str]] = None


class AgentListingResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    agent_id: str
    pricing_type: Literal["free", "one_time", "subscription"]
    price: float
    subscription_period: Optional[Literal["monthly", "yearly"]] = None
    category_id: Optional[str] = None
    tags: List[str] = []
    is_featured: bool = False
    published_at: datetime


class AgentDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    icon: Optional[str] = None
    seller: Optional[UserResponse] = None
    status: Literal["draft", "published", "archived"]
    instructions: Optional[str] = None
    instruction_template: Optional[str] = None
    llm_model: Optional[LLMModelResponse] = None
    prompt_examples: List[str] = []
    knowledge_files: List[KnowledgeFileResponse] = []
    listing: Optional[AgentListingResponse] = None
    average_rating: Optional[float] = None
    review_count: int = 0
    sales_count: int = 0
    completion_percentage: int = 0
    created_at: datetime
    updated_at: datetime


class AgentListingDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    agent: AgentDetailResponse
    pricing_type: Literal["free", "one_time", "subscription"]
    price: float
    subscription_period: Optional[str] = None
    category: Optional[CategoryResponse] = None
    tags: List[str] = []
    is_featured: bool = False
    published_at: datetime


class MarketplaceListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AgentListingDetailResponse]
    pagination: PaginationMeta


# Preview Chat schemas
class PreviewChatRequest(BaseModel):
    message: str


class PreviewChatResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    response: str
    response_time_ms: int


# Instruction Template schemas
class InstructionTemplateResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: str
    template_text: str


class GenerateInstructionsRequest(BaseModel):
    agent_name: str
    agent_description: str
    template: Optional[Literal["news_digest", "data_analyst", "support_agent", "researcher", "custom"]] = None


class ImproveInstructionsRequest(BaseModel):
    current_instructions: str
    improvement_focus: Optional[str] = None


class GenerateInstructionsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    instructions: str


# Review schemas
class ReviewCreate(BaseModel):
    rating: int = Field(ge=1, le=5)
    comment: Optional[str] = None


class ReviewResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    agent_id: str
    user_id: str
    user: Optional[UserResponse] = None
    rating: int
    comment: Optional[str] = None
    created_at: datetime


class ReviewListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ReviewResponse]
    pagination: PaginationMeta


# Order schemas
class OrderCreate(BaseModel):
    listing_id: str
    payment_method: Optional[str] = None


class OrderResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    order_number: str
    buyer_id: str
    listing_id: str
    agent_name: str
    status: Literal["pending", "completed", "cancelled", "refunded"]
    amount: float
    payment_method: Optional[str] = None
    created_at: datetime
    completed_at: Optional[datetime] = None


class OrderListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[OrderResponse]
    pagination: PaginationMeta


# Purchased Agent schemas
class PurchasedAgentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    agent_id: str
    agent: Optional[AgentDetailResponse] = None
    order_id: str
    access_type: Literal["permanent", "subscription"]
    expires_at: Optional[datetime] = None
    is_active: bool = True
    purchased_at: datetime


class PurchasedAgentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[PurchasedAgentResponse]
    pagination: PaginationMeta


# Seller Dashboard schemas
class RevenueByPeriod(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    period: str
    amount: float


class SellerDashboardResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_agents: int
    published_agents: int
    total_sales: int
    total_revenue: float
    average_rating: Optional[float] = None
    recent_sales: List[OrderResponse] = []
    top_agents: List[AgentResponse] = []
    revenue_by_period: List[RevenueByPeriod] = []


class EarningItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    order_id: str
    agent_name: str
    amount: float
    fee: float
    net_amount: float
    status: Literal["pending", "paid"]
    earned_at: datetime


class EarningsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_earnings: float
    pending_payout: float
    items: List[EarningItemResponse]
    pagination: PaginationMeta


# Project schemas
class ProjectCreate(BaseModel):
    name: str
    description: Optional[str] = None


class ProjectUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    name: str
    description: Optional[str] = None
    chat_count: int = 0
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProjectResponse]
    pagination: PaginationMeta


# Chat schemas
class ChatCreate(BaseModel):
    project_id: Optional[str] = None
    agent_id: Optional[str] = None
    initial_message: Optional[str] = None


class ChatMessageCreate(BaseModel):
    content: str


class ChatMessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    chat_id: str
    role: Literal["user", "assistant"]
    content: str
    response_time_ms: Optional[int] = None
    created_at: datetime


class ChatResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    project_id: Optional[str] = None
    agent_id: Optional[str] = None
    title: str
    is_archived: bool = False
    message_count: int = 0
    created_at: datetime
    updated_at: datetime


class ChatDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    project: Optional[ProjectResponse] = None
    agent: Optional[AgentResponse] = None
    title: str
    is_archived: bool = False
    messages: List[ChatMessageResponse] = []
    created_at: datetime


class ChatListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ChatResponse]
    pagination: PaginationMeta


# Favorite schemas
class FavoriteCreate(BaseModel):
    agent_id: str


class FavoriteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    agent_id: str
    agent: Optional[AgentResponse] = None
    created_at: datetime


class FavoriteListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[FavoriteResponse]
    pagination: PaginationMeta


# Notification schemas
class NotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    type: Literal["sale", "purchase", "review", "system"]
    title: str
    message: str
    is_read: bool = False
    action_url: Optional[str] = None
    created_at: datetime


class NotificationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[NotificationResponse]
    pagination: PaginationMeta
    unread_count: int


class NotificationCountResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    unread_count: int


# Worklist schemas
class WorklistItemCreate(BaseModel):
    title: str
    description: Optional[str] = None
    priority: Literal["low", "medium", "high"] = "medium"
    due_date: Optional[date] = None


class WorklistItemUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    status: Optional[Literal["pending", "in_progress", "completed"]] = None
    priority: Optional[Literal["low", "medium", "high"]] = None
    due_date: Optional[date] = None


class WorklistItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    title: str
    description: Optional[str] = None
    status: Literal["pending", "in_progress", "completed"]
    priority: Literal["low", "medium", "high"]
    due_date: Optional[date] = None
    created_at: datetime
    updated_at: datetime


class WorklistResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[WorklistItemResponse]
    pagination: PaginationMeta


# Dashboard schemas
class DashboardResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    recent_chats: List[ChatResponse] = []
    recent_projects: List[ProjectResponse] = []
    purchased_agents_count: int = 0
    worklist_pending_count: int = 0
    suggested_agents: List[AgentListingDetailResponse] = []


# Health check
class HealthResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: str