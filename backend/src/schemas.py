"""Pydantic models for AIRE Worklist Application."""

from datetime import datetime
from enum import Enum
from typing import Optional

from pydantic import BaseModel, Field


class TicketPriority(str, Enum):
    """Ticket priority levels."""
    CRITICAL = "critical"
    HIGH = "high"
    MEDIUM = "medium"
    LOW = "low"


class TicketStatus(str, Enum):
    """Ticket status values."""
    OPEN = "open"
    IN_PROGRESS = "in_progress"
    RESOLVED = "resolved"
    CLOSED = "closed"


class EmployeeAvailability(str, Enum):
    """Employee availability status."""
    AVAILABLE = "available"
    BUSY = "busy"
    ON_LEAVE = "on_leave"
    UNAVAILABLE = "unavailable"


class ActivityType(str, Enum):
    """Activity log types."""
    CREATED = "created"
    ASSIGNED = "assigned"
    STATUS_CHANGED = "status_changed"
    NOTE_ADDED = "note_added"
    PRIORITY_CHANGED = "priority_changed"
    SLA_OVERRIDE = "sla_override"
    ATTACHMENT_ADDED = "attachment_added"


# Category Models
class Category(BaseModel):
    """Category entity."""
    id: str
    name: str
    icon: str


# Employee Models
class EmployeeBase(BaseModel):
    """Base employee fields."""
    email: str
    full_name: str
    role: str
    skills: list[str] = Field(default_factory=list)
    availability: EmployeeAvailability = EmployeeAvailability.AVAILABLE
    avatar_url: Optional[str] = None


class EmployeeCreate(EmployeeBase):
    """Create employee input."""
    pass


class EmployeeUpdate(BaseModel):
    """Update employee input."""
    email: Optional[str] = None
    full_name: Optional[str] = None
    role: Optional[str] = None
    skills: Optional[list[str]] = None
    availability: Optional[EmployeeAvailability] = None
    avatar_url: Optional[str] = None
    leave_start: Optional[datetime] = None
    leave_end: Optional[datetime] = None


class Employee(EmployeeBase):
    """Full employee entity."""
    id: str
    join_date: datetime
    leave_start: Optional[datetime] = None
    leave_end: Optional[datetime] = None


class EmployeeStats(BaseModel):
    """Employee performance statistics."""
    employee_id: str
    active_tickets: int
    resolved_this_month: int
    avg_resolution_time_hours: float
    sla_compliance_percent: float
    critical_tickets: int = 0


class EmployeeWithStats(Employee):
    """Employee with stats for list view."""
    active_tickets: int = 0
    resolved_this_month: int = 0
    avg_resolution_time_hours: float = 0.0


# Ticket Models
class TicketBase(BaseModel):
    """Base ticket fields."""
    title: str = Field(max_length=200)
    description: str = Field(max_length=1000)
    category_id: str
    priority: TicketPriority
    reporter_name: str
    reporter_email: str
    location: Optional[str] = None
    affected_service: Optional[str] = None


class TicketCreate(TicketBase):
    """Create ticket input."""
    pass


class TicketUpdate(BaseModel):
    """Update ticket input."""
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    category_id: Optional[str] = None
    priority: Optional[TicketPriority] = None
    status: Optional[TicketStatus] = None
    assignee_id: Optional[str] = None
    location: Optional[str] = None
    affected_service: Optional[str] = None
    sla_response_due: Optional[datetime] = None
    sla_resolve_due: Optional[datetime] = None


class Ticket(TicketBase):
    """Full ticket entity."""
    id: str
    status: TicketStatus = TicketStatus.OPEN
    assignee_id: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    sla_response_due: datetime
    sla_resolve_due: datetime
    sla_responded_at: Optional[datetime] = None
    resolved_at: Optional[datetime] = None


class TicketWithDetails(Ticket):
    """Ticket with related entities."""
    category_name: str
    assignee_name: Optional[str] = None
    assignee_avatar: Optional[str] = None
    sla_status: str  # "within", "at_risk", "breached", "done"
    time_remaining: Optional[str] = None
    overdue_duration: Optional[str] = None


# Activity Models
class ActivityBase(BaseModel):
    """Base activity fields."""
    ticket_id: str
    actor_id: str
    actor_name: str
    action_type: ActivityType
    description: str
    metadata: Optional[dict] = None


class Activity(ActivityBase):
    """Full activity entity."""
    id: str
    timestamp: datetime


class ActivityCreate(BaseModel):
    """Create activity input."""
    action_type: ActivityType
    description: str
    metadata: Optional[dict] = None


# Note Models
class NoteCreate(BaseModel):
    """Create internal note input."""
    content: str = Field(max_length=2000)


class Note(BaseModel):
    """Internal note entity."""
    id: str
    ticket_id: str
    author_id: str
    author_name: str
    content: str
    created_at: datetime


# Attachment Models
class Attachment(BaseModel):
    """Attachment entity."""
    id: str
    ticket_id: str
    filename: str
    file_type: str
    file_size: int
    storage_url: str
    uploaded_by: str
    uploaded_at: datetime


# Assignment Models
class AssignTicketInput(BaseModel):
    """Input for ticket assignment."""
    assignee_id: str
    internal_note: Optional[str] = None


class StatusUpdateInput(BaseModel):
    """Input for status update."""
    status: TicketStatus


# Dashboard Models
class DashboardSummary(BaseModel):
    """Dashboard KPI summary."""
    total_tickets: int
    open_tickets: int
    in_progress_tickets: int
    resolved_today: int
    sla_breached: int
    avg_resolve_time_hours: float


class SlaHealth(BaseModel):
    """SLA health metrics."""
    within_sla_percent: float
    at_risk_percent: float
    breached_percent: float
    within_sla_count: int
    at_risk_count: int
    breached_count: int


class EmployeeWorkload(BaseModel):
    """Employee workload for dashboard."""
    employee_id: str
    employee_name: str
    avatar_url: Optional[str] = None
    open_count: int
    in_progress_count: int
    resolved_count: int
    availability: EmployeeAvailability


class TicketsByStatus(BaseModel):
    """Ticket counts by status."""
    open: int
    in_progress: int
    resolved: int
    closed: int


class PriorityDistribution(BaseModel):
    """Tickets by priority."""
    critical: int
    high: int
    medium: int
    low: int


class CategoryCount(BaseModel):
    """Category ticket count."""
    category_id: str
    category_name: str
    count: int


# Reports Models
class MonthlyReport(BaseModel):
    """Monthly report summary."""
    period: str
    total_tickets: int
    resolved_tickets: int
    sla_met_percent: float
    avg_resolve_time_hours: float
    reopened_count: int
    csat_score: float


class VolumeTrendPoint(BaseModel):
    """Daily volume trend point."""
    date: str
    count: int
    is_spike: bool = False


class EmployeePerformance(BaseModel):
    """Employee performance for reports."""
    employee_id: str
    employee_name: str
    avatar_url: Optional[str] = None
    resolved_count: int
    sla_percent: float
    avg_resolution_time_hours: float


class SlaPriorityCompliance(BaseModel):
    """SLA compliance by priority."""
    priority: TicketPriority
    target_hours: int
    actual_avg_hours: float
    compliance_percent: float


class CategoryBreakdown(BaseModel):
    """Category breakdown for reports."""
    category_id: str
    category_name: str
    count: int
    percentage: float


# Pagination Models
class PaginatedTickets(BaseModel):
    """Paginated ticket response."""
    items: list[TicketWithDetails]
    total: int
    page: int
    limit: int
    pages: int


class PaginatedEmployees(BaseModel):
    """Paginated employee response."""
    items: list[EmployeeWithStats]
    total: int
    page: int
    limit: int
    pages: int
