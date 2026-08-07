from datetime import datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict, field_validator


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Ticket Schemas
class TicketCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    subject: str = Field(..., min_length=5, max_length=255)
    description: str = Field(..., min_length=10, max_length=5000)
    customer_id: str
    category_id: str
    priority: Optional[Literal["p1", "p2", "p3", "p4"]] = None
    source_channel: Literal["web", "email", "phone", "mobile"] = "web"


class TicketUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    subject: Optional[str] = Field(default=None, min_length=5, max_length=255)
    description: Optional[str] = Field(default=None, min_length=10, max_length=5000)
    category_id: Optional[str] = None
    priority: Optional[Literal["p1", "p2", "p3", "p4"]] = None


class TicketResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    ticket_number: str
    subject: str
    description: str
    status: Literal["new", "open", "in_progress", "waiting_on_customer", "escalated", "resolved", "closed"]
    priority: Literal["p1", "p2", "p3", "p4"]
    source_channel: Literal["web", "email", "phone", "mobile"]
    customer_id: str
    customer_name: Optional[str] = None
    assigned_agent_id: Optional[str] = None
    assigned_agent_name: Optional[str] = None
    category_id: str
    category_name: Optional[str] = None
    sla_due_at: Optional[datetime] = None
    sla_status: Optional[Literal["on_track", "warning", "critical", "breached"]] = None
    resolution_summary: Optional[str] = None
    resolution_category: Optional[Literal["bug_fix", "configuration", "user_education", "feature_request", "duplicate", "cannot_reproduce", "third_party_issue"]] = None
    resolved_at: Optional[datetime] = None
    closed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class TicketListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[TicketResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class AssignTicketRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    agent_id: str


class UpdateStatusRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Literal["new", "open", "in_progress", "waiting_on_customer", "escalated", "resolved", "closed"]
    resolution_summary: Optional[str] = Field(default=None, min_length=50, max_length=2000)
    resolution_category: Optional[Literal["bug_fix", "configuration", "user_education", "feature_request", "duplicate", "cannot_reproduce", "third_party_issue"]] = None


# Comment Schemas
class CommentCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    content: str = Field(..., min_length=1, max_length=5000)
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
    total: int


# Agent Schemas
class AgentCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=2, max_length=100)
    email: str = Field(..., max_length=255)
    tier: Literal["t1", "t2", "t3"]
    skills: List[str] = []
    max_queue_size: Optional[int] = Field(default=None, ge=1, le=20)
    is_available: bool = True

    @field_validator("skills", mode="before")
    @classmethod
    def validate_skills(cls, v):
        if v is None:
            return []
        return v


class AgentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, min_length=2, max_length=100)
    email: Optional[str] = Field(default=None, max_length=255)
    tier: Optional[Literal["t1", "t2", "t3"]] = None
    skills: Optional[List[str]] = None
    max_queue_size: Optional[int] = Field(default=None, ge=1, le=20)
    is_available: Optional[bool] = None


class AgentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    tier: Literal["t1", "t2", "t3"]
    skills: List[str]
    max_queue_size: int
    current_queue_count: int = 0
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


# Category Schemas
class CategoryCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=2, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    level: Literal[1, 2, 3]
    parent_id: Optional[str] = None
    default_priority: Optional[Literal["p1", "p2", "p3", "p4"]] = None


class CategoryUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, min_length=2, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    default_priority: Optional[Literal["p1", "p2", "p3", "p4"]] = None


class CategoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    level: int
    parent_id: Optional[str] = None
    parent_name: Optional[str] = None
    default_priority: Optional[Literal["p1", "p2", "p3", "p4"]] = None
    created_at: datetime
    updated_at: datetime


class CategoryListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[CategoryResponse]
    total: int


# Customer Schemas
class CustomerCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=2, max_length=100)
    email: str = Field(..., max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    company: Optional[str] = Field(default=None, max_length=100)
    tier: Literal["basic", "premium"] = "basic"


class CustomerUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, min_length=2, max_length=100)
    email: Optional[str] = Field(default=None, max_length=255)
    phone: Optional[str] = Field(default=None, max_length=20)
    company: Optional[str] = Field(default=None, max_length=100)
    tier: Optional[Literal["basic", "premium"]] = None


class CustomerResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    phone: Optional[str] = None
    company: Optional[str] = None
    tier: Literal["basic", "premium"]
    total_tickets: int = 0
    created_at: datetime
    updated_at: datetime


class CustomerListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[CustomerResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class TicketsByPriority(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    p1: int = 0
    p2: int = 0
    p3: int = 0
    p4: int = 0


class TicketsByStatus(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    new: int = 0
    open: int = 0
    in_progress: int = 0
    waiting_on_customer: int = 0
    escalated: int = 0
    resolved: int = 0
    closed: int = 0


class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_tickets: int
    open_tickets: int
    tickets_by_priority: TicketsByPriority
    tickets_by_status: TicketsByStatus
    sla_compliance_rate: float
    avg_resolution_hours: float
    available_agents: int
    total_agents: int