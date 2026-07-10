from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime

class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

class TicketBase(BaseModel):
    subject: str = Field(..., max_length=255)
    description: str
    status: Literal["open", "in_progress", "pending", "resolved", "closed"] = "open"
    priority: Literal["P1", "P2", "P3", "P4"]
    channel: Literal["slack", "teams", "whatsapp", "email", "web"]
    customer_email: str = Field(..., max_length=255)
    customer_name: str = Field(..., max_length=255)
    customer_tier: Optional[Literal["basic", "premium", "enterprise"]] = None
    assigned_to: Optional[str] = None
    team: Optional[str] = Field(None, max_length=100)
    tags: List[str] = Field(default_factory=list)

class CreateTicketRequest(BaseModel):
    subject: str = Field(..., max_length=255)
    description: str
    channel: Literal["slack", "teams", "whatsapp", "email", "web"]
    customer_email: str = Field(..., max_length=255)
    customer_name: str = Field(..., max_length=255)
    customer_tier: Optional[Literal["basic", "premium", "enterprise"]] = None
    priority: Optional[Literal["P1", "P2", "P3", "P4"]] = None
    tags: List[str] = Field(default_factory=list)

class UpdateTicketRequest(BaseModel):
    subject: Optional[str] = Field(None, max_length=255)
    description: Optional[str] = None
    status: Optional[Literal["open", "in_progress", "pending", "resolved", "closed"]] = None
    priority: Optional[Literal["P1", "P2", "P3", "P4"]] = None
    assigned_to: Optional[str] = None
    team: Optional[str] = Field(None, max_length=100)
    tags: Optional[List[str]] = None

class Ticket(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    ticket_number: str
    subject: str
    description: str
    status: Literal["open", "in_progress", "pending", "resolved", "closed"]
    priority: Literal["P1", "P2", "P3", "P4"]
    channel: Literal["slack", "teams", "whatsapp", "email", "web"]
    customer_email: str
    customer_name: str
    customer_tier: Optional[Literal["basic", "premium", "enterprise"]] = None
    assigned_to: Optional[str] = None
    assigned_agent_name: Optional[str] = None
    team: Optional[str] = None
    tags: List[str] = Field(default_factory=list)
    sla_status: Literal["GREEN", "YELLOW", "ORANGE", "RED", "BREACHED"]
    response_due_at: Optional[datetime] = None
    resolution_due_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

class CommentBase(BaseModel):
    content: str
    author_name: str = Field(..., max_length=255)
    author_type: Literal["agent", "customer", "system"]
    is_internal: bool = False

class CreateCommentRequest(CommentBase):
    pass

class Comment(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    ticket_id: str
    author_name: str
    author_type: Literal["agent", "customer", "system"]
    content: str
    is_internal: bool
    created_at: datetime

class AuditEvent(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    ticket_id: str
    event_type: Literal["created", "assigned", "status_changed", "priority_changed", "commented", "closed"]
    actor: str
    details: dict[str, Any]
    timestamp: datetime
    hash: str

class TicketDetail(Ticket):
    comments: List[Comment] = Field(default_factory=list)
    audit_events: List[AuditEvent] = Field(default_factory=list)

class AgentBase(BaseModel):
    name: str = Field(..., max_length=255)
    email: str = Field(..., max_length=255)
    status: Literal["active", "inactive", "busy", "away"] = "active"
    team: str = Field(..., max_length=100)
    skills: List[str]
    capacity_score: int = Field(default=80, ge=0, le=100)
    timezone: str = Field(default="UTC", max_length=50)

class CreateAgentRequest(BaseModel):
    name: str = Field(..., max_length=255)
    email: str = Field(..., max_length=255)
    team: str = Field(..., max_length=100)
    skills: List[str]
    capacity_score: int = Field(default=80, ge=0, le=100)
    timezone: str = Field(default="UTC", max_length=50)

class UpdateAgentRequest(BaseModel):
    name: Optional[str] = Field(None, max_length=255)
    status: Optional[Literal["active", "inactive", "busy", "away"]] = None
    team: Optional[str] = Field(None, max_length=100)
    skills: Optional[List[str]] = None
    capacity_score: Optional[int] = Field(None, ge=0, le=100)
    timezone: Optional[str] = Field(None, max_length=50)

class Agent(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    name: str
    email: str
    status: Literal["active", "inactive", "busy", "away"]
    team: str
    skills: List[str]
    capacity_score: int
    current_workload: int
    timezone: str
    created_at: datetime
    updated_at: datetime

class DashboardStats(BaseModel):
    total_tickets: int
    open_tickets: int
    overdue_tickets: int
    avg_response_time: float
    sla_compliance: float
    tickets_by_priority: dict[str, int]
    tickets_by_status: dict[str, int]
    agent_performance: List[dict[str, Any]] = Field(default_factory=list)

class SLAStatus(BaseModel):
    ticket_id: str
    ticket_number: str
    priority: Literal["P1", "P2", "P3", "P4"]
    status: Literal["open", "in_progress", "pending", "resolved", "closed"]
    response_due_at: Optional[datetime] = None
    resolution_due_at: Optional[datetime] = None
    sla_status: Literal["GREEN", "YELLOW", "ORANGE", "RED", "BREACHED"]
    time_remaining: int

class AssignTicketRequest(BaseModel):
    agent_id: str