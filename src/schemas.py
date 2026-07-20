from pydantic import BaseModel, Field, ConfigDict, field_validator
from typing import Optional, List, Literal, Any
from datetime import datetime

# Health check response
class HealthResponse(BaseModel):
    status: str = "healthy"

# Error response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# Ticket schemas
class TicketBase(BaseModel):
    account_id: str = Field(min_length=1, max_length=50)
    customer_segment: Literal["enterprise", "mid_market", "smb", "startup", "partner", "trial"]
    support_tier: Literal["premium", "professional", "standard", "community"]
    category: Literal["technical", "billing", "account_mgmt", "feature_request", "product_question", "integration", "security", "other"]
    subcategory: Optional[str] = Field(None, max_length=100)
    priority: Literal["critical_p1", "high_p2", "medium_p3", "low_p4"]
    title: str = Field(min_length=5, max_length=150)
    description: str = Field(min_length=20, max_length=5000)
    contact_name: str = Field(min_length=1, max_length=100)
    contact_email: str = Field(max_length=255)
    contact_phone: Optional[str] = Field(None, max_length=50)
    preferred_contact_method: Literal["email", "phone", "portal"] = "email"

    @field_validator('contact_email')
    def validate_email(cls, v):
        import re
        pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
        if not re.match(pattern, v):
            raise ValueError('Invalid email format')
        return v

class CreateTicketRequest(TicketBase):
    pass

class UpdateTicketRequest(BaseModel):
    priority: Optional[Literal["critical_p1", "high_p2", "medium_p3", "low_p4"]] = None
    assigned_to: Optional[str] = None
    category: Optional[Literal["technical", "billing", "account_mgmt", "feature_request", "product_question", "integration", "security", "other"]] = None
    subcategory: Optional[str] = Field(None, max_length=100)
    title: Optional[str] = Field(None, min_length=5, max_length=150)
    description: Optional[str] = Field(None, min_length=20, max_length=5000)

class TicketStatusUpdate(BaseModel):
    status: Literal["new", "assigned", "in_progress", "resolved", "closed", "reopened"]
    resolution_notes: Optional[str] = Field(None, max_length=2000)

class TicketResponse(TicketBase):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    ticket_number: str
    status: Literal["new", "assigned", "in_progress", "resolved", "closed", "reopened"]
    assigned_to: Optional[str] = None
    assigned_agent_name: Optional[str] = None
    sla_response_due: datetime
    sla_resolution_due: datetime
    sla_breach_at: Optional[datetime] = None
    is_overdue: bool
    age_hours: int
    resolution_notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime

# Agent schemas
class AgentBase(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    email: str = Field(max_length=255)
    team: str = Field(min_length=1, max_length=50)
    status: Literal["active", "inactive", "on_call"]
    specialties: List[Literal["technical", "billing", "account_mgmt", "feature_request", "product_question", "integration", "security", "other"]] = []
    max_concurrent_tickets: int = Field(default=10, ge=1, le=50)

    @field_validator('email')
    def validate_email(cls, v):
        import re
        pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
        if not re.match(pattern, v):
            raise ValueError('Invalid email format')
        return v

class CreateAgentRequest(AgentBase):
    pass

class UpdateAgentRequest(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=100)
    email: Optional[str] = Field(None, max_length=255)
    team: Optional[str] = Field(None, min_length=1, max_length=50)
    status: Optional[Literal["active", "inactive", "on_call"]] = None
    specialties: Optional[List[Literal["technical", "billing", "account_mgmt", "feature_request", "product_question", "integration", "security", "other"]]] = None
    max_concurrent_tickets: Optional[int] = Field(None, ge=1, le=50)

    @field_validator('email')
    def validate_email(cls, v):
        if v is None:
            return v
        import re
        pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
        if not re.match(pattern, v):
            raise ValueError('Invalid email format')
        return v

class AgentResponse(AgentBase):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    current_ticket_count: int
    workload_percentage: float
    created_at: datetime
    updated_at: datetime

# Workload schemas
class WorkloadResponse(BaseModel):
    agent_id: str
    current_tickets: int
    max_tickets: int
    workload_percentage: float
    tickets_by_status: dict[str, int]
    avg_resolution_time_hours: Optional[float] = None

# Queue schemas
class QueueResponse(BaseModel):
    name: str
    type: Literal["segment", "tier", "category", "escalation", "account"]
    count: int
    overdue_count: int
    avg_wait_time_minutes: int

# SLA schemas
class TierMetrics(BaseModel):
    ticket_count: int
    sla_met_percentage: float
    avg_response_time_minutes: int
    avg_resolution_time_hours: float
    breach_count: int

class SLAMetricsResponse(BaseModel):
    period: Literal["day", "week", "month"]
    total_tickets: int
    sla_met_percentage: float
    avg_response_time_minutes: int
    avg_resolution_time_hours: float
    breach_count: int
    metrics_by_tier: dict[str, TierMetrics]

# Paginated response schemas
class PaginatedTicketsResponse(BaseModel):
    data: List[TicketResponse]
    total: int
    page: int
    page_size: int
    total_pages: int

class PaginatedAgentsResponse(BaseModel):
    data: List[AgentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int

class QueuesResponse(BaseModel):
    queues: List[QueueResponse]