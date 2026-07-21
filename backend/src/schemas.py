"""Pydantic schemas for Service Desk Application."""

from datetime import datetime
from enum import Enum
from typing import Optional

from pydantic import BaseModel, EmailStr, Field


# ========================
# Enums
# ========================

class TicketStatus(str, Enum):
    OPEN = "open"
    IN_PROGRESS = "in_progress"
    RESOLVED = "resolved"
    CLOSED = "closed"


class TicketPriority(str, Enum):
    CRITICAL = "critical"
    HIGH = "high"
    MEDIUM = "medium"
    LOW = "low"


class TicketCategory(str, Enum):
    INFRASTRUCTURE = "Infrastructure"
    NETWORK = "Network"
    SOFTWARE = "Software"
    HARDWARE = "Hardware"
    ONBOARDING = "Onboarding"
    FACILITIES = "Facilities"
    EMAIL_COMMS = "Email / Comms"


class EmployeeRole(str, Enum):
    SENIOR_ENGINEER = "Senior Engineer"
    MID_ENGINEER = "Mid Engineer"
    JUNIOR_ENGINEER = "Junior Engineer"


class AvailabilityStatus(str, Enum):
    AVAILABLE = "available"
    BUSY = "busy"
    ON_LEAVE = "on_leave"
    UNAVAILABLE = "unavailable"


class ActivityType(str, Enum):
    CREATED = "created"
    ASSIGNED = "assigned"
    STATUS_CHANGED = "status_changed"
    COMMENTED = "commented"
    ATTACHMENT_ADDED = "attachment_added"
    SLA_OVERRIDDEN = "sla_overridden"
    NOTE_ADDED = "note_added"


# ========================
# User / Reporter Models
# ========================

class User(BaseModel):
    id: str
    email: EmailStr
    name: str
    avatar_url: Optional[str] = None
    created_at: datetime


class UserBrief(BaseModel):
    id: str
    name: str
    email: EmailStr


# ========================
# Employee Models
# ========================

class EmployeeBase(BaseModel):
    user_id: str
    role: EmployeeRole
    department: str
    skills: list[str] = Field(default_factory=list)
    availability: AvailabilityStatus = AvailabilityStatus.AVAILABLE
    leave_start: Optional[str] = None
    leave_end: Optional[str] = None
    joined_date: str


class EmployeeCreate(BaseModel):
    name: str
    email: EmailStr
    role: EmployeeRole
    department: str
    skills: list[str] = Field(default_factory=list)
    availability: AvailabilityStatus = AvailabilityStatus.AVAILABLE
    leave_start: Optional[str] = None
    leave_end: Optional[str] = None
    joined_date: str


class EmployeeUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[EmailStr] = None
    role: Optional[EmployeeRole] = None
    department: Optional[str] = None
    skills: Optional[list[str]] = None
    availability: Optional[AvailabilityStatus] = None
    leave_start: Optional[str] = None
    leave_end: Optional[str] = None


class Employee(BaseModel):
    id: str
    user_id: str
    name: str
    email: EmailStr
    role: EmployeeRole
    department: str
    skills: list[str]
    availability: AvailabilityStatus
    leave_start: Optional[str] = None
    leave_end: Optional[str] = None
    joined_date: str
    active_tickets: int = 0
    critical_tickets: int = 0
    resolved_this_month: int = 0
    avg_resolve_time: float = 0.0
    created_at: datetime
    updated_at: datetime


class EmployeeBrief(BaseModel):
    id: str
    name: str
    initials: str
    role: EmployeeRole
    department: str
    skills: list[str]
    active_tickets: int
    avg_resolve_time: float
    availability: AvailabilityStatus
    leave_info: Optional[str] = None


# ========================
# Attachment Models
# ========================

class Attachment(BaseModel):
    id: str
    ticket_id: str
    filename: str
    file_url: str
    file_size: int
    mime_type: str
    uploaded_by: str
    created_at: datetime


class AttachmentCreate(BaseModel):
    filename: str
    file_url: str
    file_size: int
    mime_type: str


# ========================
# Activity Log Models
# ========================

class Activity(BaseModel):
    id: str
    ticket_id: str
    actor_id: str
    actor_name: str
    action_type: ActivityType
    details: str
    created_at: datetime


class ActivityCreate(BaseModel):
    action_type: ActivityType
    details: str


# ========================
# Internal Note Models
# ========================

class InternalNote(BaseModel):
    id: str
    ticket_id: str
    author_id: str
    author_name: str
    content: str
    created_at: datetime


class InternalNoteCreate(BaseModel):
    content: str


# ========================
# SLA Config Models
# ========================

class SLAConfig(BaseModel):
    id: str
    priority: TicketPriority
    response_hours: float
    resolution_hours: float


# ========================
# Ticket Models
# ========================

class TicketBase(BaseModel):
    title: str = Field(..., max_length=200)
    description: str = Field(..., max_length=1000)
    category: TicketCategory
    priority: TicketPriority
    affected_service: Optional[str] = None
    location: Optional[str] = None
    contact_email: Optional[EmailStr] = None


class TicketCreate(TicketBase):
    reporter_id: str


class TicketUpdate(BaseModel):
    title: Optional[str] = Field(None, max_length=200)
    description: Optional[str] = Field(None, max_length=1000)
    category: Optional[TicketCategory] = None
    priority: Optional[TicketPriority] = None
    status: Optional[TicketStatus] = None
    assignee_id: Optional[str] = None
    affected_service: Optional[str] = None
    location: Optional[str] = None
    sla_resolve_due: Optional[datetime] = None


class Ticket(BaseModel):
    id: str
    ticket_number: str
    title: str
    description: str
    category: TicketCategory
    priority: TicketPriority
    status: TicketStatus
    reporter_id: str
    reporter_name: str
    assignee_id: Optional[str] = None
    assignee_name: Optional[str] = None
    assignee_initials: Optional[str] = None
    affected_service: Optional[str] = None
    location: Optional[str] = None
    contact_email: Optional[EmailStr] = None
    sla_response_due: datetime
    sla_resolve_due: datetime
    sla_response_met: Optional[bool] = None
    sla_resolve_met: Optional[bool] = None
    first_response_at: Optional[datetime] = None
    resolved_at: Optional[datetime] = None
    closed_at: Optional[datetime] = None
    reopened_count: int = 0
    created_at: datetime
    updated_at: datetime


class TicketBrief(BaseModel):
    id: str
    ticket_number: str
    title: str
    category: TicketCategory
    priority: TicketPriority
    status: TicketStatus
    reporter_name: str
    reported_ago: str
    assignee_name: Optional[str] = None
    assignee_initials: Optional[str] = None
    created_at: datetime
    sla_display: str


class TicketAssign(BaseModel):
    assignee_id: str
    status: Optional[TicketStatus] = None
    internal_note: Optional[str] = None
    sla_override: Optional[datetime] = None


# ========================
# Dashboard Models
# ========================

class DashboardSummary(BaseModel):
    total_tickets: int
    open_tickets: int
    in_progress_tickets: int
    resolved_today: int
    sla_breached: int
    avg_resolve_time: float
    last_updated: datetime


class StatusDistribution(BaseModel):
    status: TicketStatus
    count: int


class PriorityDistribution(BaseModel):
    priority: TicketPriority
    count: int


class CategoryCount(BaseModel):
    category: TicketCategory
    count: int
    icon: str


class EmployeeWorkload(BaseModel):
    id: str
    name: str
    initials: str
    open_tickets: int
    in_progress_tickets: int
    resolved_tickets: int
    availability: AvailabilityStatus


class SLAHealth(BaseModel):
    within_sla_percent: float
    at_risk_percent: float
    breached_percent: float


class BreachedTicket(BaseModel):
    id: str
    ticket_number: str
    title: str
    assignee_name: Optional[str]
    overdue_hours: float


# ========================
# Reports Models
# ========================

class MonthlySummary(BaseModel):
    period: str
    total_tickets: int
    resolved: int
    sla_met_percent: float
    avg_resolve_time: float
    reopened: int
    csat_score: float


class DailyVolume(BaseModel):
    date: str
    count: int
    is_spike: bool = False


class CategoryDistribution(BaseModel):
    category: TicketCategory
    count: int


class EmployeePerformance(BaseModel):
    id: str
    name: str
    initials: str
    resolved: int
    sla_percent: float
    avg_resolve_time: float


class WeeklyResolution(BaseModel):
    week: str
    avg_hours: float


class SLACompliance(BaseModel):
    priority: TicketPriority
    target_hours: float
    actual_hours: float


# ========================
# List Response Models
# ========================

class TicketListResponse(BaseModel):
    items: list[TicketBrief]
    total: int
    page: int
    page_size: int


class EmployeeListResponse(BaseModel):
    items: list[Employee]
    total: int


class TeamStats(BaseModel):
    total_employees: int
    available: int
    busy: int
    on_leave: int
    avg_tickets_per_person: float
    team_avg_resolve_time: float
