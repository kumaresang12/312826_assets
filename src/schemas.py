from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime

# Health Response
class HealthResponse(BaseModel):
    status: str

# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# Ticket Schemas
class TicketBase(BaseModel):
    subject: str = Field(max_length=200)
    description: str = Field(max_length=2000)
    customer_email: str = Field(max_length=100)
    customer_name: Optional[str] = Field(max_length=100, default=None)
    priority: Literal["P1", "P2", "P3", "P4"]
    customer_tier: Literal["ENTERPRISE", "PREMIUM", "STANDARD", "FREE"]
    category: Literal["TECHNICAL", "BILLING", "GENERAL", "ONBOARDING"]
    source: Literal["EMAIL", "WEB_FORM", "CHAT", "PHONE", "API"] = "WEB_FORM"

class TicketCreateRequest(TicketBase):
    pass

class TicketUpdateRequest(BaseModel):
    status: Optional[Literal["NEW", "OPEN", "IN_PROGRESS", "PENDING_CUSTOMER_RESPONSE", "ESCALATED", "RESOLVED", "CLOSED"]] = None
    priority: Optional[Literal["P1", "P2", "P3", "P4"]] = None
    assigned_agent_id: Optional[str] = None
    resolution_notes: Optional[str] = Field(max_length=2000, default=None)

class TicketAssignRequest(BaseModel):
    assigned_agent_id: str

class TicketEscalateRequest(BaseModel):
    reason: str = Field(max_length=500)
    target_tier: Optional[Literal["L2", "L3"]] = None

class TicketResponse(TicketBase):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    ticket_number: str
    status: Literal["NEW", "OPEN", "IN_PROGRESS", "PENDING_CUSTOMER_RESPONSE", "ESCALATED", "RESOLVED", "CLOSED"] = "NEW"
    assigned_agent_id: Optional[str] = None
    assigned_agent_name: Optional[str] = None
    tier: Optional[Literal["L1", "L2", "L3"]] = None
    resolution_notes: Optional[str] = None
    sla_breach_at: Optional[datetime] = None
    is_overdue: bool
    created_at: datetime
    updated_at: datetime

class TicketListResponse(BaseModel):
    items: List[TicketResponse]
    total: int
    page: int
    page_size: int

# Agent Schemas
class AgentBase(BaseModel):
    name: str = Field(max_length=100)
    email: str = Field(max_length=100)
    tier: Literal["L1", "L2", "L3"]
    specialties: Optional[List[Literal["TECHNICAL", "BILLING", "GENERAL", "ONBOARDING"]]] = []

class AgentCreateRequest(AgentBase):
    pass

class AgentUpdateRequest(BaseModel):
    name: Optional[str] = Field(max_length=100, default=None)
    status: Optional[Literal["AVAILABLE", "BUSY", "OFFLINE"]] = None
    tier: Optional[Literal["L1", "L2", "L3"]] = None
    specialties: Optional[List[Literal["TECHNICAL", "BILLING", "GENERAL", "ONBOARDING"]]] = None

class AgentResponse(AgentBase):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    status: Literal["AVAILABLE", "BUSY", "OFFLINE"] = "AVAILABLE"
    active_tickets: int
    created_at: datetime
    updated_at: datetime

# Dashboard Schemas
class DashboardStatsResponse(BaseModel):
    total_tickets: int
    new_tickets: int
    in_progress_tickets: int
    overdue_tickets: int
    avg_response_time_hours: float
    sla_compliance_rate: float
    tickets_by_priority: Optional[dict[str, int]] = None

class SlaStatusResponse(BaseModel):
    ticket_id: str
    ticket_number: str
    priority: Literal["P1", "P2", "P3", "P4"]
    time_remaining_minutes: int
    is_breach_risk: bool
    customer_name: Optional[str] = None