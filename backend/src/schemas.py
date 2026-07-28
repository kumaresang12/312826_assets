"""Pydantic models for ServiceDesk API."""

from datetime import datetime
from enum import Enum
from typing import Optional

from pydantic import BaseModel, Field


# Enums
class Priority(str, Enum):
    CRITICAL = "critical"
    HIGH = "high"
    MEDIUM = "medium"
    LOW = "low"


class Status(str, Enum):
    OPEN = "open"
    IN_PROGRESS = "in_progress"
    RESOLVED = "resolved"
    CLOSED = "closed"


class Category(str, Enum):
    INFRASTRUCTURE = "Infrastructure"
    EMAIL_COMMS = "Email / Comms"
    NETWORK = "Network"
    HARDWARE = "Hardware"
    ONBOARDING = "Onboarding"
    SOFTWARE = "Software"
    FACILITIES = "Facilities"


class Availability(str, Enum):
    AVAILABLE = "available"
    BUSY = "busy"
    ON_LEAVE = "on_leave"
    UNAVAILABLE = "unavailable"


class EmployeeRole(str, Enum):
    JUNIOR_ENGINEER = "junior_engineer"
    MID_ENGINEER = "mid_engineer"
    SENIOR_ENGINEER = "senior_engineer"
    ADMIN = "admin"


class ActionType(str, Enum):
    CREATED = "created"
    ASSIGNED = "assigned"
    STATUS_CHANGED = "status_changed"
    COMMENT_ADDED = "comment_added"
    NOTE_ADDED = "note_added"
    PRIORITY_CHANGED = "priority_changed"
    RESOLVED = "resolved"
    CLOSED = "closed"
    REOPENED = "reopened"


# Employee Models
class EmployeeBase(BaseModel):
    email: str
    name: str
    role: EmployeeRole
    specialization: str
    skills: list[str] = Field(default_factory=list)
    availability: Availability = Availability.AVAILABLE
    leave_start: Optional[datetime] = None
    leave_end: Optional[datetime] = None
    join_date: datetime


class EmployeeCreate(BaseModel):
    email: str
    name: str
    role: EmployeeRole
    specialization: str
    skills: list[str] = Field(default_factory=list)
    availability: Availability = Availability.AVAILABLE
    leave_start: Optional[datetime] = None
    leave_end: Optional[datetime] = None
    join_date: Optional[datetime] = None


class EmployeeUpdate(BaseModel):
    email: Optional[str] = None
    name: Optional[str] = None
    role: Optional[EmployeeRole] = None
    specialization: Optional[str] = None
    skills: Optional[list[str]] = None
    availability: Optional[Availability] = None
    leave_start: Optional[datetime] = None
    leave_end: Optional[datetime] = None


class Employee(EmployeeBase):
    id: str
    created_at: datetime
    updated_at: datetime


class EmployeeWithMetrics(Employee):
    active_tickets: int = 0
    critical_tickets: int = 0
    resolved_this_month: int = 0
    avg_resolve_time_hours: float = 0.0
    sla_compliance_percent: float = 100.0


# Request Models
class RequestBase(BaseModel):
    title: str = Field(max_length=200)
    description: str = Field(max_length=1000)
    category: Category
    priority: Priority
    affected_service: Optional[str] = None
    location: Optional[str] = None
    contact_email: Optional[str] = None


class RequestCreate(RequestBase):
    reporter_id: str


class RequestUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    category: Optional[Category] = None
    priority: Optional[Priority] = None
    status: Optional[Status] = None
    affected_service: Optional[str] = None
    location: Optional[str] = None
    contact_email: Optional[str] = None


class Request(RequestBase):
    id: str
    ticket_id: str  # #INC-XXXX format
    reporter_id: str
    reporter_name: str
    assignee_id: Optional[str] = None
    assignee_name: Optional[str] = None
    status: Status
    sla_deadline: datetime
    sla_response_deadline: datetime
    created_at: datetime
    updated_at: datetime
    resolved_at: Optional[datetime] = None


# Activity Log Models
class ActivityLogBase(BaseModel):
    request_id: str
    actor_id: str
    actor_name: str
    action_type: ActionType
    description: str
    metadata: Optional[dict] = None


class ActivityLog(ActivityLogBase):
    id: str
    created_at: datetime


class ActivityLogCreate(BaseModel):
    actor_id: str
    action_type: ActionType
    description: str
    metadata: Optional[dict] = None


# Internal Note Models
class InternalNoteCreate(BaseModel):
    content: str


class InternalNote(BaseModel):
    id: str
    request_id: str
    author_id: str
    author_name: str
    content: str
    created_at: datetime


# Assignment Models
class AssignRequest(BaseModel):
    assignee_id: str
    due_date_override: Optional[datetime] = None


class StatusUpdateRequest(BaseModel):
    status: Status


# Dashboard Models
class DashboardSummary(BaseModel):
    total_tickets: int
    open_tickets: int
    in_progress_tickets: int
    resolved_today: int
    sla_breached: int
    avg_resolve_time_hours: float
    last_updated: datetime


class SLAHealth(BaseModel):
    within_sla_percent: float
    at_risk_percent: float
    breached_percent: float
    within_sla_count: int
    at_risk_count: int
    breached_count: int


class BreachedTicket(BaseModel):
    id: str
    ticket_id: str
    title: str
    assignee_name: Optional[str]
    overdue_hours: float


class EmployeeWorkload(BaseModel):
    employee_id: str
    employee_name: str
    open_tickets: int
    in_progress_tickets: int
    resolved_tickets: int
    availability: Availability


class CategoryCount(BaseModel):
    category: Category
    count: int


class PriorityCount(BaseModel):
    priority: Priority
    count: int


class DashboardData(BaseModel):
    summary: DashboardSummary
    sla_health: SLAHealth
    breached_tickets: list[BreachedTicket]
    employee_workload: list[EmployeeWorkload]
    tickets_by_category: list[CategoryCount]
    tickets_by_priority: list[PriorityCount]


# Report Models
class MonthlyReport(BaseModel):
    month: str
    year: int
    total_tickets: int
    resolved_tickets: int
    sla_met_percent: float
    avg_resolve_time_hours: float
    reopened_count: int
    csat_score: float
    daily_volume: list[dict]
    tickets_by_category: list[CategoryCount]


class EmployeePerformance(BaseModel):
    employee_id: str
    employee_name: str
    resolved_count: int
    sla_percent: float
    avg_resolve_time_hours: float


class SLACompliance(BaseModel):
    priority: Priority
    target_hours: int
    actual_avg_hours: float
    compliance_percent: float


class ReportData(BaseModel):
    monthly_report: MonthlyReport
    employee_performance: list[EmployeePerformance]
    sla_compliance: list[SLACompliance]
    previous_period_comparison: Optional[float] = None


# SLA Config
class SLAConfig(BaseModel):
    priority: Priority
    response_hours: int
    resolution_hours: int


# List Response with pagination info
class RequestListResponse(BaseModel):
    items: list[Request]
    total: int
    open_count: int
    in_progress_count: int
    resolved_count: int
    closed_count: int
    sla_breached_count: int
    critical_count: int
