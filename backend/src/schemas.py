"""Pydantic models for AIRE Worklist API."""

from datetime import datetime
from enum import Enum
from typing import Optional

from pydantic import BaseModel, EmailStr, Field


# ============================================================================
# Enumerations
# ============================================================================

class TaskStatus(str, Enum):
    REVIEW = "Review"
    INPUT_REQUIRED = "Input Required"
    APPROVAL = "Approval"
    COMPLETED = "Completed"


class RequestStatus(str, Enum):
    OPEN = "Open"
    IN_PROGRESS = "In Progress"
    RESOLVED = "Resolved"
    CLOSED = "Closed"


class Priority(str, Enum):
    CRITICAL = "Critical"
    HIGH = "High"
    MEDIUM = "Medium"
    LOW = "Low"


class Category(str, Enum):
    INFRASTRUCTURE = "Infrastructure"
    EMAIL_COMMS = "Email / Comms"
    NETWORK = "Network"
    HARDWARE = "Hardware"
    ONBOARDING = "Onboarding"
    SOFTWARE = "Software"
    FACILITIES = "Facilities"


class AvailabilityStatus(str, Enum):
    AVAILABLE = "Available"
    BUSY = "Busy"
    ON_LEAVE = "On leave"
    UNAVAILABLE = "Unavailable"


class ActivityType(str, Enum):
    CREATED = "created"
    ASSIGNED = "assigned"
    STATUS_CHANGED = "status_changed"
    COMMENT_ADDED = "comment_added"
    PRIORITY_CHANGED = "priority_changed"
    DUE_DATE_CHANGED = "due_date_changed"


# ============================================================================
# Client Models
# ============================================================================

class ClientBase(BaseModel):
    name: str


class ClientCreate(ClientBase):
    pass


class Client(ClientBase):
    id: str
    project_count: int = 0
    task_count: int = 0
    created_at: datetime
    updated_at: datetime


# ============================================================================
# Project Models
# ============================================================================

class ProjectBase(BaseModel):
    name: str
    client_id: str


class ProjectCreate(ProjectBase):
    pass


class Project(ProjectBase):
    id: str
    step_count: int = 0
    task_count: int = 0
    status: str = "Active"
    created_at: datetime
    updated_at: datetime


# ============================================================================
# Step Models
# ============================================================================

class StepBase(BaseModel):
    name: str
    project_id: str
    phase: str = ""
    order: int = 0


class StepCreate(StepBase):
    pass


class Step(StepBase):
    id: str
    task_count: int = 0


# ============================================================================
# Task Models
# ============================================================================

class TaskBase(BaseModel):
    name: str
    step_id: str
    project_id: str
    client_id: str
    status: TaskStatus = TaskStatus.REVIEW
    assignee_id: Optional[str] = None
    due_date: Optional[datetime] = None


class TaskCreate(TaskBase):
    pass


class TaskUpdate(BaseModel):
    name: Optional[str] = None
    status: Optional[TaskStatus] = None
    assignee_id: Optional[str] = None
    due_date: Optional[datetime] = None


class Task(TaskBase):
    id: str
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


# ============================================================================
# Attachment Models
# ============================================================================

class Attachment(BaseModel):
    id: str
    filename: str
    mime_type: str
    size: int
    url: str
    uploaded_at: datetime


# ============================================================================
# Request/Ticket Models
# ============================================================================

class RequestBase(BaseModel):
    title: str
    description: str
    category: Category
    priority: Priority
    reported_by_id: str
    affected_service: Optional[str] = None
    location: Optional[str] = None
    contact_email: Optional[EmailStr] = None


class RequestCreate(RequestBase):
    pass


class RequestUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    category: Optional[Category] = None
    priority: Optional[Priority] = None
    status: Optional[RequestStatus] = None
    assignee_id: Optional[str] = None
    affected_service: Optional[str] = None
    location: Optional[str] = None


class Request(RequestBase):
    id: str
    ticket_id: str  # e.g., "INC-1042"
    status: RequestStatus = RequestStatus.OPEN
    assignee_id: Optional[str] = None
    attachments: list[Attachment] = []
    sla_deadline: datetime
    sla_response_deadline: datetime
    created_at: datetime
    updated_at: datetime
    resolved_at: Optional[datetime] = None


class RequestWithDetails(Request):
    reported_by_name: str = ""
    assignee_name: Optional[str] = None


# ============================================================================
# Employee Models
# ============================================================================

class EmployeeBase(BaseModel):
    name: str
    email: EmailStr
    role: str
    department: str
    skills: list[str] = []
    avatar: Optional[str] = None


class EmployeeCreate(EmployeeBase):
    pass


class EmployeeUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[EmailStr] = None
    role: Optional[str] = None
    department: Optional[str] = None
    skills: Optional[list[str]] = None
    availability: Optional[AvailabilityStatus] = None
    leave_start_date: Optional[datetime] = None
    leave_end_date: Optional[datetime] = None


class Employee(EmployeeBase):
    id: str
    availability: AvailabilityStatus = AvailabilityStatus.AVAILABLE
    leave_start_date: Optional[datetime] = None
    leave_end_date: Optional[datetime] = None
    active_ticket_count: int = 0
    resolved_ticket_count: int = 0
    average_resolve_time: float = 0.0  # in hours
    joined_at: datetime


# ============================================================================
# Activity Log Models
# ============================================================================

class ActivityEntryBase(BaseModel):
    request_id: str
    activity_type: ActivityType
    actor_id: str
    actor_name: str
    description: str
    metadata: Optional[dict] = None


class ActivityEntryCreate(ActivityEntryBase):
    pass


class ActivityEntry(ActivityEntryBase):
    id: str
    created_at: datetime


# ============================================================================
# Internal Note Models
# ============================================================================

class InternalNoteBase(BaseModel):
    request_id: str
    author_id: str
    content: str


class InternalNoteCreate(InternalNoteBase):
    pass


class InternalNote(InternalNoteBase):
    id: str
    author_name: str = ""
    created_at: datetime


# ============================================================================
# Worklist Response Models
# ============================================================================

class WorklistTask(BaseModel):
    id: str
    name: str
    status: TaskStatus
    step_name: str


class WorklistStep(BaseModel):
    id: str
    name: str
    tasks: list[WorklistTask] = []


class WorklistProject(BaseModel):
    id: str
    name: str
    step_count: int
    task_count: int
    steps: list[WorklistStep] = []


class WorklistClient(BaseModel):
    id: str
    name: str
    project_count: int
    task_count: int
    projects: list[WorklistProject] = []


class WorklistResponse(BaseModel):
    clients: list[WorklistClient]
    total_tasks: int
    total_clients: int


class FilterOptions(BaseModel):
    clients: list[dict]
    projects: list[dict]
    steps: list[dict]
    statuses: list[str]


# ============================================================================
# Dashboard Response Models
# ============================================================================

class DashboardSummary(BaseModel):
    total_tickets: int
    open_count: int
    in_progress_count: int
    resolved_today: int
    sla_breached: int
    avg_resolve_time: float  # in hours


class StatusBreakdown(BaseModel):
    status: str
    count: int


class PriorityBreakdown(BaseModel):
    priority: str
    count: int


class CategoryCount(BaseModel):
    category: str
    count: int


class EmployeeWorkload(BaseModel):
    id: str
    name: str
    open_count: int
    in_progress_count: int
    resolved_count: int
    status: AvailabilityStatus


class SLAHealth(BaseModel):
    within_sla_percent: float
    at_risk_percent: float
    breached_percent: float


class BreachedTicket(BaseModel):
    id: str
    ticket_id: str
    title: str
    assignee_name: Optional[str]
    overdue_hours: float


# ============================================================================
# Request List Response
# ============================================================================

class RequestListItem(BaseModel):
    id: str
    ticket_id: str
    title: str
    category: Category
    priority: Priority
    status: RequestStatus
    assignee_id: Optional[str]
    assignee_name: Optional[str]
    reported_by_id: str
    reported_by_name: str
    created_at: datetime
    sla_deadline: datetime
    sla_status: str  # "ok", "at_risk", "breached", "done"
    sla_time_remaining: Optional[str]  # e.g., "4h left", "1h left"


class RequestListResponse(BaseModel):
    items: list[RequestListItem]
    total: int
    page: int
    limit: int
    stats: dict


# ============================================================================
# Assignment Models
# ============================================================================

class AssignRequest(BaseModel):
    employee_id: str
    override_due_date: Optional[datetime] = None


class AddNoteRequest(BaseModel):
    content: str


# ============================================================================
# Pagination and Response Wrappers
# ============================================================================

class PaginatedResponse(BaseModel):
    items: list
    total: int
    page: int
    limit: int


class EmployeeListResponse(BaseModel):
    items: list[Employee]
    total: int
    page: int
    limit: int
    stats: dict
