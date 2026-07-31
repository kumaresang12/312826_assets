"""Pydantic models for AIRE Worklist API."""

from datetime import datetime
from enum import Enum
from typing import Optional

from pydantic import BaseModel, Field


# === Enums ===

class RequestStatus(str, Enum):
    OPEN = "open"
    IN_PROGRESS = "in_progress"
    RESOLVED = "resolved"
    CLOSED = "closed"


class PriorityLevel(str, Enum):
    CRITICAL = "critical"
    HIGH = "high"
    MEDIUM = "medium"
    LOW = "low"


class EmployeeAvailability(str, Enum):
    AVAILABLE = "available"
    BUSY = "busy"
    ON_LEAVE = "on_leave"
    UNAVAILABLE = "unavailable"


class TaskStatus(str, Enum):
    REVIEW = "review"
    APPROVAL = "approval"
    INPUT_REQUIRED = "input_required"
    COMPLETED = "completed"


class ActivityType(str, Enum):
    CREATED = "created"
    ASSIGNED = "assigned"
    STATUS_CHANGED = "status_changed"
    NOTE_ADDED = "note_added"
    COMMENT = "comment"
    SLA_OVERRIDDEN = "sla_overridden"


# === Reference Data Models ===

class Category(BaseModel):
    id: str
    name: str
    icon: Optional[str] = None


class Priority(BaseModel):
    id: str
    name: str
    level: int  # 1-4 (1 = Critical)
    sla_response_hours: int
    sla_resolution_hours: int
    color: str


class Status(BaseModel):
    id: str
    name: str
    order: int


# === Reporter Model ===

class Reporter(BaseModel):
    id: Optional[str] = None
    name: str
    email: str
    department: Optional[str] = None


# === Activity Model ===

class Activity(BaseModel):
    id: str
    request_id: str
    type: ActivityType
    actor: str
    description: str
    timestamp: datetime
    metadata: Optional[dict] = None


# === Internal Note Model ===

class Note(BaseModel):
    id: str
    content: str
    author_id: str
    author_name: str
    created_at: datetime


# === Attachment Model ===

class Attachment(BaseModel):
    id: str
    filename: str
    mime_type: str
    size: int
    url: str
    uploaded_at: datetime


# === Employee Models ===

class EmployeeStats(BaseModel):
    active_tickets: int = 0
    critical_tickets: int = 0
    resolved_this_month: int = 0
    avg_resolve_time_hours: float = 0.0


class Employee(BaseModel):
    id: str
    name: str
    email: str
    avatar: Optional[str] = None
    role: str
    specialty: str
    skills: list[str] = Field(default_factory=list)
    availability: EmployeeAvailability = EmployeeAvailability.AVAILABLE
    leave_end_date: Optional[datetime] = None
    joined_at: datetime
    stats: EmployeeStats = Field(default_factory=EmployeeStats)


class EmployeeCreate(BaseModel):
    name: str
    email: str
    role: str
    specialty: str
    skills: list[str] = Field(default_factory=list)
    availability: EmployeeAvailability = EmployeeAvailability.AVAILABLE


class EmployeeUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = None
    role: Optional[str] = None
    specialty: Optional[str] = None
    skills: Optional[list[str]] = None
    availability: Optional[EmployeeAvailability] = None
    leave_end_date: Optional[datetime] = None


# === Request Models ===

class Request(BaseModel):
    id: str
    title: str
    description: str
    category_id: str
    category_name: str
    priority: PriorityLevel
    status: RequestStatus
    assignee_id: Optional[str] = None
    assignee_name: Optional[str] = None
    reporter: Reporter
    affected_service: Optional[str] = None
    location: Optional[str] = None
    attachments: list[Attachment] = Field(default_factory=list)
    internal_notes: list[Note] = Field(default_factory=list)
    activity_log: list[Activity] = Field(default_factory=list)
    sla_deadline: datetime
    sla_overridden: bool = False
    created_at: datetime
    updated_at: datetime
    resolved_at: Optional[datetime] = None
    closed_at: Optional[datetime] = None


class RequestCreate(BaseModel):
    title: str
    description: str
    category_id: str
    priority: PriorityLevel
    reporter_name: str
    reporter_email: str
    reporter_department: Optional[str] = None
    affected_service: Optional[str] = None
    location: Optional[str] = None


class RequestUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    category_id: Optional[str] = None
    priority: Optional[PriorityLevel] = None
    status: Optional[RequestStatus] = None
    affected_service: Optional[str] = None
    location: Optional[str] = None


class StatusUpdate(BaseModel):
    status: RequestStatus


class AssignRequest(BaseModel):
    employee_id: str


class NoteCreate(BaseModel):
    content: str


class SlaOverride(BaseModel):
    new_deadline: datetime


# === Dashboard Models ===

class DashboardMetrics(BaseModel):
    total_tickets: int
    open_tickets: int
    in_progress_tickets: int
    resolved_today: int
    sla_breached: int
    avg_resolve_time_hours: float
    last_updated: datetime


class TicketsByStatus(BaseModel):
    status: str
    count: int
    tickets: list[dict]


class SlaHealth(BaseModel):
    within_sla_percent: float
    at_risk_percent: float
    breached_percent: float


class EmployeeWorkload(BaseModel):
    employee_id: str
    employee_name: str
    avatar: Optional[str] = None
    open_count: int
    in_progress_count: int
    resolved_count: int
    status: str


class BreachedTicket(BaseModel):
    ticket_id: str
    title: str
    assignee_name: Optional[str]
    overdue_hours: float


# === Reports Models ===

class VolumeByDay(BaseModel):
    date: str
    count: int
    is_spike: bool = False


class CategoryBreakdown(BaseModel):
    category: str
    count: int


class EmployeePerformance(BaseModel):
    employee_id: str
    employee_name: str
    avatar: Optional[str] = None
    resolved: int
    sla_percent: float
    avg_time_hours: float


class SlaTierCompliance(BaseModel):
    priority: str
    target_hours: int
    actual_hours: float


class MonthlyReport(BaseModel):
    period: str
    total_tickets: int
    resolved: int
    sla_met_percentage: float
    avg_resolve_time_hours: float
    reopened: int
    csat_score: float
    volume_by_day: list[VolumeByDay]
    by_category: list[CategoryBreakdown]
    employee_performance: list[EmployeePerformance]
    sla_compliance: list[SlaTierCompliance]
    weekly_avg_resolution: list[dict]
    overall_sla_compliance: float
    csat_display: str


# === Worklist Models ===

class WorklistTask(BaseModel):
    id: str
    client_id: str
    client_name: str
    project_id: str
    project_name: str
    step_name: str
    task_name: str
    status: TaskStatus
    assignee_id: str


class WorklistClient(BaseModel):
    id: str
    name: str
    project_count: int
    task_count: int
    projects: list[dict]


# === Response Models ===

class PaginatedResponse(BaseModel):
    items: list
    total: int
    page: int
    limit: int
    total_pages: int


class RequestListResponse(BaseModel):
    items: list[Request]
    total: int
    page: int
    limit: int
    total_pages: int
    summary: dict


class EmployeeListResponse(BaseModel):
    items: list[Employee]
    total: int
    summary: dict
