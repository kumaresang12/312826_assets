"""Pydantic schemas for the Service Request Tracker."""
from datetime import datetime
from enum import Enum
from typing import Optional
from pydantic import BaseModel, Field


class UserRole(str, Enum):
    EMPLOYEE = "employee"
    AGENT = "agent"
    ADMIN = "admin"


class Priority(str, Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"


class RequestStatus(str, Enum):
    OPEN = "open"
    IN_PROGRESS = "in-progress"
    PENDING_INFO = "pending-info"
    RESOLVED = "resolved"
    CLOSED = "closed"
    CANCELLED = "cancelled"


class SLAStatus(str, Enum):
    ON_TRACK = "on-track"
    AT_RISK = "at-risk"
    BREACHED = "breached"


class NotificationChannel(str, Enum):
    EMAIL = "email"
    IN_APP = "in_app"
    SLACK = "slack"
    WEBHOOK = "webhook"


class NotificationEvent(str, Enum):
    REQUEST_CREATED = "request_created"
    REQUEST_ASSIGNED = "request_assigned"
    STATUS_CHANGED = "status_changed"
    COMMENT_ADDED = "comment_added"
    SLA_APPROACHING = "sla_approaching"
    SLA_BREACHED = "sla_breached"
    REQUEST_RESOLVED = "request_resolved"


# User schemas
class UserBase(BaseModel):
    email: str
    first_name: str
    last_name: str
    role: UserRole
    department: Optional[str] = None
    is_active: bool = True


class UserCreate(UserBase):
    password: str


class UserUpdate(BaseModel):
    email: Optional[str] = None
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    role: Optional[UserRole] = None
    department: Optional[str] = None
    is_active: Optional[bool] = None


class User(UserBase):
    id: str
    created_at: datetime
    updated_at: datetime
    last_login: Optional[datetime] = None


class UserWithPassword(User):
    password_hash: str


# Auth schemas
class LoginRequest(BaseModel):
    email: str
    password: str
    remember_me: bool = False


class LoginResponse(BaseModel):
    user: User
    token: str


class AuthStatus(BaseModel):
    authenticated: bool
    user: Optional[User] = None


# Category schemas
class CategoryBase(BaseModel):
    name: str
    description: Optional[str] = None
    parent_id: Optional[str] = None
    icon: Optional[str] = None
    color: Optional[str] = None
    is_active: bool = True
    sort_order: int = 0
    default_priority: Optional[Priority] = None
    default_assignee_id: Optional[str] = None
    sla_rule_id: Optional[str] = None


class CategoryCreate(CategoryBase):
    pass


class CategoryUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    parent_id: Optional[str] = None
    icon: Optional[str] = None
    color: Optional[str] = None
    is_active: Optional[bool] = None
    sort_order: Optional[int] = None
    default_priority: Optional[Priority] = None
    default_assignee_id: Optional[str] = None
    sla_rule_id: Optional[str] = None


class Category(CategoryBase):
    id: str
    created_at: datetime
    updated_at: datetime


# SLA Rule schemas
class EscalationLevel(BaseModel):
    trigger_at: int  # percentage of time elapsed
    notify_roles: list[UserRole] = []
    notify_user_ids: list[str] = []
    action: str = "notify"  # notify or reassign


class BusinessHoursSchedule(BaseModel):
    monday: Optional[tuple[str, str]] = ("09:00", "17:00")
    tuesday: Optional[tuple[str, str]] = ("09:00", "17:00")
    wednesday: Optional[tuple[str, str]] = ("09:00", "17:00")
    thursday: Optional[tuple[str, str]] = ("09:00", "17:00")
    friday: Optional[tuple[str, str]] = ("09:00", "17:00")
    saturday: Optional[tuple[str, str]] = None
    sunday: Optional[tuple[str, str]] = None


class SLARuleBase(BaseModel):
    name: str
    description: Optional[str] = None
    is_active: bool = True
    priorities: list[Priority] = []
    category_ids: list[str] = []
    response_time_minutes: int = 60
    resolution_time_minutes: int = 480
    business_hours_enabled: bool = True
    business_hours: Optional[BusinessHoursSchedule] = None
    escalation_enabled: bool = False
    escalation_levels: list[EscalationLevel] = []


class SLARuleCreate(SLARuleBase):
    pass


class SLARuleUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    is_active: Optional[bool] = None
    priorities: Optional[list[Priority]] = None
    category_ids: Optional[list[str]] = None
    response_time_minutes: Optional[int] = None
    resolution_time_minutes: Optional[int] = None
    business_hours_enabled: Optional[bool] = None
    business_hours: Optional[BusinessHoursSchedule] = None
    escalation_enabled: Optional[bool] = None
    escalation_levels: Optional[list[EscalationLevel]] = None


class SLARule(SLARuleBase):
    id: str
    created_at: datetime
    updated_at: datetime


# SLA Info for request
class SLAInfo(BaseModel):
    rule_id: Optional[str] = None
    rule_name: Optional[str] = None
    response_deadline: Optional[datetime] = None
    resolution_deadline: Optional[datetime] = None
    response_status: str = "pending"  # pending, met, breached
    resolution_status: str = "on-track"  # on-track, at-risk, breached
    time_remaining_seconds: Optional[int] = None
    breached_at: Optional[datetime] = None


# Attachment schemas
class AttachmentBase(BaseModel):
    filename: str
    file_type: str
    file_size: int
    url: str


class AttachmentCreate(AttachmentBase):
    request_id: Optional[str] = None
    comment_id: Optional[str] = None


class Attachment(AttachmentBase):
    id: str
    request_id: Optional[str] = None
    comment_id: Optional[str] = None
    uploaded_by_id: str
    created_at: datetime


# Comment schemas
class CommentBase(BaseModel):
    content: str
    comment_type: str = "public"  # public or internal


class CommentCreate(CommentBase):
    pass


class CommentUpdate(BaseModel):
    content: Optional[str] = None


class Comment(CommentBase):
    id: str
    request_id: str
    author_id: str
    author: Optional[User] = None
    attachments: list[Attachment] = []
    created_at: datetime
    updated_at: Optional[datetime] = None
    is_edited: bool = False


# Activity Log schemas
class ActivityAction(str, Enum):
    CREATED = "created"
    STATUS_CHANGED = "status_changed"
    PRIORITY_CHANGED = "priority_changed"
    ASSIGNED = "assigned"
    UNASSIGNED = "unassigned"
    COMMENT_ADDED = "comment_added"
    ATTACHMENT_ADDED = "attachment_added"
    ATTACHMENT_REMOVED = "attachment_removed"
    SLA_BREACHED = "sla_breached"
    RESOLVED = "resolved"
    CLOSED = "closed"
    REOPENED = "reopened"


class ActivityLogEntry(BaseModel):
    id: str
    request_id: str
    actor_id: str
    actor: Optional[User] = None
    action: ActivityAction
    details: dict = {}
    timestamp: datetime


# Service Request schemas
class ServiceRequestBase(BaseModel):
    title: str = Field(..., min_length=10, max_length=200)
    description: str = Field(..., min_length=50, max_length=5000)
    category_id: str
    subcategory_id: Optional[str] = None
    priority: Priority = Priority.MEDIUM


class ServiceRequestCreate(ServiceRequestBase):
    pass


class ServiceRequestUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    category_id: Optional[str] = None
    subcategory_id: Optional[str] = None
    priority: Optional[Priority] = None
    status: Optional[RequestStatus] = None
    assignee_id: Optional[str] = None


class ServiceRequest(ServiceRequestBase):
    id: str
    status: RequestStatus = RequestStatus.OPEN
    requester_id: str
    requester: Optional[User] = None
    assignee_id: Optional[str] = None
    assignee: Optional[User] = None
    category: Optional[Category] = None
    subcategory: Optional[Category] = None
    sla: Optional[SLAInfo] = None
    attachments: list[Attachment] = []
    created_at: datetime
    updated_at: datetime
    resolved_at: Optional[datetime] = None
    closed_at: Optional[datetime] = None


class ServiceRequestListItem(BaseModel):
    id: str
    title: str
    status: RequestStatus
    priority: Priority
    category_id: str
    category_name: Optional[str] = None
    requester_id: str
    requester_name: Optional[str] = None
    assignee_id: Optional[str] = None
    assignee_name: Optional[str] = None
    sla_status: Optional[str] = None
    created_at: datetime
    updated_at: datetime


# Notification schemas
class NotificationBase(BaseModel):
    title: str
    message: str
    notification_type: str
    link: Optional[str] = None


class Notification(NotificationBase):
    id: str
    user_id: str
    is_read: bool = False
    created_at: datetime


# Notification Rule schemas
class RoleNotificationRule(BaseModel):
    id: str
    role: UserRole
    events: list[NotificationEvent] = []
    channels: list[NotificationChannel] = []
    is_active: bool = True


class SLANotificationRule(BaseModel):
    id: str
    name: str
    trigger: str  # approaching or breached
    threshold_percent: Optional[int] = None
    notify_assignee: bool = True
    notify_requester: bool = False
    notify_roles: list[UserRole] = []
    notify_user_ids: list[str] = []
    channels: list[NotificationChannel] = []
    is_active: bool = True


class CategoryNotificationRule(BaseModel):
    id: str
    category_id: str
    events: list[NotificationEvent] = []
    notify_roles: list[UserRole] = []
    notify_user_ids: list[str] = []
    channels: list[NotificationChannel] = []
    is_active: bool = True


class NotificationConfiguration(BaseModel):
    email_notifications: bool = True
    in_app_notifications: bool = True
    digest_mode: str = "immediate"  # immediate, hourly, daily
    role_rules: list[RoleNotificationRule] = []
    sla_rules: list[SLANotificationRule] = []
    category_rules: list[CategoryNotificationRule] = []


# Pagination
class PaginatedResponse(BaseModel):
    items: list
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Stats
class DashboardStats(BaseModel):
    total_requests: int = 0
    open_requests: int = 0
    in_progress_requests: int = 0
    resolved_requests: int = 0
    pending_requests: int = 0
    sla_compliance_rate: float = 0.0
    avg_resolution_time_hours: float = 0.0
    requests_by_priority: dict = {}
    requests_by_category: dict = {}
    requests_by_status: dict = {}


class AgentStats(BaseModel):
    assigned_count: int = 0
    resolved_this_week: int = 0
    avg_resolution_time_hours: float = 0.0
    sla_compliance_rate: float = 0.0
    urgent_requests: list = []
    due_today: list = []


class ReportData(BaseModel):
    period: str
    total_created: int = 0
    total_resolved: int = 0
    avg_resolution_time_hours: float = 0.0
    sla_compliance_rate: float = 0.0
    by_category: dict = {}
    by_priority: dict = {}
    by_agent: list = []


# Bulk action schemas
class BulkAssignRequest(BaseModel):
    request_ids: list[str]
    assignee_id: str


class BulkStatusChangeRequest(BaseModel):
    request_ids: list[str]
    status: RequestStatus


class BulkPriorityChangeRequest(BaseModel):
    request_ids: list[str]
    priority: Priority
