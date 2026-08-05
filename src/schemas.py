from datetime import datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict, EmailStr


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Product Schemas
class ProductBase(BaseModel):
    name: str = Field(..., max_length=255)
    description: Optional[str] = Field(None, max_length=1000)
    current_version: Optional[str] = Field(None, max_length=50)
    modules: Optional[List[str]] = None
    is_active: bool = True


class ProductCreate(ProductBase):
    pass


class ProductUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=255)
    description: Optional[str] = Field(None, max_length=1000)
    current_version: Optional[str] = Field(None, max_length=50)
    modules: Optional[List[str]] = None
    is_active: Optional[bool] = None


class ProductResponse(ProductBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    ticket_count: int = 0
    created_at: datetime
    updated_at: datetime


# Agent Schemas
class AgentBase(BaseModel):
    name: str = Field(..., max_length=255)
    email: str = Field(..., max_length=255)
    phone: Optional[str] = Field(None, max_length=20)
    role: Literal["agent", "supervisor"]
    is_active: bool = True


class AgentCreate(AgentBase):
    pass


class AgentUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=255)
    email: Optional[str] = Field(None, max_length=255)
    phone: Optional[str] = Field(None, max_length=20)
    role: Optional[Literal["agent", "supervisor"]] = None
    is_active: Optional[bool] = None


class AgentResponse(AgentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    assigned_ticket_count: int = 0
    created_at: datetime
    updated_at: datetime


# Comment Schemas
class CommentBase(BaseModel):
    content: str = Field(..., max_length=2000)
    author_name: str = Field(..., max_length=255)
    is_internal: bool = False


class CommentCreate(CommentBase):
    pass


class CommentResponse(CommentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    ticket_id: str
    created_at: datetime


# Ticket Schemas
CategoryType = Literal[
    "Technical Issue",
    "Feature Request",
    "Account/Billing",
    "Integration",
    "Performance",
    "Security",
    "Other"
]

SeverityType = Literal["Critical", "High", "Medium", "Low"]

StatusType = Literal[
    "NEW",
    "PENDING_SUPERVISOR",
    "SUPERVISOR_APPROVED",
    "SUPERVISOR_REJECTED",
    "ESCALATED",
    "READY_FOR_AGENT",
    "IN_PROGRESS",
    "RESOLVED",
    "CLOSED"
]

PriorityLabelType = Literal["P1-A", "P1-B", "P2-A", "P2-B", "P3-A", "P3-B", "P4"]

SupervisorReviewStatusType = Literal["PENDING", "APPROVED", "REJECTED", "ESCALATED"]

CustomerFacingStatusType = Literal["Submitted", "Under Review", "In Progress", "Resolved", "Closed"]


class TicketBase(BaseModel):
    title: str = Field(..., max_length=255)
    description: str = Field(..., max_length=5000)
    category: CategoryType
    severity: SeverityType
    product_id: str
    product_version: Optional[str] = Field(None, max_length=50)
    product_module: Optional[str] = Field(None, max_length=100)
    reporter_name: str = Field(..., max_length=255)
    reporter_email: str = Field(..., max_length=255)
    reporter_phone: Optional[str] = Field(None, max_length=20)
    screenshot_urls: Optional[List[str]] = Field(None, max_items=5)


class TicketCreate(TicketBase):
    pass


class TicketUpdate(BaseModel):
    title: Optional[str] = Field(None, max_length=255)
    description: Optional[str] = Field(None, max_length=5000)
    category: Optional[CategoryType] = None
    severity: Optional[SeverityType] = None
    product_id: Optional[str] = None
    product_version: Optional[str] = Field(None, max_length=50)
    product_module: Optional[str] = Field(None, max_length=100)
    resolution_summary: Optional[str] = Field(None, max_length=2000)


class TicketResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    ticket_number: str
    title: str
    description: str
    category: CategoryType
    severity: SeverityType
    product_id: str
    product_name: Optional[str] = None
    product_version: Optional[str] = None
    product_module: Optional[str] = None
    reporter_name: str
    reporter_email: str
    reporter_phone: Optional[str] = None
    screenshot_urls: Optional[List[str]] = None
    status: StatusType
    customer_facing_status: CustomerFacingStatusType
    priority_score: int
    priority_label: PriorityLabelType
    requires_supervisor_review: bool
    sla_hours_first_response: float
    sla_hours_resolution: float
    assigned_agent_id: Optional[str] = None
    assigned_agent_name: Optional[str] = None
    supervisor_review_status: Optional[SupervisorReviewStatusType] = None
    supervisor_review_notes: Optional[str] = None
    supervisor_reviewer_id: Optional[str] = None
    supervisor_reviewed_at: Optional[datetime] = None
    resolution_summary: Optional[str] = None
    first_response_at: Optional[datetime] = None
    resolved_at: Optional[datetime] = None
    closed_at: Optional[datetime] = None
    waiting_time_minutes: int
    is_sla_breached: bool
    created_at: datetime
    updated_at: datetime


# Request Bodies
class AssignTicketRequest(BaseModel):
    agent_id: str


class TransitionTicketRequest(BaseModel):
    new_status: StatusType
    resolution_summary: Optional[str] = Field(None, max_length=2000)


class SupervisorReviewCreate(BaseModel):
    decision: Literal["APPROVE", "REJECT", "ESCALATE"]
    reviewer_id: str
    notes: Optional[str] = Field(None, max_length=1000)
    assign_to_agent_id: Optional[str] = None


# Pagination Responses
class PaginatedTicketResponse(BaseModel):
    items: List[TicketResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedAgentResponse(BaseModel):
    items: List[AgentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PaginatedProductResponse(BaseModel):
    items: List[ProductResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class CommentListResponse(BaseModel):
    items: List[CommentResponse]
    total: int


# Dashboard Stats
class TicketsByPriority(BaseModel):
    P1_A: int = Field(0, alias="P1-A")
    P1_B: int = Field(0, alias="P1-B")
    P2_A: int = Field(0, alias="P2-A")
    P2_B: int = Field(0, alias="P2-B")
    P3_A: int = Field(0, alias="P3-A")
    P3_B: int = Field(0, alias="P3-B")
    P4: int = 0

    model_config = ConfigDict(populate_by_name=True)


class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_tickets: int
    open_tickets: int
    pending_review: int
    in_progress: int
    resolved_today: int
    sla_breached: int
    tickets_by_priority: dict[str, int]
    tickets_by_status: dict[str, int]
    avg_first_response_hours: float
    avg_resolution_hours: float