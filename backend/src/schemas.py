"""Pydantic models for AIRE Worklist Dashboard."""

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


class PriorityLevel(str, Enum):
    CRITICAL = "Critical"
    HIGH = "High"
    MEDIUM = "Medium"
    LOW = "Low"


class EmployeeStatus(str, Enum):
    AVAILABLE = "Available"
    BUSY = "Busy"
    ON_LEAVE = "On Leave"
    UNAVAILABLE = "Unavailable"


class EmployeeLevel(str, Enum):
    JUNIOR = "Junior"
    MID = "Mid"
    SENIOR = "Senior"


class ActivityType(str, Enum):
    ASSIGNMENT = "assignment"
    STATUS_CHANGE = "status_change"
    COMMENT = "comment"
    NOTE = "note"
    CREATED = "created"


# Category Schema
class Category(BaseModel):
    id: str
    name: str
    icon: str
    is_active: bool = True


class CategoryCreate(BaseModel):
    name: str
    icon: str = "folder"
    is_active: bool = True


# Priority Schema
class Priority(BaseModel):
    id: str
    name: str
    level: int
    response_hours: int
    resolution_hours: int
    color: str


class PriorityCreate(BaseModel):
    name: str
    level: int
    response_hours: int
    resolution_hours: int
    color: str


# Employee Schema
class Employee(BaseModel):
    id: str
    name: str
    email: str
    role: str
    level: EmployeeLevel
    specialty: str
    skills: list[str]
    status: EmployeeStatus
    leave_start: Optional[date] = None
    leave_end: Optional[date] = None
    joined_at: date
    avatar_url: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class EmployeeCreate(BaseModel):
    name: str
    email: str
    role: str
    level: EmployeeLevel = EmployeeLevel.MID
    specialty: str
    skills: list[str] = Field(default_factory=list)
    status: EmployeeStatus = EmployeeStatus.AVAILABLE
    leave_start: Optional[date] = None
    leave_end: Optional[date] = None
    joined_at: Optional[date] = None


class EmployeeUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = None
    role: Optional[str] = None
    level: Optional[EmployeeLevel] = None
    specialty: Optional[str] = None
    skills: Optional[list[str]] = None
    status: Optional[EmployeeStatus] = None
    leave_start: Optional[date] = None
    leave_end: Optional[date] = None


# Activity Schema
class Activity(BaseModel):
    id: str
    ticket_id: str
    actor_id: str
    actor_name: str
    type: ActivityType
    content: str
    metadata: Optional[dict] = None
    is_internal: bool = False
    created_at: datetime


class ActivityCreate(BaseModel):
    type: ActivityType
    content: str
    metadata: Optional[dict] = None
    is_internal: bool = False


# Ticket Schema
class Ticket(BaseModel):
    id: str
    ticket_id: str
    title: str
    description: str
    reporter_id: str
    reporter_name: str
    reporter_email: str
    assignee_id: Optional[str] = None
    assignee_name: Optional[str] = None
    category_id: str
    category_name: str
    priority_id: str
    priority_name: str
    priority_level: int
    status: TicketStatus
    affected_service: Optional[str] = None
    location: Optional[str] = None
    contact_email: Optional[str] = None
    sla_response_at: datetime
    sla_resolution_at: datetime
    sla_override_at: Optional[datetime] = None
    resolved_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class TicketCreate(BaseModel):
    title: str
    description: str = Field(max_length=1000)
    reporter_id: str
    category_id: str
    priority_id: str
    affected_service: Optional[str] = None
    location: Optional[str] = None
    contact_email: Optional[str] = None


class TicketUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = Field(default=None, max_length=1000)
    assignee_id: Optional[str] = None
    category_id: Optional[str] = None
    priority_id: Optional[str] = None
    status: Optional[TicketStatus] = None
    affected_service: Optional[str] = None
    location: Optional[str] = None
    sla_override_at: Optional[datetime] = None


class TicketAssign(BaseModel):
    employee_id: str
    sla_override_at: Optional[datetime] = None


class InternalNote(BaseModel):
    content: str


# Dashboard Schemas
class DashboardMetrics(BaseModel):
    total_tickets: int
    open_tickets: int
    in_progress_tickets: int
    resolved_today: int
    sla_breached: int
    avg_resolve_time_hours: float
    last_updated: datetime


class TicketsByStatus(BaseModel):
    status: TicketStatus
    count: int
    tickets: list[Ticket]


class TicketsByPriority(BaseModel):
    priority: str
    count: int
    color: str


class TopCategory(BaseModel):
    category_id: str
    category_name: str
    icon: str
    count: int


class EmployeeWorkload(BaseModel):
    employee_id: str
    employee_name: str
    open_count: int
    in_progress_count: int
    resolved_count: int
    status: EmployeeStatus


class SLAHealth(BaseModel):
    within_sla_count: int
    within_sla_percent: float
    at_risk_count: int
    at_risk_percent: float
    breached_count: int
    breached_percent: float


class BreachedTicket(BaseModel):
    ticket_id: str
    ticket_display_id: str
    title: str
    assignee_name: Optional[str]
    overdue_hours: float


# Reports Schemas
class MonthlyReport(BaseModel):
    month: str
    year: int
    total_tickets: int
    resolved_tickets: int
    sla_met_percent: float
    avg_resolve_time_hours: float
    reopened_count: int
    csat_score: float


class TicketVolume(BaseModel):
    date: str
    count: int
    spike: bool = False


class TicketsByCategory(BaseModel):
    category_name: str
    count: int
    icon: str


class EmployeePerformance(BaseModel):
    employee_id: str
    employee_name: str
    resolved_count: int
    sla_met_percent: float
    avg_resolve_time_hours: float


class SLACompliance(BaseModel):
    priority: str
    target_hours: int
    actual_hours: float
    compliance_percent: float


# Attachment Schema
class Attachment(BaseModel):
    id: str
    ticket_id: str
    filename: str
    file_type: str
    file_size: int
    storage_path: str
    uploaded_by: str
    created_at: datetime


class AttachmentCreate(BaseModel):
    filename: str
    file_type: str
    file_size: int


# User Schema (for reporters)
class User(BaseModel):
    id: str
    email: str
    name: str
    role: str
    avatar_url: Optional[str] = None


class UserCreate(BaseModel):
    email: str
    name: str
    role: str = "requester"
