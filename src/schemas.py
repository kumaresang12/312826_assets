"""Pydantic schemas for request/response validation."""
from datetime import datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, ConfigDict, Field


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Agent Schemas
class AgentBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=1000)
    icon_url: Optional[str] = Field(default=None, max_length=500)
    instructions: Optional[str] = Field(default=None, max_length=10000)
    template_type: Optional[Literal["news_digest", "data_analyst", "support_agent", "researcher", "custom"]] = None
    model_type: Optional[Literal["gpt-5.4", "gpt-5.3", "gpt-40", "claude-sonnet"]] = None
    price: Optional[float] = Field(default=0, ge=0)
    project_id: Optional[str] = None


class AgentCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=1000)
    icon_url: Optional[str] = Field(default=None, max_length=500)
    instructions: Optional[str] = Field(default=None, max_length=10000)
    template_type: Optional[Literal["news_digest", "data_analyst", "support_agent", "researcher", "custom"]] = None
    model_type: Optional[Literal["gpt-5.4", "gpt-5.3", "gpt-40", "claude-sonnet"]] = None
    price: Optional[float] = Field(default=0, ge=0)
    project_id: Optional[str] = None


class AgentUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=1000)
    icon_url: Optional[str] = Field(default=None, max_length=500)
    instructions: Optional[str] = Field(default=None, max_length=10000)
    template_type: Optional[Literal["news_digest", "data_analyst", "support_agent", "researcher", "custom"]] = None
    model_type: Optional[Literal["gpt-5.4", "gpt-5.3", "gpt-40", "claude-sonnet"]] = None
    price: Optional[float] = Field(default=None, ge=0)
    current_step: Optional[int] = Field(default=None, ge=1, le=6)


class AgentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    icon_url: Optional[str] = None
    instructions: Optional[str] = None
    template_type: Optional[Literal["news_digest", "data_analyst", "support_agent", "researcher", "custom"]] = None
    model_type: Optional[Literal["gpt-5.4", "gpt-5.3", "gpt-40", "claude-sonnet"]] = None
    status: Literal["draft", "testing", "published", "archived"]
    current_step: int
    price: Optional[float] = None
    rating: Optional[float] = None
    project_id: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class AgentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AgentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class AgentTestRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    message: str = Field(..., max_length=5000)


class AgentTestResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    response: str
    model_used: str
    tokens_used: int


# Knowledge File Schemas
class KnowledgeFileCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    agent_id: str
    file_name: str = Field(..., max_length=255)
    file_type: Literal["pdf", "docx", "csv", "txt"]
    file_url: str = Field(..., max_length=500)
    file_size: int = Field(..., gt=0)


class KnowledgeFileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    agent_id: str
    file_name: str
    file_type: Literal["pdf", "docx", "csv", "txt"]
    file_url: str
    file_size: int
    processing_status: Literal["pending", "processing", "completed", "failed"]
    created_at: datetime


class KnowledgeFileListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[KnowledgeFileResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Marketplace Schemas
class MarketplaceAgentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    icon_url: Optional[str] = None
    template_type: Optional[Literal["news_digest", "data_analyst", "support_agent", "researcher", "custom"]] = None
    model_type: Optional[Literal["gpt-5.4", "gpt-5.3", "gpt-40", "claude-sonnet"]] = None
    price: Optional[float] = None
    rating: Optional[float] = None
    is_favorited: bool
    created_at: datetime


class MarketplaceListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[MarketplaceAgentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Favorite Schemas
class FavoriteCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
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
    total: int
    page: int
    page_size: int
    total_pages: int


# Project Schemas
class ProjectCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    description: Optional[str] = Field(default=None, max_length=1000)


class ProjectUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=1000)
    status: Optional[Literal["active", "completed", "archived"]] = None


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    status: Literal["active", "completed", "archived"]
    agent_count: int
    created_at: datetime
    updated_at: datetime


class ProjectListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ProjectResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Worklist Item Schemas
class WorklistItemCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(..., max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    agent_id: str
    priority: Optional[Literal["low", "medium", "high"]] = "medium"
    due_date: Optional[datetime] = None


class WorklistItemUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    status: Optional[Literal["pending", "in_progress", "completed", "failed"]] = None
    priority: Optional[Literal["low", "medium", "high"]] = None
    due_date: Optional[datetime] = None


class WorklistItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    description: Optional[str] = None
    agent_id: str
    agent_name: Optional[str] = None
    status: Literal["pending", "in_progress", "completed", "failed"]
    priority: Literal["low", "medium", "high"]
    due_date: Optional[datetime] = None
    is_overdue: bool
    created_at: datetime
    updated_at: datetime


class WorklistItemListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[WorklistItemResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_agents: int
    published_agents: int
    draft_agents: int
    total_projects: int
    pending_tasks: int
    completed_tasks: int
    total_favorites: int