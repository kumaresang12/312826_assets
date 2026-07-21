"""Pydantic models for Service Desk API."""
from datetime import datetime, date
from enum import Enum
from typing import Optional
from pydantic import BaseModel, Field


class TicketPriority(str, Enum):
    CRITICAL = "Critical"
    HIGH = "High"
    MEDIUM = "Medium"
    LOW = "Low"


class TicketStatus(str, Enum):
    OPEN = "Open"
    IN_PROGRESS = "In Progress"
    RESOLVED = "Resolved"
    CLOSED = "Closed"


class TicketCategory(str, Enum):
    INFRASTRUCTURE = "Infrastructure"
    NETWORK = "Network"
    SOFTWARE = "Software"
    HARDWARE = "Hardware"
    ONBOARDING = "Onboarding"
    FACILITIES = "Facilities"
    EMAIL_COMMS = "Email / Comms"


class EmployeeAvailability(str, Enum):
    AVAILABLE = "Available"
    BUSY = "Busy"
    ON_LEAVE = "On leave"
    UNAVAILABLE = "Unavailable"


class ActivityType(str, Enum):
    CREATED = "Created"
    ASSIGNED = "Assigned"
    STATUS_CHANGE = "Status Change"
    COMMENT = "Comment"
    NOTE = "Note"
    ACCEPTED = "Accepted"


# --- SLA Configuration ---
SLA_CONFIG = {
    TicketPriority.CRITICAL: {"response_hours": 4, "resolution_hours": 8},
    TicketPriority.HIGH: {"response_hours": 8, "resolution_hours": 24},
    TicketPriority.MEDIUM: {"response_hours": 24, "resolution_hours": 48},
    TicketPriority.LOW: {"response_hours": 48, "resolution_hours": 72},
}


# --- Employee Models ---
class EmployeeBase(BaseModel):
    name: str
    email: str
    role: str
    specialization: str
    skills: list[str] = []
    availability: EmployeeAvailability = EmployeeAvailability.AVAILABLE
    leave_start: Optional[date] = None
    leave_end: Optional[date] = None


class EmployeeCreate(EmployeeBase):
    pass


class EmployeeUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = None
    role: Optional[str] = None
    specialization: Optional[str] = None
    skills: Optional[list[str]] = None
    availability: Optional[EmployeeAvailability] = None
    leave_start: Optional[date] = None
    leave_end: Optional[date] = None


class Employee(EmployeeBase):
    id: str
    join_date: date
    created_at: datetime


class EmployeeWithStats(Employee):
    active_tickets: int = 0
    critical_tickets: int = 0
    resolved_this_month: int = 0
    avg_resolve_time: float = 0.0  # hours
    open_tickets: int = 0
    in_progress_tickets: int = 0
    resolved_tickets: int = 0


# --- Activity Models ---
class ActivityBase(BaseModel):
    ticket_id: str
    user_id: str
    user_name: str
    action_type: ActivityType
    details: str


class ActivityCreate(ActivityBase):
    pass


class Activity(ActivityBase):
    id: str
    created_at: datetime


# --- Ticket Models ---
class TicketBase(BaseModel):
    title: str = Field(..., max_length=200)
    description: str = Field(..., max_length=1000)
    category: TicketCategory
    priority: TicketPriority
    reporter_name: str
    reporter_email: Optional[str] = None
    affected_service: Optional[str] = None
    location: Optional[str] = None


class TicketCreate(TicketBase):
    pass


class TicketUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    category: Optional[TicketCategory] = None
    priority: Optional[TicketPriority] = None
    status: Optional[TicketStatus] = None
    assignee_id: Optional[str] = None
    affected_service: Optional[str] = None
    location: Optional[str] = None
    sla_override_deadline: Optional[datetime] = None


class Ticket(TicketBase):
    id: str
    ticket_number: str  # e.g., #INC-1042
    status: TicketStatus = TicketStatus.OPEN
    assignee_id: Optional[str] = None
    assignee_name: Optional[str] = None
    sla_response_deadline: datetime
    sla_resolution_deadline: datetime
    sla_override: bool = False
    sla_override_deadline: Optional[datetime] = None
    created_at: datetime
    updated_at: Optional[datetime] = None
    resolved_at: Optional[datetime] = None
    closed_at: Optional[datetime] = None


class TicketWithDetails(Ticket):
    activities: list[Activity] = []
    time_ago: str = ""
    sla_status: str = ""  # "Within SLA", "At Risk", "Breached", "Done"
    sla_time_left: str = ""  # "4h left", "1h overdue", etc.


# --- Note Models ---
class NoteCreate(BaseModel):
    content: str = Field(..., max_length=1000)


class Note(BaseModel):
    id: str
    ticket_id: str
    user_id: str
    user_name: str
    content: str
    created_at: datetime


# --- Dashboard Models ---
class DashboardSummary(BaseModel):
    total_tickets: int
    open_tickets: int
    in_progress_tickets: int
    resolved_today: int
    sla_breached: int
    avg_resolve_time: float  # hours
    last_updated: datetime


class TicketsByStatus(BaseModel):
    open: list[Ticket]
    in_progress: list[Ticket]
    resolved: list[Ticket]


class TicketsByPriority(BaseModel):
    critical: int
    high: int
    medium: int
    low: int


class CategoryCount(BaseModel):
    category: str
    count: int
    icon: str


class EmployeeWorkload(BaseModel):
    employee_id: str
    employee_name: str
    initials: str
    open_tickets: int
    in_progress_tickets: int
    resolved_tickets: int
    status: EmployeeAvailability


class SLAHealth(BaseModel):
    within_sla: int
    within_sla_percent: float
    at_risk: int
    at_risk_percent: float
    breached: int
    breached_percent: float


class BreachedTicket(BaseModel):
    id: str
    ticket_number: str
    title: str
    assignee_name: Optional[str]
    overdue_duration: str  # e.g., "1h overdue"


# --- Reports Models ---
class MonthlyReport(BaseModel):
    month: str
    year: int
    total_tickets: int
    resolved: int
    sla_met_percent: float
    avg_resolve_time: float
    reopened: int
    csat_score: float


class DailyTicketVolume(BaseModel):
    date: date
    count: int
    is_spike: bool = False


class CategoryBreakdown(BaseModel):
    category: str
    count: int


class EmployeePerformance(BaseModel):
    employee_id: str
    employee_name: str
    initials: str
    avatar_color: str
    resolved: int
    sla_percent: float
    avg_time: float
    is_on_leave: bool = False


class WeeklyResolutionTime(BaseModel):
    week: str  # "W1", "W2", etc.
    avg_time: float


class SLAComplianceByPriority(BaseModel):
    priority: TicketPriority
    target: str  # "4h", "8h", etc.
    actual: str  # "6.2h"
    is_met: bool


# --- Request List Models ---
class RequestsListResponse(BaseModel):
    tickets: list[TicketWithDetails]
    total: int
    open_count: int
    in_progress_count: int
    resolved_count: int
    critical_count: int
    sla_breached_count: int


class EmployeeListResponse(BaseModel):
    employees: list[EmployeeWithStats]
    total: int
    available_count: int
    busy_count: int
    on_leave_count: int
    avg_tickets_per_person: float
    team_avg_resolve_time: float
