from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime

# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# Ticket Schemas
class TicketBase(BaseModel):
    title: str = Field(max_length=200)
    description: str = Field(max_length=5000)
    category: Literal[
        "billing_payments", "account_management", "technical_issues", 
        "service_interruption", "compliance_security", "onboarding_training",
        "feature_requests", "general_inquiry"
    ]
    priority: Literal["P1", "P2", "P3", "P4"]
    channel: Literal["phone", "email", "web_portal"]

class TicketCreateRequest(TicketBase):
    customer_id: str
    phone_number: Optional[str] = Field(None, max_length=20)
    email_address: Optional[str] = Field(None, max_length=100)

class TicketUpdateRequest(BaseModel):
    title: Optional[str] = Field(None, max_length=200)
    description: Optional[str] = Field(None, max_length=5000)
    status: Optional[Literal["open", "in_progress", "waiting_customer", "resolved", "closed"]] = None
    priority: Optional[Literal["P1", "P2", "P3", "P4"]] = None
    resolution_notes: Optional[str] = Field(None, max_length=2000)
    internal_notes: Optional[str] = Field(None, max_length=2000)

class TicketResponse(TicketBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    ticket_number: str
    status: Literal["open", "in_progress", "waiting_customer", "resolved", "closed"]
    customer_id: str
    assigned_to: Optional[str] = None
    tier: Literal["T1", "T2", "T3"]
    sla_response_due: Optional[datetime] = None
    sla_resolution_due: Optional[datetime] = None
    sla_breached: bool
    resolution_notes: Optional[str] = Field(None, max_length=2000)
    internal_notes: Optional[str] = Field(None, max_length=2000)
    phone_number: Optional[str] = Field(None, max_length=20)
    email_address: Optional[str] = Field(None, max_length=100)
    created_at: datetime
    updated_at: datetime

# Agent Schemas
class AgentBase(BaseModel):
    name: str = Field(max_length=100)
    email: str = Field(max_length=100)
    tier: Literal["T1", "T2", "T3"]
    team: str = Field(max_length=50)
    skills: List[Literal[
        "billing_payments", "account_management", "technical_issues",
        "service_interruption", "compliance_security", "onboarding_training", 
        "feature_requests", "general_inquiry"
    ]]
    max_capacity: int = Field(default=10, ge=1, le=50)
    is_available: bool = True

class AgentCreateRequest(AgentBase):
    pass

class AgentUpdateRequest(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    email: Optional[str] = Field(None, max_length=100)
    tier: Optional[Literal["T1", "T2", "T3"]] = None
    team: Optional[str] = Field(None, max_length=50)
    skills: Optional[List[Literal[
        "billing_payments", "account_management", "technical_issues",
        "service_interruption", "compliance_security", "onboarding_training",
        "feature_requests", "general_inquiry"
    ]]] = None
    max_capacity: Optional[int] = Field(None, ge=1, le=50)
    is_available: Optional[bool] = None

class AgentResponse(AgentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    current_tickets: int
    created_at: datetime
    updated_at: datetime

# Customer Schemas
class CustomerBase(BaseModel):
    name: str = Field(max_length=100)
    email: str = Field(max_length=100)
    tier: Literal["basic", "premium", "enterprise"]

class CustomerCreateRequest(CustomerBase):
    phone: Optional[str] = Field(None, max_length=20)
    company: Optional[str] = Field(None, max_length=100)
    account_manager_id: Optional[str] = None

class CustomerUpdateRequest(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    email: Optional[str] = Field(None, max_length=100)
    phone: Optional[str] = Field(None, max_length=20)
    company: Optional[str] = Field(None, max_length=100)
    tier: Optional[Literal["basic", "premium", "enterprise"]] = None
    account_manager_id: Optional[str] = None

class CustomerResponse(CustomerBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    phone: Optional[str] = None
    company: Optional[str] = None
    account_manager_id: Optional[str] = None
    total_tickets: int
    created_at: datetime
    updated_at: datetime

# Assignment Request
class TicketAssignRequest(BaseModel):
    agent_id: str

# Escalation Request
class TicketEscalateRequest(BaseModel):
    reason: str = Field(max_length=500)
    target_tier: Optional[Literal["T2", "T3"]] = None