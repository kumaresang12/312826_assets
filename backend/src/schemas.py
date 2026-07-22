"""Pydantic models for Service Desk API."""

from datetime import datetime
from enum import Enum
from typing import Optional

from pydantic import BaseModel, Field


class UserRole(str, Enum):
    EMPLOYEE = "employee"
    AGENT = "agent"
    ADMIN = "admin"


class RequestStatus(str, Enum):
    NEW = "New"
    IN_PROGRESS = "In Progress"
    PENDING = "Pending"
    RESOLVED = "Resolved"
    CLOSED = "Closed"


class Priority(str, Enum):
    LOW = "Low"
    MEDIUM = "Medium"
    HIGH = "High"
    CRITICAL = "Critical"


class SLAStatus(str, Enum):
    ON_TRACK = "On Track"
    AT_RISK = "At Risk"
    BREACHED = "Breached"


# User schemas
class User(BaseModel):
    id: str
    email: str
    name: str
    role: UserRole
    created_at: datetime


class UserCreate(BaseModel):
    email: str
    password: str
    name: str
    role: UserRole


class LoginRequest(BaseModel):
    email: str
    password: str
    role: UserRole


class LoginResponse(BaseModel):
    user: User
    token: str


# Category schemas
class SubCategory(BaseModel):
    id: str
    name: str


class Category(BaseModel):
    id: str
    name: str
    sub_categories: list[SubCategory]


class CategoryCreate(BaseModel):
    name: str
    sub_categories: list[str]


class CategoryUpdate(BaseModel):
    name: Optional[str] = None
    sub_categories: Optional[list[str]] = None


# Agent schemas
class Agent(BaseModel):
    id: str
    user_id: str
    name: str
    email: str
    assigned_requests: int = 0
    resolved_requests: int = 0


# Attachment schemas
class Attachment(BaseModel):
    id: str
    filename: str
    size: str
    uploaded_at: datetime
    uploaded_by: str


# Comment schemas
class Comment(BaseModel):
    id: str
    request_id: str
    author_id: str
    author_name: str
    content: str
    is_internal: bool = False
    created_at: datetime
    attachments: list[Attachment] = []


class CommentCreate(BaseModel):
    content: str
    is_internal: bool = False


# Activity Log schemas
class ActivityLog(BaseModel):
    id: str
    request_id: str
    action: str
    description: str
    user_id: str
    user_name: str
    created_at: datetime


# Request schemas
class ServiceRequest(BaseModel):
    id: str
    title: str
    description: str
    category: str
    sub_category: str
    priority: Priority
    status: RequestStatus
    requester_id: str
    requester_name: str
    assignee_id: Optional[str] = None
    assignee_name: Optional[str] = None
    due_date: Optional[datetime] = None
    sla_status: SLAStatus = SLAStatus.ON_TRACK
    created_at: datetime
    updated_at: datetime
    attachments: list[Attachment] = []
    comments: list[Comment] = []
    activity_log: list[ActivityLog] = []


class ServiceRequestCreate(BaseModel):
    title: str = Field(max_length=200)
    description: str = Field(max_length=5000)
    category: str
    sub_category: str
    priority: Priority = Priority.MEDIUM
    due_date: Optional[datetime] = None
    assignee_id: Optional[str] = None


class ServiceRequestUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=5000)
    category: Optional[str] = None
    sub_category: Optional[str] = None
    priority: Optional[Priority] = None
    status: Optional[RequestStatus] = None
    assignee_id: Optional[str] = None
    due_date: Optional[datetime] = None


class ServiceRequestSummary(BaseModel):
    id: str
    title: str
    requester_name: str
    category: str
    priority: Priority
    status: RequestStatus
    assignee_name: Optional[str]
    created_at: datetime
    sla_status: SLAStatus


# Bulk action schemas
class BulkStatusUpdate(BaseModel):
    request_ids: list[str]
    status: RequestStatus


class BulkAssignUpdate(BaseModel):
    request_ids: list[str]
    assignee_id: str


# Report schemas
class KPIMetrics(BaseModel):
    total_requests: int
    open_requests: int
    resolved_requests: int
    avg_resolution_time_hours: float
    sla_compliance_rate: float


class StatusDistribution(BaseModel):
    status: str
    count: int
    percentage: float


class CategoryDistribution(BaseModel):
    category: str
    count: int
    percentage: float


class RequestTrend(BaseModel):
    date: str
    new_requests: int
    resolved_requests: int


class AgentPerformance(BaseModel):
    agent_id: str
    agent_name: str
    assigned_count: int
    resolved_count: int
    avg_resolution_hours: float
    satisfaction_score: float


class ReportData(BaseModel):
    kpis: KPIMetrics
    status_distribution: list[StatusDistribution]
    category_distribution: list[CategoryDistribution]
    trends: list[RequestTrend]
    agent_performance: list[AgentPerformance]


# Settings schemas
class SLARule(BaseModel):
    id: str
    priority: Priority
    response_time_hours: int
    resolution_time_hours: int


class SLARuleCreate(BaseModel):
    priority: Priority
    response_time_hours: int
    resolution_time_hours: int


class GeneralSettings(BaseModel):
    company_name: str
    support_email: str
    auto_assign_enabled: bool
    max_attachment_size_mb: int


class NotificationPreferences(BaseModel):
    email_on_new_request: bool = True
    email_on_status_change: bool = True
    email_on_comment: bool = True
    email_on_assignment: bool = True


# Notification schemas
class Notification(BaseModel):
    id: str
    user_id: str
    title: str
    message: str
    is_read: bool = False
    created_at: datetime
    link: Optional[str] = None


# Paginated response
class PaginatedResponse(BaseModel):
    items: list
    total: int
    page: int
    page_size: int
    total_pages: int
