from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime

class TicketBase(BaseModel):
    title: str = Field(max_length=200)
    description: str
    priority: Literal['p1', 'p2', 'p3', 'p4']
    category: str = Field(max_length=100)
    subcategory: Optional[str] = Field(max_length=100, default=None)
    customer_id: str
    channel: Literal['email', 'chat', 'phone', 'social_media', 'api', 'portal'] = 'portal'
    contact_email: Optional[str] = Field(default=None)
    contact_phone: Optional[str] = Field(max_length=20, default=None)
    tags: Optional[List[str]] = Field(default=[])

class TicketCreateRequest(TicketBase):
    pass

class TicketUpdateRequest(BaseModel):
    title: Optional[str] = Field(max_length=200, default=None)
    description: Optional[str] = Field(default=None)
    priority: Optional[Literal['p1', 'p2', 'p3', 'p4']] = Field(default=None)
    category: Optional[str] = Field(max_length=100, default=None)
    subcategory: Optional[str] = Field(max_length=100, default=None)
    status: Optional[Literal['new', 'open', 'in_progress', 'waiting', 'resolved', 'closed']] = Field(default=None)
    assigned_to: Optional[str] = Field(default=None)
    tags: Optional[List[str]] = Field(default=None)

class TicketResponse(TicketBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    ticket_number: str
    status: Literal['new', 'open', 'in_progress', 'waiting', 'resolved', 'closed']
    customer_name: str
    customer_tier: Literal['enterprise', 'premium', 'standard', 'trial']
    assigned_to: Optional[str] = None
    assigned_agent_name: Optional[str] = None
    sla_due_at: Optional[datetime] = None
    sla_breached: bool
    resolution_category: Optional[Literal['self_service', 'technical_fix', 'billing_adjustment', 'escalation', 'other']] = None
    resolution_notes: Optional[str] = None
    resolved_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

class AgentBase(BaseModel):
    name: str = Field(max_length=100)
    email: str = Field(max_length=255)
    phone: Optional[str] = Field(max_length=20, default=None)
    skills: Optional[List[str]] = Field(default=[])
    max_concurrent_tickets: int = Field(ge=1, le=50, default=10)

class AgentCreateRequest(AgentBase):
    pass

class AgentUpdateRequest(BaseModel):
    name: Optional[str] = Field(max_length=100, default=None)
    phone: Optional[str] = Field(max_length=20, default=None)
    skills: Optional[List[str]] = Field(default=None)
    max_concurrent_tickets: Optional[int] = Field(ge=1, le=50, default=None)
    status: Optional[Literal['active', 'inactive']] = Field(default=None)

class AgentResponse(AgentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal['active', 'inactive']
    current_ticket_count: int
    last_active_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

class CustomerBase(BaseModel):
    name: str = Field(max_length=200)
    email: str = Field(max_length=255)
    company: Optional[str] = Field(max_length=200, default=None)
    tier: Literal['enterprise', 'premium', 'standard', 'trial']
    phone: Optional[str] = Field(max_length=20, default=None)

class CustomerCreateRequest(CustomerBase):
    pass

class CustomerUpdateRequest(BaseModel):
    name: Optional[str] = Field(max_length=200, default=None)
    company: Optional[str] = Field(max_length=200, default=None)
    tier: Optional[Literal['enterprise', 'premium', 'standard', 'trial']] = Field(default=None)
    phone: Optional[str] = Field(max_length=20, default=None)
    status: Optional[Literal['active', 'inactive', 'churned']] = Field(default=None)

class CustomerResponse(CustomerBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal['active', 'inactive', 'churned']
    total_tickets: int
    open_tickets: int
    created_at: datetime
    updated_at: datetime

class AssignTicketRequest(BaseModel):
    assigned_to: str

class ResolveTicketRequest(BaseModel):
    resolution_category: Literal['self_service', 'technical_fix', 'billing_adjustment', 'escalation', 'other']
    resolution_notes: str = Field(min_length=10)

class TierSLAMetrics(BaseModel):
    total_tickets: int
    sla_met: int
    sla_breached: int
    compliance_rate: float

class AgentPerformance(BaseModel):
    agent_id: str
    agent_name: str
    tickets_handled: int
    avg_resolution_hours: float
    sla_compliance_rate: float

class TicketVolume(BaseModel):
    date: str
    created: int
    resolved: int
    p1: int
    p2: int
    p3: int
    p4: int

class AnalyticsSummary(BaseModel):
    total_tickets: int
    open_tickets: int
    resolved_tickets: int
    avg_resolution_time_hours: float
    sla_compliance_rate: float

class SLAMetrics(BaseModel):
    enterprise: TierSLAMetrics
    premium: TierSLAMetrics
    standard: TierSLAMetrics
    trial: TierSLAMetrics

class AnalyticsResponse(BaseModel):
    summary: AnalyticsSummary
    sla_metrics: SLAMetrics
    agent_performance: List[AgentPerformance]
    ticket_volumes: List[TicketVolume]

class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None