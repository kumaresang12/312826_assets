"""Pydantic schemas for Service Request Tracker."""

from datetime import datetime
from enum import Enum
from typing import Optional

from pydantic import BaseModel, EmailStr, Field


# Enums
class UserRole(str, Enum):
    EMPLOYEE = "employee"
    AGENT = "agent"
    ADMIN = "admin"


class UserStatus(str, Enum):
    ACTIVE = "active"
    INACTIVE = "inactive"
    PENDING = "pending"


class RequestStatus(str, Enum):
    OPEN = "open"
    IN_PROGRESS = "in_progress"
    PENDING = "pending"
    RESOLVED = "resolved"
    CLOSED = "closed"


class Priority(str, Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"


class SLAStatus(str, Enum):
    ON_TRACK = "on_track"
    AT_RISK = "at_risk"
    BREACHED = "breached"


class CommentType(str, Enum):
    PUBLIC = "public"
    INTERNAL = "internal"


class ActivityAction(str, Enum):
    CREATED = "created"
    STATUS_CHANGED = "status_changed"
    PRIORITY_CHANGED = "priority_changed"
    ASSIGNED = "assigned"
    COMMENT_ADDED = "comment_added"
    COMMENT_EDITED = "comment_edited"
    COMMENT_DELETED = "comment_deleted"
    ATTACHMENT_ADDED = "attachment_added"
    ATTACHMENT_DELETED = "attachment_deleted"
    SLA_WARNING = "sla_warning"
    SLA_BREACH = "sla_breach"


# User schemas
class UserBase(BaseModel):
    email: EmailStr
    first_name: str = Field(min_length=1, max_length=100)
    last_name: str = Field(min_length=1, max_length=100)
    department: Optional[str] = None
    role: UserRole = UserRole.EMPLOYEE


class UserCreate(UserBase):
    password: str = Field(min_length=8)


class UserUpdate(BaseModel):
    first_name: Optional[str] = Field(None, min_length=1, max_length=100)
    last_name: Optional[str] = Field(None, min_length=1, max_length=100)
    department: Optional[str] = None
    role: Optional[UserRole] = None
    status: Optional[UserStatus] = None


class User(UserBase):
    id: str
    status: UserStatus = UserStatus.ACTIVE
    avatar_url: Optional[str] = None
    last_login_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class UserWithPassword(User):
    password_hash: str


# Auth schemas
class LoginRequest(BaseModel):
    email: EmailStr
    password: str
    role: Optional[UserRole] = None


class LoginResponse(BaseModel):
    user: User
    access_token: str
    token_type: str = "bearer"


class AuthMe(BaseModel):
    user: User


# Category schemas
class CategoryBase(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    description: Optional[str] = None
    parent_id: Optional[str] = None
    icon: Optional[str] = None
    default_assignee_id: Optional[str] = None
    sort_order: int = 0


class CategoryCreate(CategoryBase):
    pass


class CategoryUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=100)
    description: Optional[str] = None
    parent_id: Optional[str] = None
    icon: Optional[str] = None
    default_assignee_id: Optional[str] = None
    sort_order: Optional[int] = None
    is_active: Optional[bool] = None


class Category(CategoryBase):
    id: str
    is_active: bool = True
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# SLA Rule schemas
class SLARuleBase(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    priority: Optional[Priority] = None
    category_id: Optional[str] = None
    first_response_hours: int = Field(gt=0)
    resolution_hours: int = Field(gt=0)
    escalation_percentage: int = Field(default=80, ge=0, le=100)
    notify_user_ids: list[str] = []


class SLARuleCreate(SLARuleBase):
    pass


class SLARuleUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=100)
    priority: Optional[Priority] = None
    category_id: Optional[str] = None
    first_response_hours: Optional[int] = Field(None, gt=0)
    resolution_hours: Optional[int] = Field(None, gt=0)
    escalation_percentage: Optional[int] = Field(None, ge=0, le=100)
    notify_user_ids: Optional[list[str]] = None
    is_active: Optional[bool] = None


class SLARule(SLARuleBase):
    id: str
    is_active: bool = True
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# Attachment schemas
class AttachmentBase(BaseModel):
    filename: str
    original_filename: str
    file_path: str
    file_size: int
    mime_type: str


class AttachmentCreate(AttachmentBase):
    request_id: Optional[str] = None
    comment_id: Optional[str] = None
    uploaded_by: str


class Attachment(AttachmentBase):
    id: str
    request_id: Optional[str] = None
    comment_id: Optional[str] = None
    uploaded_by: str
    is_deleted: bool = False
    created_at: datetime

    model_config = {"from_attributes": True}


# Comment schemas
class CommentBase(BaseModel):
    content: str = Field(min_length=1)
    comment_type: CommentType = CommentType.PUBLIC


class CommentCreate(CommentBase):
    pass


class CommentUpdate(BaseModel):
    content: Optional[str] = Field(None, min_length=1)


class Comment(CommentBase):
    id: str
    request_id: str
    user_id: str
    user: Optional[User] = None
    attachments: list[Attachment] = []
    is_deleted: bool = False
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# Activity Log schemas
class ActivityLog(BaseModel):
    id: str
    request_id: str
    user_id: str
    user: Optional[User] = None
    action: ActivityAction
    old_value: Optional[str] = None
    new_value: Optional[str] = None
    ip_address: Optional[str] = None
    created_at: datetime

    model_config = {"from_attributes": True}


# Request schemas
class RequestBase(BaseModel):
    title: str = Field(min_length=5, max_length=200)
    description: str = Field(min_length=20, max_length=5000)
    category_id: str
    priority: Priority = Priority.MEDIUM
    due_date: Optional[datetime] = None
    assignee_id: Optional[str] = None


class RequestCreate(RequestBase):
    pass


class RequestUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=5, max_length=200)
    description: Optional[str] = Field(None, min_length=20, max_length=5000)
    category_id: Optional[str] = None
    priority: Optional[Priority] = None
    status: Optional[RequestStatus] = None
    due_date: Optional[datetime] = None
    assignee_id: Optional[str] = None


class ServiceRequest(RequestBase):
    id: str
    ticket_id: str
    requester_id: str
    requester: Optional[User] = None
    assignee: Optional[User] = None
    category: Optional[Category] = None
    status: RequestStatus = RequestStatus.OPEN
    sla_rule_id: Optional[str] = None
    sla_status: SLAStatus = SLAStatus.ON_TRACK
    first_response_at: Optional[datetime] = None
    resolved_at: Optional[datetime] = None
    closed_at: Optional[datetime] = None
    is_deleted: bool = False
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class ServiceRequestDetail(ServiceRequest):
    comments: list[Comment] = []
    attachments: list[Attachment] = []
    activity_log: list[ActivityLog] = []


# Bulk operations
class BulkOperation(BaseModel):
    request_ids: list[str]
    operation: str  # "status", "assign", "priority", "delete"
    value: Optional[str] = None


# Dashboard schemas
class KPIStats(BaseModel):
    total_requests: int
    open_requests: int
    resolved_requests: int
    avg_resolution_hours: float


class StatusDistribution(BaseModel):
    status: RequestStatus
    count: int


class RequestTrend(BaseModel):
    date: str
    created: int
    resolved: int


class DashboardData(BaseModel):
    kpis: KPIStats
    status_distribution: list[StatusDistribution]
    trends: list[RequestTrend]
    recent_requests: list[ServiceRequest]


# Reports schemas
class AgentPerformance(BaseModel):
    agent_id: str
    agent_name: str
    assigned_count: int
    resolved_count: int
    avg_resolution_hours: float
    sla_compliance_percentage: float


class ReportSummary(BaseModel):
    period_start: datetime
    period_end: datetime
    total_requests: int
    resolution_rate: float
    avg_first_response_hours: float
    avg_resolution_hours: float
    sla_compliance_rate: float


class VolumeByWeek(BaseModel):
    week: str
    count: int


class RequestsByCategory(BaseModel):
    category_id: str
    category_name: str
    count: int


class ReportData(BaseModel):
    summary: ReportSummary
    volume_by_week: list[VolumeByWeek]
    requests_by_category: list[RequestsByCategory]
    status_distribution: list[StatusDistribution]
    agent_performance: list[AgentPerformance]


# Notification schemas
class NotificationType(str, Enum):
    REQUEST_ASSIGNED = "request_assigned"
    STATUS_CHANGED = "status_changed"
    NEW_COMMENT = "new_comment"
    SLA_WARNING = "sla_warning"
    SLA_BREACH = "sla_breach"


class Notification(BaseModel):
    id: str
    user_id: str
    type: NotificationType
    title: str
    content: str
    read: bool = False
    created_at: datetime

    model_config = {"from_attributes": True}


# Settings schemas
class GeneralSettings(BaseModel):
    organization_name: str = "My Organization"
    support_email: str = "support@example.com"
    timezone: str = "UTC"
    date_format: str = "YYYY-MM-DD"
    default_language: str = "en"
    business_hours_start: str = "09:00"
    business_hours_end: str = "17:00"


class NotificationSettings(BaseModel):
    new_request_assigned: bool = True
    request_status_changed: bool = True
    new_comment: bool = True
    sla_warning: bool = True
    sla_breach: bool = True
    daily_summary: bool = False
    email_enabled: bool = True
    in_app_enabled: bool = True


# Pagination
class PaginatedResponse(BaseModel):
    items: list
    total: int
    page: int
    page_size: int
    total_pages: int


# Health check
class HealthCheck(BaseModel):
    status: str = "healthy"
    version: str = "1.0.0"
