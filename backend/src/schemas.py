"""Pydantic models for AIRE Worklist API."""

from datetime import datetime
from enum import Enum
from typing import Optional

from pydantic import BaseModel, Field


# Enums
class PriorityLevel(str, Enum):
    CRITICAL = "Critical"
    HIGH = "High"
    MEDIUM = "Medium"
    LOW = "Low"


class TicketStatus(str, Enum):
    OPEN = "Open"
    IN_PROGRESS = "In Progress"
    RESOLVED = "Resolved"
    CLOSED = "Closed"


class AvailabilityStatus(str, Enum):
    AVAILABLE = "Available"
    BUSY = "Busy"
    ON_LEAVE = "On leave"
    UNAVAILABLE = "Unavailable"


class EmployeeLevel(str, Enum):
    JUNIOR = "Junior"
    MID = "Mid"
    SENIOR = "Senior"


class ActivityType(str, Enum):
    ASSIGNMENT = "assignment"
    STATUS_CHANGE = "status_change"
    NOTE_ADDED = "note_added"
    COMMENT = "comment"
    CREATED = "created"


# Category model
class Category(BaseModel):
    id: str
    name: str
    icon: Optional[str] = None


# Priority model with SLA targets
class Priority(BaseModel):
    id: str
    name: PriorityLevel
    response_target: int  # hours
    resolution_target: int  # hours
    color: str


# Employee role
class EmployeeRole(BaseModel):
    level: EmployeeLevel
    title: str
    specialty: str


# Employee models
class EmployeeBase(BaseModel):
    name: str
    email: str
    initials: str
    avatar_color: str = "#818CF8"
    role: EmployeeRole
    skills: list[str] = []
    availability: AvailabilityStatus = AvailabilityStatus.AVAILABLE
    leave_start: Optional[str] = None
    leave_end: Optional[str] = None


class EmployeeCreate(EmployeeBase):
    pass


class Employee(EmployeeBase):
    id: str
    join_date: str


class EmployeeUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = None
    role: Optional[EmployeeRole] = None
    skills: Optional[list[str]] = None
    availability: Optional[AvailabilityStatus] = None
    leave_start: Optional[str] = None
    leave_end: Optional[str] = None


# Employee workload stats
class EmployeeWorkload(BaseModel):
    employee_id: str
    open_tickets: int
    in_progress_tickets: int
    resolved_tickets: int
    avg_resolve_time: float
    critical_count: int


# Ticket models
class TicketBase(BaseModel):
    title: str
    description: str
    category_id: str
    priority: PriorityLevel
    reported_by_name: str
    reported_by_email: Optional[str] = None
    affected_service: Optional[str] = None
    location: Optional[str] = None


class TicketCreate(TicketBase):
    pass


class Ticket(TicketBase):
    id: str
    status: TicketStatus = TicketStatus.OPEN
    assignee_id: Optional[str] = None
    created_at: str
    updated_at: str
    sla_deadline: str
    sla_due_override: Optional[str] = None


class TicketUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    status: Optional[TicketStatus] = None
    assignee_id: Optional[str] = None
    priority: Optional[PriorityLevel] = None
    sla_due_override: Optional[str] = None


# Activity / Timeline
class Activity(BaseModel):
    id: str
    ticket_id: str
    type: ActivityType
    description: str
    actor_id: Optional[str] = None
    actor_name: str
    timestamp: str


class ActivityCreate(BaseModel):
    ticket_id: str
    type: ActivityType
    description: str
    actor_id: Optional[str] = None
    actor_name: str


# Internal note
class NoteCreate(BaseModel):
    content: str
    actor_id: Optional[str] = None
    actor_name: str


# Dashboard summary
class DashboardSummary(BaseModel):
    total_tickets: int
    open_count: int
    in_progress_count: int
    resolved_today: int
    sla_breached: int
    avg_resolve_time: float
    last_updated: str


class SLAHealth(BaseModel):
    within_sla_percent: float
    at_risk_percent: float
    breached_percent: float


class BreachedTicket(BaseModel):
    ticket_id: str
    title: str
    assignee_name: Optional[str]
    overdue_hours: float


# Reports
class CategoryCount(BaseModel):
    category_id: str
    category_name: str
    count: int


class DailyCount(BaseModel):
    date: str
    count: int


class EmployeePerformance(BaseModel):
    employee_id: str
    employee_name: str
    employee_initials: str
    resolved: int
    sla_percent: float
    avg_time: float


class SLACompliance(BaseModel):
    priority: PriorityLevel
    target: str
    actual: str
    met: bool


class WeeklyTrend(BaseModel):
    week: str
    value: float


class MonthlyReport(BaseModel):
    period: str
    total_tickets: int
    resolved: int
    sla_met_percent: float
    avg_resolve_time: float
    reopened: int
    csat_score: float
    tickets_by_category: list[CategoryCount]
    tickets_by_day: list[DailyCount]
    employee_performance: list[EmployeePerformance]
    sla_by_priority: list[SLACompliance]
    weekly_resolution_trend: list[WeeklyTrend]


# Ticket with expanded references
class TicketWithDetails(Ticket):
    category_name: str
    assignee_name: Optional[str] = None
    assignee_initials: Optional[str] = None
    assignee_avatar_color: Optional[str] = None
    sla_status: str  # "X left", "X overdue", "Done", "Closed"
    sla_at_risk: bool = False


class EmployeeWithStats(Employee):
    active_tickets: int
    critical_count: int
    resolved_this_month: int
    avg_resolve_time: float
