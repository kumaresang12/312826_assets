from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal
from datetime import datetime

class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None

# Ticket schemas
class TicketBase(BaseModel):
    title: str = Field(..., max_length=255)
    description: str
    category: Literal["Technical", "Billing", "Account"]
    priority: Literal["P1", "P2", "P3", "P4"]
    customer_name: Optional[str] = Field(None, max_length=255)
    customer_email: str = Field(..., max_length=255)

class TicketRequest(TicketBase):
    pass

class TicketUpdateRequest(BaseModel):
    title: Optional[str] = Field(None, max_length=255)
    description: Optional[str] = None
    category: Optional[Literal["Technical", "Billing", "Account"]] = None
    priority: Optional[Literal["P1", "P2", "P3", "P4"]] = None
    status: Optional[Literal["CREATED", "SUBMITTED", "ASSIGNED", "IN_PROGRESS", "ON_HOLD", "RESOLVED", "CLOSED", "REJECTED"]] = None
    resolution: Optional[str] = None
    assigned_to: Optional[str] = None

class TicketResponse(TicketBase):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    ticket_number: str
    status: Literal["CREATED", "SUBMITTED", "ASSIGNED", "IN_PROGRESS", "ON_HOLD", "RESOLVED", "CLOSED", "REJECTED"]
    resolution: Optional[str] = None
    assigned_to: Optional[str] = None
    assigned_agent_name: Optional[str] = None
    sla_deadline: Optional[datetime] = None
    is_overdue: bool
    created_at: datetime
    updated_at: datetime

class TicketAssignRequest(BaseModel):
    agent_id: str

# Agent schemas
class AgentBase(BaseModel):
    name: str = Field(..., max_length=255)
    email: str = Field(..., max_length=255)
    category: Literal["Technical", "Billing", "Account"]
    tier: int = Field(..., ge=1, le=3)

class AgentRequest(AgentBase):
    pass

class AgentUpdateRequest(BaseModel):
    name: Optional[str] = Field(None, max_length=255)
    category: Optional[Literal["Technical", "Billing", "Account"]] = None
    tier: Optional[int] = Field(None, ge=1, le=3)
    status: Optional[Literal["AVAILABLE", "BUSY", "OFFLINE"]] = None

class AgentResponse(AgentBase):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    status: Literal["AVAILABLE", "BUSY", "OFFLINE"]
    active_tickets: int
    created_at: datetime
    updated_at: datetime

# Knowledge Article schemas
class KnowledgeArticleBase(BaseModel):
    title: str = Field(..., max_length=255)
    content: str
    category: Literal["Technical", "Billing", "Account"]
    tags: Optional[List[str]] = []

class KnowledgeArticleRequest(KnowledgeArticleBase):
    status: Optional[Literal["DRAFT", "PUBLISHED", "ARCHIVED"]] = "DRAFT"

class KnowledgeArticleUpdateRequest(BaseModel):
    title: Optional[str] = Field(None, max_length=255)
    content: Optional[str] = None
    category: Optional[Literal["Technical", "Billing", "Account"]] = None
    tags: Optional[List[str]] = None
    status: Optional[Literal["DRAFT", "PUBLISHED", "ARCHIVED"]] = None

class KnowledgeArticleResponse(KnowledgeArticleBase):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    status: Literal["DRAFT", "PUBLISHED", "ARCHIVED"]
    view_count: int
    created_at: datetime
    updated_at: datetime

# Dashboard schemas
class DashboardStatsResponse(BaseModel):
    total_tickets: int
    open_tickets: int
    overdue_tickets: int
    avg_resolution_time_hours: float
    sla_compliance_rate: float
    tickets_by_category: dict[str, int]
    tickets_by_status: dict[str, int]
    agent_utilization: float