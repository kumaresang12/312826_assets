from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime

class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# Ticket schemas
class TicketCreateRequest(BaseModel):
    requester_name: str = Field(max_length=100)
    requester_email: str = Field(max_length=255)
    requester_phone: str = Field(max_length=20)
    department: str = Field(max_length=100)
    title: str = Field(max_length=100)
    description: str = Field(min_length=20, max_length=2000)
    primary_category: Literal[
        "hardware", "software", "network", "email_collaboration",
        "account_access", "security", "database", "mobile_devices",
        "printing", "other"
    ]
    secondary_category: Optional[str] = Field(None, max_length=100)
    affected_system: str = Field(max_length=200)
    impact: int = Field(ge=1)
    urgency: Optional[Literal["low", "medium", "high", "critical"]] = None
    business_impact: Optional[str] = Field(None, max_length=500)
    attempted_solutions: Optional[str] = Field(None, max_length=1000)
    preferred_contact: Optional[Literal["email", "phone", "teams"]] = None
    location: Optional[str] = Field(None, max_length=100)

class TicketUpdateRequest(BaseModel):
    status: Optional[Literal["open", "assigned", "in_progress", "resolved", "closed"]] = None
    priority: Optional[int] = Field(None, ge=1, le=5)
    assigned_agent_id: Optional[str] = None
    resolution_notes: Optional[str] = Field(None, max_length=2000)

class TicketResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    ticket_number: str
    requester_name: str
    requester_email: str
    requester_phone: str
    department: str
    title: str
    description: str
    primary_category: str
    secondary_category: Optional[str] = None
    affected_system: str
    impact: int
    urgency: Optional[str] = None
    business_impact: Optional[str] = None
    attempted_solutions: Optional[str] = None
    preferred_contact: Optional[str] = None
    location: Optional[str] = None
    status: str
    priority: int
    assigned_agent_id: Optional[str] = None
    assigned_agent_name: Optional[str] = None
    resolution_notes: Optional[str] = None
    sla_deadline: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

# Agent schemas
class AgentCreateRequest(BaseModel):
    name: str = Field(max_length=100)
    email: str = Field(max_length=255)
    team_id: str
    level: Literal["junior", "mid", "senior", "expert"]
    skills: Optional[dict[str, int]] = None

class AgentUpdateRequest(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    status: Optional[Literal["available", "busy", "offline"]] = None
    team_id: Optional[str] = None
    level: Optional[Literal["junior", "mid", "senior", "expert"]] = None
    skills: Optional[dict[str, int]] = None

class AgentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    name: str
    email: str
    status: str
    current_workload: int
    team_id: str
    team_name: str
    level: str
    skills: Optional[dict[str, Any]] = None
    created_at: datetime
    updated_at: datetime

# Team schemas
class TeamCreateRequest(BaseModel):
    name: str = Field(max_length=100)
    description: str = Field(max_length=500)

class TeamUpdateRequest(BaseModel):
    name: Optional[str] = Field(None, max_length=100)
    description: Optional[str] = Field(None, max_length=500)

class TeamResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    name: str
    description: str
    agent_count: int
    created_at: datetime
    updated_at: datetime

# Category schemas
class CategoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    name: str
    description: str
    subcategories: List[str]

# Assignment request
class AssignTicketRequest(BaseModel):
    agent_id: str