from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime

# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# Comment schemas
class CommentCreateRequest(BaseModel):
    content: str = Field(min_length=1)
    author_type: Literal["customer", "agent"]
    author_name: Optional[str] = Field(None, max_length=255)
    is_internal: bool = False

class CommentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    content: str
    author_type: Literal["customer", "agent"]
    author_name: Optional[str] = None
    is_internal: bool
    created_at: datetime

# Ticket schemas
class TicketCreateRequest(BaseModel):
    requester_email: str = Field(max_length=255)
    requester_phone: str = Field(max_length=50)
    title: str = Field(min_length=5, max_length=100)
    description: str = Field(min_length=20)
    impact: Literal["single_user", "department", "organization", "revenue"]
    urgency: Literal["critical", "high", "medium", "low"]
    category: Optional[Literal["technical", "billing", "account", "other"]] = None
    subcategory: Optional[str] = Field(None, max_length=100)
    system_affected: Optional[str] = Field(None, max_length=255)
    error_codes: Optional[str] = None
    account_number: Optional[str] = Field(None, max_length=50)
    department: Optional[str] = Field(None, max_length=100)
    attachments: Optional[List[str]] = Field(None, max_items=5)

class TicketUpdateRequest(BaseModel):
    status: Optional[Literal["submitted", "acknowledged", "in_progress", "waiting_for_info", "resolved", "closed"]] = None
    assigned_team_id: Optional[str] = None
    assigned_agent: Optional[str] = Field(None, max_length=255)
    priority: Optional[Literal["critical", "high", "medium", "low"]] = None
    resolution: Optional[str] = None
    internal_notes: Optional[str] = None

class TicketResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    ticket_number: str
    requester_email: str
    requester_phone: Optional[str] = None
    title: str
    description: str
    status: Literal["submitted", "acknowledged", "in_progress", "waiting_for_info", "resolved", "closed"]
    impact: Literal["single_user", "department", "organization", "revenue"]
    urgency: Literal["critical", "high", "medium", "low"]
    priority: Literal["critical", "high", "medium", "low"]
    category: Optional[Literal["technical", "billing", "account", "other"]] = None
    subcategory: Optional[str] = None
    assigned_team_id: Optional[str] = None
    assigned_team_name: Optional[str] = None
    assigned_agent: Optional[str] = None
    sla_due_at: Optional[datetime] = None
    resolution: Optional[str] = None
    comments: Optional[List[CommentResponse]] = []
    created_at: datetime
    updated_at: datetime

# Escalation schemas
class EscalationRequest(BaseModel):
    reason: Literal["sla_breach", "complexity", "customer_request", "security_issue"]
    handoff_notes: str = Field(min_length=10)
    target_level: Optional[Literal[1, 2, 3]] = None

# Team schemas
class TeamCreateRequest(BaseModel):
    name: str = Field(max_length=255)
    category: Literal["technical", "billing", "account", "general"]
    capacity: int = Field(ge=1)
    coverage_hours: Optional[Literal["24x7", "business_hours"]] = "business_hours"
    escalation_level: Optional[Literal[1, 2, 3]] = None

class TeamUpdateRequest(BaseModel):
    name: Optional[str] = Field(None, max_length=255)
    capacity: Optional[int] = Field(None, ge=1)
    coverage_hours: Optional[Literal["24x7", "business_hours"]] = None
    escalation_level: Optional[Literal[1, 2, 3]] = None

class TeamResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    category: Literal["technical", "billing", "account", "general"]
    capacity: int
    current_workload: int
    coverage_hours: Optional[Literal["24x7", "business_hours"]] = "business_hours"
    escalation_level: Optional[Literal[1, 2, 3]] = None
    created_at: datetime
    updated_at: datetime

# Analytics schemas
class AnalyticsResponse(BaseModel):
    sla_compliance: float
    avg_resolution_time: float
    ticket_volume: int
    first_contact_resolution: float
    csat_score: Optional[float] = None
    escalation_rate: Optional[float] = None
    category_breakdown: Optional[dict[str, int]] = None
    team_performance: Optional[List[dict[str, Any]]] = None