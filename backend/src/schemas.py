"""Pydantic models for AIRE Worklist API."""

from datetime import datetime
from enum import Enum
from typing import Optional

from pydantic import BaseModel, EmailStr, Field


# =============================================================================
# Enums
# =============================================================================

class ProjectStatus(str, Enum):
    ON_TRACK = "On track"
    AT_RISK = "At risk"
    PLANNING = "Planning"
    OVERDUE = "Overdue"


class UserRole(str, Enum):
    ADMIN = "Admin"
    MEMBER = "Member"


class UserStatus(str, Enum):
    ACTIVE = "Active"
    PENDING = "Pending"


class TaskStatus(str, Enum):
    REVIEW = "Review"
    APPROVAL = "Approval"
    INPUT_REQUIRED = "Input Required"
    COMPLETED = "Completed"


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
    ON_LEAVE = "On leave"


# =============================================================================
# Project Models
# =============================================================================

class ProjectMember(BaseModel):
    """Lightweight member reference for project."""
    id: str
    name: str
    initials: str
    color: str


class ProjectBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = None
    status: ProjectStatus = ProjectStatus.PLANNING
    due_date: Optional[datetime] = None


class ProjectCreate(ProjectBase):
    member_ids: list[str] = []


class ProjectUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=200)
    description: Optional[str] = None
    status: Optional[ProjectStatus] = None
    due_date: Optional[datetime] = None
    member_ids: Optional[list[str]] = None


class Project(ProjectBase):
    id: str
    members: list[ProjectMember] = []
    total_tasks: int = 0
    completed_tasks: int = 0
    created_at: datetime
    updated_at: datetime

    @property
    def progress(self) -> int:
        if self.total_tasks == 0:
            return 0
        return int((self.completed_tasks / self.total_tasks) * 100)


class ProjectResponse(BaseModel):
    id: str
    name: str
    description: Optional[str]
    status: ProjectStatus
    due_date: Optional[datetime]
    members: list[ProjectMember]
    total_tasks: int
    completed_tasks: int
    progress: int
    created_at: datetime
    updated_at: datetime


# =============================================================================
# User Models
# =============================================================================

class AssignedProject(BaseModel):
    """Lightweight project reference for user."""
    id: str
    name: str


class UserBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=200)
    email: EmailStr
    role: UserRole = UserRole.MEMBER
    avatar_color: str = "#6366F1"


class UserCreate(UserBase):
    pass


class UserUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=200)
    email: Optional[EmailStr] = None
    role: Optional[UserRole] = None
    status: Optional[UserStatus] = None
    avatar_color: Optional[str] = None


class User(UserBase):
    id: str
    status: UserStatus = UserStatus.ACTIVE
    initials: str
    assigned_projects: list[AssignedProject] = []
    task_count: int = 0
    joined_at: datetime


class UserResponse(BaseModel):
    id: str
    name: str
    email: str
    role: UserRole
    status: UserStatus
    initials: str
    avatar_color: str
    assigned_projects: list[AssignedProject]
    task_count: int
    joined_at: datetime


# =============================================================================
# Client Models
# =============================================================================

class ClientBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=200)


class ClientCreate(ClientBase):
    pass


class Client(ClientBase):
    id: str
    project_count: int = 0
    task_count: int = 0


class ClientResponse(BaseModel):
    id: str
    name: str
    project_count: int
    task_count: int


# =============================================================================
# Step Models (for Worklist hierarchy)
# =============================================================================

class StepBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=200)
    project_id: str


class StepCreate(StepBase):
    pass


class Step(StepBase):
    id: str
    task_count: int = 0


class StepResponse(BaseModel):
    id: str
    name: str
    project_id: str
    task_count: int


# =============================================================================
# Task Models
# =============================================================================

class TaskBase(BaseModel):
    title: str = Field(..., min_length=1, max_length=500)
    description: Optional[str] = None
    status: TaskStatus = TaskStatus.REVIEW
    project_id: str
    step_id: str
    client_id: str
    assignee_id: Optional[str] = None
    due_date: Optional[datetime] = None


class TaskCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=500)
    description: Optional[str] = None
    status: TaskStatus = TaskStatus.REVIEW
    project_id: str
    step_id: str
    client_id: str
    assignee_id: Optional[str] = None
    due_date: Optional[datetime] = None


class TaskUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=1, max_length=500)
    description: Optional[str] = None
    status: Optional[TaskStatus] = None
    assignee_id: Optional[str] = None
    due_date: Optional[datetime] = None


class Task(TaskBase):
    id: str
    created_at: datetime
    updated_at: datetime


class TaskResponse(BaseModel):
    id: str
    title: str
    description: Optional[str]
    status: TaskStatus
    project_id: str
    step_id: str
    client_id: str
    assignee_id: Optional[str]
    due_date: Optional[datetime]
    created_at: datetime
    updated_at: datetime


# =============================================================================
# Employee Models (Service Desk)
# =============================================================================

class EmployeeBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=200)
    email: EmailStr
    role: str = "Engineer"
    skills: list[str] = []
    availability: EmployeeAvailability = EmployeeAvailability.AVAILABLE
    leave_return_date: Optional[datetime] = None


class EmployeeCreate(EmployeeBase):
    pass


class EmployeeUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=200)
    email: Optional[EmailStr] = None
    role: Optional[str] = None
    skills: Optional[list[str]] = None
    availability: Optional[EmployeeAvailability] = None
    leave_return_date: Optional[datetime] = None


class Employee(EmployeeBase):
    id: str
    initials: str
    avatar_color: str = "#10B981"
    active_tickets: int = 0
    resolved_tickets: int = 0
    avg_resolve_time: float = 0.0  # hours
    joined_at: datetime


class EmployeeResponse(BaseModel):
    id: str
    name: str
    email: str
    role: str
    initials: str
    avatar_color: str
    skills: list[str]
    availability: EmployeeAvailability
    leave_return_date: Optional[datetime]
    active_tickets: int
    resolved_tickets: int
    avg_resolve_time: float
    joined_at: datetime


# =============================================================================
# Ticket Models (Service Desk)
# =============================================================================

class TicketActivity(BaseModel):
    id: str
    action: str
    actor: str
    timestamp: datetime
    details: Optional[str] = None


class TicketBase(BaseModel):
    title: str = Field(..., min_length=1, max_length=500)
    description: Optional[str] = None
    priority: TicketPriority = TicketPriority.MEDIUM
    status: TicketStatus = TicketStatus.OPEN
    category: str = "General"
    reporter: str
    affected_services: list[str] = []
    location: Optional[str] = None


class TicketCreate(TicketBase):
    pass


class TicketUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=1, max_length=500)
    description: Optional[str] = None
    priority: Optional[TicketPriority] = None
    status: Optional[TicketStatus] = None
    category: Optional[str] = None
    assignee_id: Optional[str] = None
    due_date: Optional[datetime] = None


class Ticket(TicketBase):
    id: str
    ticket_number: str  # e.g., "INC-1042"
    assignee_id: Optional[str] = None
    sla_response_deadline: Optional[datetime] = None
    sla_resolution_deadline: Optional[datetime] = None
    due_date: Optional[datetime] = None
    activities: list[TicketActivity] = []
    created_at: datetime
    updated_at: datetime


class TicketResponse(BaseModel):
    id: str
    ticket_number: str
    title: str
    description: Optional[str]
    priority: TicketPriority
    status: TicketStatus
    category: str
    reporter: str
    affected_services: list[str]
    location: Optional[str]
    assignee_id: Optional[str]
    sla_response_deadline: Optional[datetime]
    sla_resolution_deadline: Optional[datetime]
    due_date: Optional[datetime]
    activities: list[TicketActivity]
    created_at: datetime
    updated_at: datetime


# =============================================================================
# Dashboard Metrics Models
# =============================================================================

class DashboardMetrics(BaseModel):
    total_tickets: int
    open_tickets: int
    in_progress_tickets: int
    resolved_today: int
    sla_breached: int
    avg_resolve_time: float
    last_updated: datetime


class TicketsByStatus(BaseModel):
    open: int
    in_progress: int
    resolved: int


class TicketsByPriority(BaseModel):
    critical: int
    high: int
    medium: int
    low: int


class TopCategory(BaseModel):
    name: str
    count: int
    icon: str


class SLAHealth(BaseModel):
    within_sla_percent: int
    at_risk_percent: int
    breached_percent: int


class BreachedTicket(BaseModel):
    id: str
    ticket_number: str
    title: str
    assignee_name: Optional[str]
    overdue_duration: str


class EmployeeWorkload(BaseModel):
    id: str
    name: str
    open: int
    in_progress: int
    resolved: int
    status: EmployeeAvailability


# =============================================================================
# Worklist Models
# =============================================================================

class WorklistTask(BaseModel):
    id: str
    title: str
    status: TaskStatus


class WorklistStep(BaseModel):
    id: str
    name: str
    tasks: list[WorklistTask]


class WorklistProject(BaseModel):
    id: str
    name: str
    step_count: int
    task_count: int
    steps: list[WorklistStep]


class WorklistClient(BaseModel):
    id: str
    name: str
    project_count: int
    task_count: int
    projects: list[WorklistProject]


class WorklistResponse(BaseModel):
    clients: list[WorklistClient]
    total_tasks: int
    total_clients: int


# =============================================================================
# Summary/Stats Models
# =============================================================================

class ProjectsSummary(BaseModel):
    total: int
    on_track: int
    at_risk: int
    planning: int
    overdue: int
    total_tasks: int


class UsersSummary(BaseModel):
    total: int
    admins: int
    members: int
    pending: int
    total_tasks: int


class EmployeesSummary(BaseModel):
    total: int
    available: int
    busy: int
    on_leave: int
    avg_tickets_per_person: float
    team_avg_resolve_time: float
