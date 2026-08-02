"""Pydantic models for AIRE-Worklist."""

from datetime import datetime
from enum import Enum
from typing import Optional

from pydantic import BaseModel, Field


class Priority(str, Enum):
    CRITICAL = "Critical"
    HIGH = "High"
    MEDIUM = "Medium"
    LOW = "Low"


class Status(str, Enum):
    OPEN = "Open"
    IN_PROGRESS = "In Progress"
    RESOLVED = "Resolved"
    CLOSED = "Closed"


class Availability(str, Enum):
    AVAILABLE = "Available"
    BUSY = "Busy"
    ON_LEAVE = "On Leave"
    UNAVAILABLE = "Unavailable"


class Category(str, Enum):
    INFRASTRUCTURE = "Infrastructure"
    NETWORK = "Network"
    SOFTWARE = "Software"
    HARDWARE = "Hardware"
    ONBOARDING = "Onboarding"
    FACILITIES = "Facilities"
    EMAIL_COMMS = "Email / Comms"


class ActivityType(str, Enum):
    CREATED = "created"
    ASSIGNED = "assigned"
    STATUS_CHANGED = "status_changed"
    NOTE_ADDED = "note_added"
    COMMENT_ADDED = "comment_added"
    SLA_OVERRIDE = "sla_override"
    ATTACHMENT_ADDED = "attachment_added"


class TaskStatus(str, Enum):
    MARK_AS_COMPLETED = "Mark as Completed"
    COMPLETED = "Completed"
    INPUT_REQUIRED = "Input Required"
    IN_PROGRESS = "In Progress"
    PENDING = "Pending"
    REVIEW = "Review"
    APPROVAL = "Approval"


# Reporter model
class Reporter(BaseModel):
    name: str
    email: Optional[str] = None


# Activity model
class Activity(BaseModel):
    id: str
    case_id: str
    type: ActivityType
    description: str
    performed_by: str
    timestamp: datetime
    metadata: Optional[dict] = None


class ActivityCreate(BaseModel):
    type: ActivityType
    description: str
    performed_by: str
    metadata: Optional[dict] = None


# Employee models
class Employee(BaseModel):
    id: str
    name: str
    email: str
    role: str
    department: str
    skills: list[str] = Field(default_factory=list)
    joined_date: datetime
    availability: Availability = Availability.AVAILABLE
    leave_start: Optional[datetime] = None
    leave_end: Optional[datetime] = None
    active_tickets: int = 0
    critical_tickets: int = 0
    resolved_count: int = 0
    avg_resolve_time: float = 0.0
    avatar_color: str = "#818CF8"


class EmployeeCreate(BaseModel):
    name: str
    email: str
    role: str
    department: str
    skills: list[str] = Field(default_factory=list)
    joined_date: datetime
    availability: Availability = Availability.AVAILABLE


class EmployeeUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = None
    role: Optional[str] = None
    department: Optional[str] = None
    skills: Optional[list[str]] = None
    availability: Optional[Availability] = None
    leave_start: Optional[datetime] = None
    leave_end: Optional[datetime] = None


# Case models
class CaseBase(BaseModel):
    title: str
    description: str
    category: Category
    priority: Priority
    reported_by: Reporter
    affected_service: Optional[str] = None
    location: Optional[str] = None
    contact_email: Optional[str] = None


class CaseCreate(CaseBase):
    pass


class CaseUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    category: Optional[Category] = None
    priority: Optional[Priority] = None
    status: Optional[Status] = None
    assignee_id: Optional[str] = None
    sla_override: Optional[datetime] = None
    internal_note: Optional[str] = None


class Case(CaseBase):
    id: str
    status: Status = Status.OPEN
    assignee_id: Optional[str] = None
    assignee: Optional[Employee] = None
    created_at: datetime
    updated_at: datetime
    sla_deadline: datetime
    sla_response_deadline: datetime
    sla_override: Optional[datetime] = None
    activities: list[Activity] = Field(default_factory=list)


class CaseListItem(BaseModel):
    """Simplified case for list views."""
    id: str
    title: str
    category: Category
    priority: Priority
    status: Status
    reported_by: Reporter
    assignee: Optional[Employee] = None
    created_at: datetime
    sla_deadline: datetime
    sla_remaining: str  # "1h left", "Done", etc.


# Assignment model
class AssignRequest(BaseModel):
    employee_id: str
    sla_override: Optional[datetime] = None


# Worklist task models
class WorklistTask(BaseModel):
    id: str
    client: str
    project: str
    step: str
    task_name: str
    status: TaskStatus
    assigned_to: str
    due_date: Optional[datetime] = None


class WorklistTaskUpdate(BaseModel):
    status: TaskStatus


# Dashboard metrics
class DashboardMetrics(BaseModel):
    total_tickets: int
    open_tickets: int
    in_progress_tickets: int
    resolved_today: int
    sla_breached: int
    avg_resolve_time: float


class StatusDistribution(BaseModel):
    open: int
    in_progress: int
    resolved: int


class PriorityDistribution(BaseModel):
    critical: int
    high: int
    medium: int
    low: int


class CategoryCount(BaseModel):
    category: Category
    count: int
    icon: str


class EmployeeWorkload(BaseModel):
    employee: Employee
    open_count: int
    in_progress_count: int
    resolved_count: int


class SLAHealth(BaseModel):
    within_sla_percent: float
    at_risk_percent: float
    breached_percent: float


class BreachedCase(BaseModel):
    id: str
    title: str
    assignee_name: Optional[str]
    hours_overdue: float


# Reports models
class MonthlyMetrics(BaseModel):
    total_tickets: int
    resolved: int
    sla_met_percent: float
    avg_resolve_time: float
    reopened: int
    csat_score: float


class DailyVolume(BaseModel):
    day: int
    count: int
    is_spike: bool = False


class CategoryVolume(BaseModel):
    category: str
    count: int
    color: str


class EmployeePerformance(BaseModel):
    employee: Employee
    resolved: int
    sla_percent: float
    avg_time: float


class SLACompliance(BaseModel):
    priority: Priority
    target_hours: int
    actual_hours: float


class WeeklyResolveTime(BaseModel):
    week: str
    hours: float


# Internal note
class NoteCreate(BaseModel):
    content: str
    performed_by: str
