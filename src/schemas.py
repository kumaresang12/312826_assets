from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime

class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# Ticket schemas
class TicketBase(BaseModel):
    customer_id: str
    title: str = Field(max_length=200)
    description: str
    severity: Literal['low', 'medium', 'high', 'critical']
    impact: Literal['low', 'medium', 'high', 'critical']
    channel: Literal['phone', 'email', 'web', 'chat'] = 'web'
    attachments: Optional[List[str]] = None

class CreateTicketRequest(TicketBase):
    pass

class UpdateTicketRequest(BaseModel):
    title: Optional[str] = Field(None, max_length=200)
    description: Optional[str] = None
    status: Optional[Literal['new', 'assigned', 'in_progress', 'pending_customer', 'escalated', 'resolved', 'closed']] = None
    resolution: Optional[str] = None
    assigned_to: Optional[str] = None

class TicketResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    ticket_number: str
    customer_id: str
    customer_name: str
    customer_tier: Literal['platinum', 'gold', 'silver', 'bronze']
    title: str = Field(max_length=200)
    description: str
    status: Literal['new', 'assigned', 'in_progress', 'pending_customer', 'escalated', 'resolved', 'closed']
    priority: Literal['P1', 'P2', 'P3', 'P4']
    severity: Literal['low', 'medium', 'high', 'critical']
    impact: Literal['low', 'medium', 'high', 'critical']
    channel: Literal['phone', 'email', 'web', 'chat']
    assigned_to: Optional[str] = None
    assigned_agent_name: Optional[str] = None
    resolution: Optional[str] = None
    sla_breach_at: Optional[datetime] = None
    sla_status: Literal['on_track', 'at_risk', 'breached']
    attachments: Optional[List[str]] = None
    created_at: datetime
    updated_at: datetime

# Customer schemas
class CustomerBase(BaseModel):
    name: str = Field(max_length=100)
    email: str = Field(max_length=255)
    phone: Optional[str] = Field(None, max_length=20)
    company: str = Field(max_length=100)
    account_tier: Literal['platinum', 'gold', 'silver', 'bronze']

class CreateCustomerRequest(CustomerBase):
    pass

class UpdateCustomerRequest(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    email: Optional[str] = Field(None, max_length=255)
    phone: Optional[str] = Field(None, max_length=20)
    company: Optional[str] = Field(None, max_length=100)
    account_tier: Optional[Literal['platinum', 'gold', 'silver', 'bronze']] = None

class CustomerResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str = Field(max_length=100)
    email: str = Field(max_length=255)
    phone: Optional[str] = Field(None, max_length=20)
    company: str = Field(max_length=100)
    account_tier: Literal['platinum', 'gold', 'silver', 'bronze']
    total_tickets: int
    open_tickets: int
    created_at: datetime
    updated_at: datetime

# Agent schemas
class AgentBase(BaseModel):
    name: str = Field(max_length=100)
    email: str = Field(max_length=255)
    role: Literal['agent', 'senior_agent', 'team_lead', 'manager']
    skills: Optional[List[str]] = None

class CreateAgentRequest(AgentBase):
    pass

class UpdateAgentRequest(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    email: Optional[str] = Field(None, max_length=255)
    role: Optional[Literal['agent', 'senior_agent', 'team_lead', 'manager']] = None
    status: Optional[Literal['active', 'inactive', 'busy']] = None
    skills: Optional[List[str]] = None

class AgentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str = Field(max_length=100)
    email: str = Field(max_length=255)
    role: Literal['agent', 'senior_agent', 'team_lead', 'manager']
    status: Literal['active', 'inactive', 'busy']
    skills: Optional[List[str]] = None
    active_tickets: int
    total_resolved: int
    avg_resolution_time: Optional[float] = None
    created_at: datetime
    updated_at: datetime

class AssignTicketRequest(BaseModel):
    assigned_to: str