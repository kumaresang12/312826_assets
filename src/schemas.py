from pydantic import BaseModel, Field, ConfigDict, field_validator
from typing import Optional, List, Literal, Any
from datetime import datetime
from decimal import Decimal

# Error Response Schema
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# Customer Schemas
class CustomerBase(BaseModel):
    name: str = Field(max_length=200)
    email: str = Field(max_length=255)
    phone: Optional[str] = Field(None, max_length=50)
    company: str = Field(max_length=200)
    department: Optional[str] = Field(None, max_length=100)
    title: Optional[str] = Field(None, max_length=100)
    tier: Literal['Enterprise', 'Premium', 'Standard', 'Basic']
    contract_type: Optional[str] = Field(None, max_length=100)
    industry: Optional[str] = Field(None, max_length=100)
    annual_revenue: Optional[Decimal] = Field(None, ge=0)
    health_score: Optional[int] = Field(None, ge=0, le=100)

    @field_validator('email')
    @classmethod
    def validate_email(cls, v):
        if '@' not in v:
            raise ValueError('Invalid email format')
        return v

class CustomerCreateRequest(CustomerBase):
    model_config = ConfigDict(from_attributes=True)

class CustomerUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(None, max_length=200)
    email: Optional[str] = Field(None, max_length=255)
    phone: Optional[str] = Field(None, max_length=50)
    company: Optional[str] = Field(None, max_length=200)
    department: Optional[str] = Field(None, max_length=100)
    title: Optional[str] = Field(None, max_length=100)
    tier: Optional[Literal['Enterprise', 'Premium', 'Standard', 'Basic']] = None
    contract_type: Optional[str] = Field(None, max_length=100)
    industry: Optional[str] = Field(None, max_length=100)
    annual_revenue: Optional[Decimal] = Field(None, ge=0)
    health_score: Optional[int] = Field(None, ge=0, le=100)

    @field_validator('email')
    @classmethod
    def validate_email(cls, v):
        if v and '@' not in v:
            raise ValueError('Invalid email format')
        return v

class CustomerResponse(CustomerBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    total_tickets: int
    open_tickets: int
    created_at: datetime
    updated_at: datetime

# Ticket Schemas
class TicketBase(BaseModel):
    customer_id: str
    issue_summary: str = Field(max_length=500)
    description: Optional[str] = None
    priority: Literal['P1', 'P2', 'P3', 'P4']
    product_category: Literal['CORE', 'APP', 'INT', 'INFRA', 'DATA', 'SEC']
    affected_users_count: Optional[int] = Field(None, ge=0)
    revenue_impact_per_hour: Optional[Decimal] = Field(None, ge=0)
    workaround_attempted: Optional[str] = Field(None, max_length=1000)
    environment: Optional[Literal['production', 'staging', 'development']] = None
    product_version: Optional[str] = Field(None, max_length=50)

class TicketCreateRequest(TicketBase):
    model_config = ConfigDict(from_attributes=True)

class TicketUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Optional[Literal['open', 'in_progress', 'resolved', 'closed']] = None
    assigned_team: Optional[str] = Field(None, max_length=100)
    assigned_agent: Optional[str] = Field(None, max_length=100)
    priority: Optional[Literal['P1', 'P2', 'P3', 'P4']] = None
    resolution_notes: Optional[str] = Field(None, max_length=2000)
    internal_notes: Optional[str] = Field(None, max_length=2000)

class TicketResponse(TicketBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    ticket_number: str
    customer_name: str
    customer_tier: Literal['Enterprise', 'Premium', 'Standard', 'Basic']
    status: Literal['open', 'in_progress', 'resolved', 'closed']
    assigned_team: Optional[str] = None
    assigned_agent: Optional[str] = None
    escalation_level: int
    sla_response_due: datetime
    sla_resolution_due: datetime
    sla_response_breached: bool
    sla_resolution_breached: bool
    resolution_notes: Optional[str] = None
    internal_notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime

class EscalateTicketRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    reason: str = Field(max_length=500)
    notes: Optional[str] = Field(None, max_length=1000)

# Paginated Response Schemas
class TicketListResponse(BaseModel):
    tickets: List[TicketResponse]
    total: int
    page: int
    page_size: int

class CustomerListResponse(BaseModel):
    customers: List[CustomerResponse]
    total: int
    page: int
    page_size: int

# SLA Dashboard Schemas
class TeamWorkload(BaseModel):
    team_name: str
    open_tickets: int
    avg_age_hours: Decimal

class PriorityDistribution(BaseModel):
    P1: int
    P2: int
    P3: int
    P4: int

class SLADashboardResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_tickets: int
    open_tickets: int
    at_risk_tickets: int
    breached_tickets: int
    response_sla_met_percentage: Decimal
    resolution_sla_met_percentage: Decimal
    average_response_time_minutes: Decimal
    average_resolution_time_hours: Decimal
    priority_distribution: PriorityDistribution
    team_workload: List[TeamWorkload]