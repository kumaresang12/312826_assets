"""Pydantic schemas for request/response validation."""
from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, ConfigDict, Field


# Pagination
class PaginationMeta(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    page: int = Field(ge=1)
    page_size: int = Field(ge=1)
    total_items: int = Field(ge=0)
    total_pages: int = Field(ge=0)


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# User Schemas
class UserUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    role: Optional[str] = Field(default=None, max_length=100)
    avatar_url: Optional[str] = Field(default=None, max_length=500)


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    role: str
    avatar_url: Optional[str] = None
    created_at: datetime


# Category Schemas
class CategoryCreateRequest(BaseModel):
    name: str = Field(max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    icon: Optional[str] = Field(default=None, max_length=50)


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
    agent_count: Optional[int] = 0
    created_at: datetime
    updated_at: datetime


class CategoryListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[CategoryResponse]


# Agent Schemas
class AgentCreateRequest(BaseModel):
    name: str = Field(max_length=200)
    description: str = Field(max_length=2000)
    category_id: str
    price: Optional[float] = Field(default=0, ge=0)
    capabilities: Optional[List[str]] = None
    icon_url: Optional[str] = Field(default=None, max_length=500)
    configuration_schema: Optional[dict[str, Any]] = None


class AgentUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    category_id: Optional[str] = None
    price: Optional[float] = Field(default=None, ge=0)
    capabilities: Optional[List[str]] = None
    icon_url: Optional[str] = Field(default=None, max_length=500)
    status: Optional[Literal["active", "inactive", "pending"]] = None
    configuration_schema: Optional[dict[str, Any]] = None


class AgentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: str
    category_id: str
    category_name: Optional[str] = None
    owner_id: Optional[str] = None
    owner_name: Optional[str] = None
    price: Optional[float] = 0
    rating: Optional[float] = None
    capabilities: Optional[List[str]] = None
    icon_url: Optional[str] = None
    status: Literal["active", "inactive", "pending"]
    configuration_schema: Optional[dict[str, Any]] = None
    is_favorited: Optional[bool] = False
    created_at: datetime
    updated_at: datetime


class AgentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AgentResponse]
    pagination: PaginationMeta


# Project Schemas
class ProjectCreateRequest(BaseModel):
    name: str = Field(max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)


class ProjectUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    chat_count: Optional[int] = 0
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProjectResponse]
    pagination: PaginationMeta


# File Upload Schemas
class FileUploadResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    filename: str
    content_type: str
    size: int
    url: Optional[str] = None
    created_at: datetime


# Chat Message Schemas
class ChatMessageCreateRequest(BaseModel):
    content: str = Field(max_length=5000)
    file_ids: Optional[List[str]] = None


class ChatMessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    role: Literal["user", "assistant"]
    content: str
    files: Optional[List[FileUploadResponse]] = None
    created_at: datetime


# Chat Schemas
class ChatCreateRequest(BaseModel):
    project_id: Optional[str] = None
    agent_id: Optional[str] = None
    initial_message: str = Field(max_length=5000)


class ChatResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    project_id: Optional[str] = None
    project_name: Optional[str] = None
    agent_id: Optional[str] = None
    agent_name: Optional[str] = None
    archived: bool
    last_message_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class ChatDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    project_id: Optional[str] = None
    project_name: Optional[str] = None
    agent_id: Optional[str] = None
    agent_name: Optional[str] = None
    archived: bool
    messages: List[ChatMessageResponse]
    created_at: datetime
    updated_at: datetime


class ChatListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ChatResponse]
    pagination: PaginationMeta


class ArchiveRequest(BaseModel):
    archived: bool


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
    type: Literal["info", "success", "warning", "error"]
    title: str
    message: str
    read: bool
    link: Optional[str] = None
    created_at: datetime


class NotificationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[NotificationResponse]
    pagination: PaginationMeta
    unread_count: int


# Activity Item Schema
class ActivityItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    type: Literal["chat_created", "agent_added", "project_created", "favorite_added"]
    description: str
    timestamp: datetime


# Dashboard Stats Schema
class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_agents: int
    active_projects: int
    total_chats: int
    favorite_count: int
    recent_activity: Optional[List[ActivityItem]] = None


# Worklist Item Schemas
class WorklistItemCreateRequest(BaseModel):
    title: str = Field(max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    priority: Optional[Literal["low", "medium", "high", "critical"]] = "medium"
    due_date: Optional[date] = None
    project_id: Optional[str] = None


class WorklistItemUpdateRequest(BaseModel):
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    status: Optional[Literal["pending", "in_progress", "completed"]] = None
    priority: Optional[Literal["low", "medium", "high", "critical"]] = None
    due_date: Optional[date] = None
    project_id: Optional[str] = None


class WorklistItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    description: Optional[str] = None
    status: Literal["pending", "in_progress", "completed"]
    priority: Literal["low", "medium", "high", "critical"]
    due_date: Optional[date] = None
    is_overdue: Optional[bool] = False
    project_id: Optional[str] = None
    project_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class WorklistItemListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[WorklistItemResponse]
    pagination: PaginationMeta


# Connector Schemas
class ConnectorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    type: Literal["data_source", "api", "file", "database"]
    icon_url: Optional[str] = None
    status: Literal["available", "coming_soon", "deprecated"]
    configuration_schema: Optional[dict[str, Any]] = None
    created_at: datetime


class ConnectorListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ConnectorResponse]
    pagination: PaginationMeta


# Featured Agent Schemas
class FeaturedAgentItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: str
    icon: str
    category_name: str
    average_rating: Optional[float] = None
    usage_count: Optional[int] = 0


class FeaturedAgentsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[FeaturedAgentItem]


# Marketplace Agent Item Schema
class MarketplaceAgentItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: str
    category_id: str
    category_name: str
    pricing_type: Literal["free", "freemium", "paid", "enterprise"]
    average_rating: Optional[float] = None
    review_count: Optional[int] = 0
    usage_count: Optional[int] = 0
    is_favorited: Optional[bool] = False
    thumbnail_url: Optional[str] = None
    created_at: datetime


class MarketplaceSearchResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MarketplaceAgentItem]
    pagination: PaginationMeta


# Search Suggestion Schemas
class SearchSuggestionItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    text: str
    type: Literal["agent", "category", "capability"]
    agent_id: Optional[str] = None


class SearchSuggestionsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    suggestions: List[SearchSuggestionItem]


# Quick Action Schemas
class QuickActionItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    description: str
    icon: str
    action_type: Literal["start_chat", "browse_category", "view_agent"]
    action_payload: Optional[dict[str, Any]] = None


class QuickActionsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[QuickActionItem]


# Recent Chat Schemas
class RecentChatItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    preview: Optional[str] = None
    project_id: Optional[str] = None
    project_name: Optional[str] = None
    last_message_at: datetime


class RecentChatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[RecentChatItem]


# Archived Chat Schemas
class ArchivedChatItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    project_name: Optional[str] = None
    archived_at: datetime


class ArchivedChatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ArchivedChatItem]
    pagination: PaginationMeta


# Hero Content Schema
class HeroContent(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str
    subtitle: str
    chat_placeholder: str


# Value Proposition Schema
class ValueProposition(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    description: str
    icon: str


# Featured Category Item Schema
class FeaturedCategoryItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    agent_count: int
    icon: Optional[str] = None


class FeaturedCategoriesResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    categories: List[FeaturedCategoryItem]


# Promotional Card Schema
class PromotionalCard(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    description: str
    icon: str
    action_url: Optional[str] = None
    display_order: int


class PromotionalContentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    cards: List[PromotionalCard]


# Marketplace Home Response
class MarketplaceHomeResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    hero_content: HeroContent
    value_propositions: List[ValueProposition]
    featured_categories: List[FeaturedCategoryItem]


# Updated Count Response
class UpdatedCountResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    updated_count: int