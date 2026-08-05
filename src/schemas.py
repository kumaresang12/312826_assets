from datetime import datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict, EmailStr


# Enums as Literals
ChannelType = Literal["email", "web_portal", "live_chat", "phone", "slack", "api"]
StatusType = Literal["new", "assigned", "in_progress", "pending_customer", "pending_internal", "escalated", "resolved", "closed", "reopened"]
CategoryType = Literal["technical_issues", "account_billing", "access_security", "feature_requests", "how_to_training", "data_content", "outage_incident"]
PriorityType = Literal["p1", "p2", "p3", "p4"]
SupportTierType = Literal["l1", "l2", "l3"]
AgentTierType = Literal["l1", "l2", "l3"]
TeamType = Literal["general_support", "technical", "billing", "security", "data_ops", "product"]


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Ticket Schemas
class TicketCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    subject: str = Field(..., max_length=200)
    description: str = Field(..., max_length=5000)
    customer_name: str = Field(..., max_length=100)
    customer_email: EmailStr = Field(..., max_length=255)
    customer_phone: Optional[str] = Field(default=None, max_length=20)
    channel: ChannelType
    category: Optional[CategoryType] = None
    priority: Optional[PriorityType] = None


class TicketUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    subject: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=5000)
    status: Optional[StatusType] = None
    category: Optional[CategoryType] = None
    priority: Optional[PriorityType] = None
    tags: Optional[List[str]] = None


class TicketResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    ticket_number: str
    subject: str
    description: str
    customer_name: str
    customer_email: str
    customer_phone: Optional[str] = None
    channel: ChannelType
    status: StatusType
    category: Optional[CategoryType] = None
    priority: PriorityType
    support_tier: SupportTierType
    assigned_agent_id: Optional[str] = None
    assigned_agent_name: Optional[str] = None
    tags: List[str] = []
    resolution_notes: Optional[str] = None
    sla_response_at: Optional[datetime] = None
    sla_resolution_at: Optional[datetime] = None
    first_response_at: Optional[datetime] = None
    resolved_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class TicketListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TicketResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Comment Schemas
class CommentCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    content: str = Field(..., max_length=2000)
    author_name: str = Field(..., max_length=100)
    is_internal: bool = False


class CommentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    ticket_id: str
    content: str
    author_name: str
    is_internal: bool
    created_at: datetime


class CommentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[CommentResponse]


# Agent Schemas
class AgentCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., max_length=100)
    email: EmailStr = Field(..., max_length=255)
    tier: AgentTierType
    team: TeamType
    max_tickets: int = Field(default=10, ge=1, le=50)
    skills: List[str] = []


class AgentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, max_length=100)
    tier: Optional[AgentTierType] = None
    team: Optional[TeamType] = None
    max_tickets: Optional[int] = Field(default=None, ge=1, le=50)
    skills: Optional[List[str]] = None
    is_available: Optional[bool] = None


class AgentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    tier: AgentTierType
    team: TeamType
    max_tickets: int
    current_tickets: int
    skills: List[str]
    is_available: bool
    created_at: datetime
    updated_at: datetime


class AgentListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AgentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_open_tickets: int
    tickets_by_status: dict[str, int]
    tickets_by_priority: dict[str, int]
    sla_at_risk_count: int
    avg_response_time_hours: Optional[float] = None
    avg_resolution_time_hours: Optional[float] = None
    tickets_resolved_today: int
    tickets_created_today: int


# Request Bodies for Actions
class AssignTicketRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    agent_id: str


class EscalateTicketRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    reason: str = Field(..., max_length=500)


class ResolveTicketRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    resolution_notes: str = Field(..., max_length=2000)