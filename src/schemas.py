from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal
from datetime import datetime

# Error Response
class ErrorResponse(BaseModel):
    status_code: int = Field(..., example=422)
    error_type: str = Field(..., example="validation_error")
    message: str = Field(..., example="Invalid input")
    details: Optional[dict] = None

# Ticket Schemas
class TicketBase(BaseModel):
    customer_id: str = Field(..., description="UUID of the customer")
    category: Literal["Technical Support", "Billing & Account Management", "General Inquiry", "Product Updates & Features"]
    description: str = Field(..., max_length=2000)
    priority: Literal["Critical", "High", "Medium", "Low"]
    channel: Literal["Chat", "Email", "Phone", "WhatsApp"]
    subject: Optional[str] = Field(None, max_length=200)

class TicketRequest(TicketBase):
    model_config = ConfigDict(from_attributes=True)

class TicketUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Optional[Literal["Created", "Assigned", "In Progress", "Resolved", "Escalated", "On Hold", "Closed"]] = None
    agent_id: Optional[str] = None
    priority: Optional[Literal["Critical", "High", "Medium", "Low"]] = None
    resolution_notes: Optional[str] = Field(None, max_length=2000)
    internal_notes: Optional[str] = Field(None, max_length=2000)

class TicketResponse(TicketBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    ticket_number: str
    agent_id: Optional[str] = None
    status: Literal["Created", "Assigned", "In Progress", "Resolved", "Escalated", "On Hold", "Closed"]
    resolution_notes: Optional[str] = None
    internal_notes: Optional[str] = None
    sla_due_at: Optional[datetime] = None
    sla_met: Optional[bool] = None
    csat_score: Optional[int] = Field(None, ge=1, le=5)
    customer_name: str
    agent_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime

# Agent Schemas
class AgentBase(BaseModel):
    name: str = Field(..., max_length=100)
    email: str = Field(..., max_length=150)
    status: Literal["Available", "Busy", "Break", "Offline"]
    max_concurrent_tickets: Optional[int] = Field(8, ge=1, le=20)
    skills: Optional[List[Literal["Technical Support", "Billing & Account Management", "General Inquiry", "Product Updates & Features"]]] = []

class AgentRequest(AgentBase):
    model_config = ConfigDict(from_attributes=True)

class AgentUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(None, max_length=100)
    email: Optional[str] = Field(None, max_length=150)
    status: Optional[Literal["Available", "Busy", "Break", "Offline"]] = None
    max_concurrent_tickets: Optional[int] = Field(None, ge=1, le=20)
    skills: Optional[List[Literal["Technical Support", "Billing & Account Management", "General Inquiry", "Product Updates & Features"]]] = None

class AgentResponse(AgentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    active_tickets: int
    avg_handle_time: Optional[float] = None
    csat_score: Optional[float] = None
    created_at: datetime
    updated_at: datetime

# Customer Schemas
class CustomerBase(BaseModel):
    name: str = Field(..., max_length=100)
    email: str = Field(..., max_length=150)
    phone: Optional[str] = Field(None, max_length=20)
    company: Optional[str] = Field(None, max_length=100)
    preferred_channel: Optional[Literal["Chat", "Email", "Phone", "WhatsApp"]] = None

class CustomerRequest(CustomerBase):
    model_config = ConfigDict(from_attributes=True)

class CustomerUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(None, max_length=100)
    email: Optional[str] = Field(None, max_length=150)
    phone: Optional[str] = Field(None, max_length=20)
    company: Optional[str] = Field(None, max_length=100)
    preferred_channel: Optional[Literal["Chat", "Email", "Phone", "WhatsApp"]] = None

class CustomerResponse(CustomerBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    customer_number: str
    total_tickets: int
    avg_csat: Optional[float] = None
    created_at: datetime
    updated_at: datetime

# Dashboard Stats Schema
class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_tickets: int = Field(..., ge=0)
    open_tickets: int = Field(..., ge=0)
    resolved_tickets: int = Field(..., ge=0)
    sla_compliance: float = Field(..., ge=0, le=100)
    avg_csat: Optional[float] = Field(None, ge=1, le=5)
    avg_response_time: Optional[float] = Field(None, ge=0)
    agents_online: int = Field(..., ge=0)
    agents_available: int = Field(..., ge=0)
    tickets_by_category: dict[str, int] = {}
    tickets_by_priority: dict[str, int] = {}