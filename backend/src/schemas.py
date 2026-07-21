"""Pydantic models for Service Desk Application."""
from datetime import datetime, date
from enum import Enum
from typing import Optional
from pydantic import BaseModel, Field


# Enums
class TicketStatus(str, Enum):
    OPEN = "Open"
    IN_PROGRESS = "In Progress"
    RESOLVED = "Resolved"
    CLOSED = "Closed"


class Priority(str, Enum):
    CRITICAL = "Critical"
    HIGH = "High"
    MEDIUM = "Medium"
    LOW = "Low"


class AvailabilityStatus(str, Enum):
    AVAILABLE = "Available"
    BUSY = "Busy"
    ON_LEAVE = "On Leave"
    UNAVAILABLE = "Unavailable"


class EmployeeLevel(str, Enum):
    JUNIOR = "Junior"
    MID = "Mid"
    SENIOR = "Senior"


class ActivityType(str, Enum):
    CREATED = "Created"
    ASSIGNED = "Assigned"
    STATUS_CHANGED = "Status Changed"
    NOTE_ADDED = "Note Added"
    UPDATED = "Updated"


# Category Models
class CategoryBase(BaseModel):
    name: str
    icon: str = ""
    sla_response_hours: int = 24
    sla_resolution_hours: int = 48


class Category(CategoryBase):
    id: str


class CategoryCreate(CategoryBase):
    pass


# Employee Models
class EmployeeBase(BaseModel):
    full_name: str
    email: str
    role: str
    level: EmployeeLevel
    department: str
    skills: list[str] = []
    availability_status: AvailabilityStatus = AvailabilityStatus.AVAILABLE
    leave_start_date: Optional[date] = None
    leave_end_date: Optional[date] = None
    joined_at: date


class Employee(EmployeeBase):
    id: str
    employee_code: str
    is_active: bool = True
    created_at: datetime
    updated_at: datetime


class EmployeeCreate(BaseModel):
    full_name: str
    email: str
    role: str
    level: EmployeeLevel
    department: str
    skills: list[str] = []
    joined_at: date


class EmployeeUpdate(BaseModel):
    full_name: Optional[str] = None
    email: Optional[str] = None
    role: Optional[str] = None
    level: Optional[EmployeeLevel] = None
    department: Optional[str] = None
    skills: Optional[list[str]] = None
    availability_status: Optional[AvailabilityStatus] = None
    leave_start_date: Optional[date] = None
    leave_end_date: Optional[date] = None


class EmployeeStats(BaseModel):
    employee_id: str
    active_tickets: int
    critical_tickets: int
    resolved_this_month: int
    avg_resolve_time_hours: float
    sla_compliance_percent: float


class EmployeeWithStats(Employee):
    active_tickets: int = 0
    critical_tickets: int = 0
    resolved_this_month: int = 0
    avg_resolve_time_hours: float = 0.0


# Ticket Models
class TicketBase(BaseModel):
    title: str
    description: str
    category_id: str
    priority: Priority
    reporter_name: str
    reporter_email: Optional[str] = None
    affected_service: Optional[str] = None
    location: Optional[str] = None


class Ticket(TicketBase):
    id: str
    ticket_number: str
    status: TicketStatus = TicketStatus.OPEN
    assignee_id: Optional[str] = None
    sla_response_due: datetime
    sla_resolution_due: datetime
    sla_response_met: Optional[bool] = None
    sla_resolution_met: Optional[bool] = None
    resolved_at: Optional[datetime] = None
    closed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class TicketCreate(BaseModel):
    title: str
    description: str = Field(max_length=1000)
    category_id: str
    priority: Priority
    reporter_name: str
    reporter_email: Optional[str] = None
    affected_service: Optional[str] = None
    location: Optional[str] = None


class TicketUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = Field(default=None, max_length=1000)
    category_id: Optional[str] = None
    priority: Optional[Priority] = None
    affected_service: Optional[str] = None
    location: Optional[str] = None


class TicketStatusUpdate(BaseModel):
    status: TicketStatus


class TicketAssignment(BaseModel):
    assignee_id: Optional[str] = None
    sla_override_date: Optional[datetime] = None


class TicketWithDetails(Ticket):
    category_name: str = ""
    assignee_name: Optional[str] = None
    assignee_code: Optional[str] = None


# Activity Log Models
class ActivityLogBase(BaseModel):
    ticket_id: str
    user_name: str
    action_type: ActivityType
    old_value: Optional[str] = None
    new_value: Optional[str] = None
    note: Optional[str] = None
    is_internal: bool = False


class ActivityLog(ActivityLogBase):
    id: str
    created_at: datetime


class ActivityLogCreate(BaseModel):
    note: str
    is_internal: bool = True


# Dashboard Models
class DashboardSummary(BaseModel):
    total_tickets: int
    open_tickets: int
    in_progress_tickets: int
    resolved_today: int
    sla_breached: int
    avg_resolve_time_hours: float
    last_updated: datetime


class TicketsByStatus(BaseModel):
    open: int
    in_progress: int
    resolved: int
    closed: int


class TicketsByPriority(BaseModel):
    critical: int
    high: int
    medium: int
    low: int


class CategoryTicketCount(BaseModel):
    category_id: str
    category_name: str
    icon: str
    count: int


class EmployeeWorkload(BaseModel):
    employee_id: str
    employee_name: str
    employee_code: str
    open_count: int
    in_progress_count: int
    resolved_count: int
    status: AvailabilityStatus


class SLAHealth(BaseModel):
    within_sla_percent: float
    at_risk_percent: float
    breached_percent: float


class BreachedTicket(BaseModel):
    ticket_id: str
    ticket_number: str
    title: str
    assignee_name: Optional[str]
    overdue_hours: float


# Report Models
class MonthlyReport(BaseModel):
    month: str
    total_tickets: int
    resolved: int
    sla_met_percent: float
    avg_resolve_time_hours: float
    reopened: int
    csat_score: float


class DailyVolume(BaseModel):
    date: str
    count: int


class CategoryBreakdown(BaseModel):
    category_name: str
    count: int


class EmployeePerformance(BaseModel):
    employee_id: str
    employee_name: str
    employee_code: str
    resolved_count: int
    sla_percent: float
    avg_time_hours: float


class WeeklyResolveTime(BaseModel):
    week: str
    avg_hours: float


class SLAComplianceByPriority(BaseModel):
    priority: Priority
    target_hours: int
    actual_hours: float


class ReportData(BaseModel):
    summary: MonthlyReport
    daily_volume: list[DailyVolume]
    categories: list[CategoryBreakdown]
    employee_performance: list[EmployeePerformance]
    weekly_resolve_time: list[WeeklyResolveTime]
    sla_compliance: list[SLAComplianceByPriority]
    overall_sla_compliance: float
    csat_score: float
    improvement_vs_last_month: float


# SLA Configuration
class SLAConfig(BaseModel):
    priority: Priority
    response_hours: int
    resolution_hours: int
