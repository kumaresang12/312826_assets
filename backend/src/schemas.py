"""Pydantic schemas for Worklist UI API."""

from datetime import datetime
from enum import Enum
from typing import Optional

from pydantic import BaseModel, Field


# Enums
class TicketPriority(str, Enum):
    CRITICAL = "Critical"
    HIGH = "High"
    MEDIUM = "Medium"
    LOW = "Low"


class TicketStatus(str, Enum):
    OPEN = "Open"
    IN_PROGRESS = "In Progress"
    RESOLVED = "Resolved"


class EmployeeAvailability(str, Enum):
    AVAILABLE = "Available"
    BUSY = "Busy"
    UNAVAILABLE = "Unavailable"
    ON_LEAVE = "On Leave"


class EmployeeRoleLevel(str, Enum):
    JUNIOR = "Junior"
    MID = "Mid"
    SENIOR = "Senior"


class TaskStatus(str, Enum):
    REVIEW = "Review"
    COMPLETED = "Completed"
    INPUT_REQUIRED = "Input Required"
    APPROVAL = "Approval"
    IMPLEMENTATION_REVIEW = "Implementation Review"
    PERFORMANCE_TESTING = "Performance Testing"
    SECURITY_PATCHING = "Security Patching"


class ActivityType(str, Enum):
    ASSIGNMENT = "Assignment"
    STATUS_CHANGE = "Status Change"
    COMMENT = "Comment"
    NOTE = "Note"


# Category Schema
class Category(BaseModel):
    id: str
    name: str
    icon: str


# Employee Schemas
class Employee(BaseModel):
    id: str
    name: str
    initials: str
    email: str
    department: str
    role_level: EmployeeRoleLevel
    availability_status: EmployeeAvailability
    leave_return_date: Optional[str] = None
    avg_resolve_time_hrs: float
    active_ticket_count: int = 0
    open_count: int = 0
    in_progress_count: int = 0
    resolved_count: int = 0


class EmployeeUpdate(BaseModel):
    availability_status: Optional[EmployeeAvailability] = None
    leave_return_date: Optional[str] = None


# Ticket Activity Schema
class TicketActivity(BaseModel):
    id: str
    ticket_id: str
    actor_name: str
    activity_type: ActivityType
    description: str
    is_internal: bool = False
    created_at: str


# Ticket Schemas
class Ticket(BaseModel):
    id: str
    title: str
    description: str
    priority: TicketPriority
    status: TicketStatus
    category_id: str
    category_name: Optional[str] = None
    reporter_name: str
    assignee_id: Optional[str] = None
    assignee_name: Optional[str] = None
    created_at: str
    sla_response_deadline: str
    sla_resolve_deadline: str
    due_date_override: Optional[str] = None
    affected_services: list[str]
    location: str
    resolved_at: Optional[str] = None
    activities: list[TicketActivity] = []


class TicketCreate(BaseModel):
    title: str
    description: str
    priority: TicketPriority
    category_id: str
    reporter_name: str
    affected_services: list[str] = []
    location: str = ""


class TicketUpdate(BaseModel):
    status: Optional[TicketStatus] = None
    assignee_id: Optional[str] = None
    due_date_override: Optional[str] = None


class TicketAssignment(BaseModel):
    employee_id: str
    due_date_override: Optional[str] = None
    internal_note: Optional[str] = None


# Task Schemas (for Personal Worklist)
class Client(BaseModel):
    id: str
    name: str


class Project(BaseModel):
    id: str
    name: str
    client_id: str


class Task(BaseModel):
    id: str
    client_id: str
    client_name: Optional[str] = None
    project_id: str
    project_name: Optional[str] = None
    step_name: str
    task_name: str
    assignee_id: str
    status: TaskStatus
    created_at: str
    completed_at: Optional[str] = None


class TaskCreate(BaseModel):
    client_id: str
    project_id: str
    step_name: str
    task_name: str
    assignee_id: str
    status: TaskStatus = TaskStatus.REVIEW


class TaskUpdate(BaseModel):
    status: Optional[TaskStatus] = None


# Dashboard Metrics
class DashboardMetrics(BaseModel):
    total_tickets: int
    open_tickets: int
    in_progress_tickets: int
    resolved_today: int
    sla_breached: int
    avg_resolve_time_hrs: float
    within_sla_pct: float
    at_risk_pct: float
    breached_pct: float
    last_updated: str


class TicketsByPriority(BaseModel):
    critical: int
    high: int
    medium: int
    low: int


class CategoryCount(BaseModel):
    category_id: str
    category_name: str
    icon: str
    count: int


class BreachedTicket(BaseModel):
    id: str
    title: str
    assignee_name: Optional[str]
    overdue_hours: float


class SLAHealth(BaseModel):
    within_sla_pct: float
    at_risk_pct: float
    breached_pct: float


class DashboardData(BaseModel):
    metrics: DashboardMetrics
    tickets_by_priority: TicketsByPriority
    categories: list[CategoryCount]
    breached_tickets: list[BreachedTicket]
    sla_health: SLAHealth


# Report Schemas
class EmployeePerformance(BaseModel):
    employee_id: str
    employee_name: str
    resolved_count: int
    sla_percentage: float
    avg_resolution_time_hrs: float


class SLAComplianceByPriority(BaseModel):
    priority: TicketPriority
    target_pct: float
    actual_pct: float


class DailyTicketVolume(BaseModel):
    date: str
    count: int
    is_spike: bool = False


class WeeklyResolutionTime(BaseModel):
    week: str
    avg_time_hrs: float
    prev_period_hrs: float


class MonthlyReport(BaseModel):
    month: str
    total_tickets: int
    resolved_count: int
    sla_met_pct: float
    avg_resolve_time_hrs: float
    reopened_count: int
    csat_score: float
    daily_volume: list[DailyTicketVolume]
    tickets_by_category: list[CategoryCount]
    employee_performance: list[EmployeePerformance]
    weekly_resolution_times: list[WeeklyResolutionTime]
    sla_compliance_by_priority: list[SLAComplianceByPriority]
    overall_sla_compliance_pct: float


class ReportSchedule(BaseModel):
    frequency: str = "weekly"
    recipients: list[str] = []
    format: str = "pdf"


# Worklist Response
class WorklistResponse(BaseModel):
    tasks: list[Task]
    total: int
    page: int
    per_page: int


# Health Check
class HealthCheck(BaseModel):
    status: str
    timestamp: str
