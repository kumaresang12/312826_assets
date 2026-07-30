"""Pydantic schemas for the Service Request Tracker."""

from datetime import datetime
from enum import Enum
from typing import Optional

from pydantic import BaseModel, EmailStr, Field


# =====================
# Enums
# =====================

class UserRole(str, Enum):
    EMPLOYEE = "employee"
    AGENT = "agent"
    ADMIN = "admin"


class UserStatus(str, Enum):
    ACTIVE = "active"
    INACTIVE = "inactive"
    PENDING = "pending"


class RequestStatus(str, Enum):
    NEW = "new"
    OPEN = "open"
    IN_PROGRESS = "in_progress"
    PENDING = "pending"
    RESOLVED = "resolved"
    CLOSED = "closed"
    CANCELLED = "cancelled"


class Priority(str, Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"


class CommentType(str, Enum):
    PUBLIC = "public"
    INTERNAL = "internal"


class ActivityType(str, Enum):
    CREATED = "created"
    STATUS_CHANGED = "status_changed"
    PRIORITY_CHANGED = "priority_changed"
    ASSIGNED = "assigned"
    REASSIGNED = "reassigned"
    COMMENT_ADDED = "comment_added"
    ATTACHMENT_ADDED = "attachment_added"
    SLA_UPDATED = "sla_updated"
    CLOSED = "closed"


class SLAStatus(str, Enum):
    ON_TRACK = "on_track"
    AT_RISK = "at_risk"
    BREACHED = "breached"


# =====================
# Base Models
# =====================

class UserBase(BaseModel):
    email: EmailStr
    name: str
    role: UserRole = UserRole.EMPLOYEE
    status: UserStatus = UserStatus.ACTIVE
    department: Optional[str] = None
    avatar_url: Optional[str] = None


class UserCreate(UserBase):
    password: str = Field(min_length=8)


class UserUpdate(BaseModel):
    name: Optional[str] = None
    role: Optional[UserRole] = None
    status: Optional[UserStatus] = None
    department: Optional[str] = None
    avatar_url: Optional[str] = None


class User(UserBase):
    id: str
    created_at: datetime
    last_active: Optional[datetime] = None

    class Config:
        from_attributes = True


class UserInvite(BaseModel):
    email: EmailStr
    role: UserRole
    send_invitation: bool = True


# =====================
# Category Models
# =====================

class SubCategoryBase(BaseModel):
    name: str
    description: Optional[str] = None
    is_active: bool = True


class SubCategoryCreate(SubCategoryBase):
    pass


class SubCategory(SubCategoryBase):
    id: str
    category_id: str


class CategoryBase(BaseModel):
    name: str
    description: Optional[str] = None
    icon: Optional[str] = None
    is_active: bool = True


class CategoryCreate(CategoryBase):
    pass


class CategoryUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    icon: Optional[str] = None
    is_active: Optional[bool] = None


class Category(CategoryBase):
    id: str
    sub_categories: list[SubCategory] = []


# =====================
# SLA Rule Models
# =====================

class SLARuleBase(BaseModel):
    priority: Priority
    first_response_hours: int
    resolution_hours: int
    escalation_hours: int


class SLARuleUpdate(BaseModel):
    first_response_hours: Optional[int] = None
    resolution_hours: Optional[int] = None
    escalation_hours: Optional[int] = None


class SLARule(SLARuleBase):
    id: str


# =====================
# Attachment Models
# =====================

class AttachmentBase(BaseModel):
    filename: str
    file_size: int
    file_type: str
    url: str


class Attachment(AttachmentBase):
    id: str
    request_id: str
    uploaded_by: str
    uploaded_by_name: str
    uploaded_at: datetime


# =====================
# Comment Models
# =====================

class CommentBase(BaseModel):
    content: str
    comment_type: CommentType = CommentType.PUBLIC


class CommentCreate(CommentBase):
    pass


class Comment(CommentBase):
    id: str
    request_id: str
    author_id: str
    author_name: str
    author_avatar: Optional[str] = None
    created_at: datetime
    attachments: list[Attachment] = []


# =====================
# Activity Log Models
# =====================

class ActivityLog(BaseModel):
    id: str
    request_id: str
    user_id: str
    user_name: str
    activity_type: ActivityType
    description: str
    old_value: Optional[str] = None
    new_value: Optional[str] = None
    created_at: datetime


# =====================
# Service Request Models
# =====================

class ServiceRequestBase(BaseModel):
    title: str = Field(max_length=200)
    category_id: str
    sub_category_id: Optional[str] = None
    priority: Priority = Priority.MEDIUM
    description: str = Field(max_length=5000)
    due_date: Optional[datetime] = None


class ServiceRequestCreate(ServiceRequestBase):
    preferred_assignee_id: Optional[str] = None


class ServiceRequestUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=200)
    category_id: Optional[str] = None
    sub_category_id: Optional[str] = None
    priority: Optional[Priority] = None
    description: Optional[str] = Field(default=None, max_length=5000)
    status: Optional[RequestStatus] = None
    assignee_id: Optional[str] = None
    due_date: Optional[datetime] = None


class ServiceRequest(ServiceRequestBase):
    id: str
    ticket_id: str  # e.g., "REQ-2024-001234"
    status: RequestStatus = RequestStatus.NEW
    created_by: str
    created_by_name: str
    assignee_id: Optional[str] = None
    assignee_name: Optional[str] = None
    category_name: str
    sub_category_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    first_response_at: Optional[datetime] = None
    resolved_at: Optional[datetime] = None
    sla_status: SLAStatus = SLAStatus.ON_TRACK
    response_sla_remaining: Optional[int] = None  # minutes remaining
    resolution_sla_remaining: Optional[int] = None  # minutes remaining


class ServiceRequestDetail(ServiceRequest):
    comments: list[Comment] = []
    attachments: list[Attachment] = []
    activity_log: list[ActivityLog] = []


# =====================
# Bulk Action Models
# =====================

class BulkStatusUpdate(BaseModel):
    request_ids: list[str]
    status: RequestStatus


class BulkAssignUpdate(BaseModel):
    request_ids: list[str]
    assignee_id: str


class BulkPriorityUpdate(BaseModel):
    request_ids: list[str]
    priority: Priority


class BulkActionResult(BaseModel):
    success_count: int
    failure_count: int
    failed_ids: list[str] = []


# =====================
# Authentication Models
# =====================

class LoginRequest(BaseModel):
    email: EmailStr
    password: str
    role: UserRole
    remember_me: bool = False


class LoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: User


# =====================
# Notification Preferences
# =====================

class NotificationPreference(BaseModel):
    event: str
    email: bool = True
    in_app: bool = True
    push: bool = False


class NotificationSettings(BaseModel):
    preferences: list[NotificationPreference]
    email_frequency: str = "immediate"  # immediate, hourly, daily
    quiet_hours_start: Optional[str] = None  # "22:00"
    quiet_hours_end: Optional[str] = None  # "08:00"


# =====================
# Organization Settings
# =====================

class OrganizationSettings(BaseModel):
    name: str = "Organization"
    logo_url: Optional[str] = None
    timezone: str = "UTC"
    date_format: str = "YYYY-MM-DD"
    default_priority: Priority = Priority.MEDIUM
    auto_close_days: int = 7
    business_hours_start: str = "09:00"
    business_hours_end: str = "17:00"
    business_days: list[int] = [1, 2, 3, 4, 5]  # Mon-Fri


# =====================
# Report Models
# =====================

class DateRangeFilter(BaseModel):
    start_date: datetime
    end_date: datetime


class KPISummary(BaseModel):
    total_requests: int
    created_count: int
    resolved_count: int
    open_count: int
    avg_resolution_hours: float
    sla_compliance_rate: float
    avg_first_response_hours: float
    total_change_pct: float = 0.0
    open_change_pct: float = 0.0
    resolved_change_pct: float = 0.0
    resolution_time_change_pct: float = 0.0


class AgentPerformance(BaseModel):
    agent_id: str
    agent_name: str
    agent_avatar: Optional[str] = None
    assigned_count: int
    resolved_count: int
    avg_resolution_hours: float
    sla_compliance_rate: float
    satisfaction_score: Optional[float] = None


class RequestsByCategory(BaseModel):
    category_id: str
    category_name: str
    count: int
    percentage: float


class RequestTrend(BaseModel):
    date: str
    created: int
    resolved: int


class ReportData(BaseModel):
    date_range: DateRangeFilter
    kpi_summary: KPISummary
    agent_performance: list[AgentPerformance]
    requests_by_category: list[RequestsByCategory]
    request_trends: list[RequestTrend]


# =====================
# Pagination Models
# =====================

class PaginatedResponse(BaseModel):
    items: list
    total: int
    page: int
    page_size: int
    total_pages: int
