"""Pydantic models for Service Request Tracker."""

from datetime import datetime
from enum import Enum
from typing import Optional

from pydantic import BaseModel, EmailStr, Field


class UserRole(str, Enum):
    EMPLOYEE = "Employee"
    AGENT = "Agent"
    ADMIN = "Admin"


class RequestStatus(str, Enum):
    OPEN = "Open"
    IN_PROGRESS = "In Progress"
    PENDING = "Pending"
    RESOLVED = "Resolved"
    CLOSED = "Closed"
    CANCELLED = "Cancelled"


class RequestPriority(str, Enum):
    LOW = "Low"
    MEDIUM = "Medium"
    HIGH = "High"
    CRITICAL = "Critical"


class SLAStatus(str, Enum):
    ON_TRACK = "on_track"
    AT_RISK = "at_risk"
    BREACHED = "breached"


class CommentType(str, Enum):
    PUBLIC = "public"
    INTERNAL = "internal"


# ==================== User Models ====================


class UserBase(BaseModel):
    email: EmailStr
    name: str
    role: UserRole
    department: Optional[str] = None
    avatar_url: Optional[str] = None


class UserCreate(BaseModel):
    email: EmailStr
    name: str
    password: str
    role: UserRole = UserRole.EMPLOYEE
    department: Optional[str] = None


class User(UserBase):
    id: str
    is_active: bool = True
    created_at: datetime
    last_active: Optional[datetime] = None


class UserLogin(BaseModel):
    email: EmailStr
    password: str
    role: UserRole


class UserLoginResponse(BaseModel):
    user: User
    token: str


class UserInvite(BaseModel):
    email: EmailStr
    role: UserRole
    send_welcome_email: bool = True


# ==================== Category Models ====================


class SubCategoryBase(BaseModel):
    name: str
    description: Optional[str] = None


class SubCategory(SubCategoryBase):
    id: str
    category_id: str
    is_active: bool = True


class CategoryBase(BaseModel):
    name: str
    description: Optional[str] = None
    icon: Optional[str] = None
    default_sla_hours: Optional[int] = None


class CategoryCreate(CategoryBase):
    pass


class Category(CategoryBase):
    id: str
    is_active: bool = True
    sub_categories: list[SubCategory] = []


class SubCategoryCreate(BaseModel):
    name: str
    description: Optional[str] = None
    category_id: str


# ==================== SLA Rule Models ====================


class SLARuleBase(BaseModel):
    name: str
    priority: RequestPriority
    category_id: Optional[str] = None
    response_time_hours: int
    resolution_time_hours: int
    business_hours_only: bool = True
    escalation_enabled: bool = False
    escalation_contacts: list[str] = []


class SLARuleCreate(SLARuleBase):
    pass


class SLARule(SLARuleBase):
    id: str
    is_active: bool = True


# ==================== Attachment Models ====================


class AttachmentBase(BaseModel):
    filename: str
    file_size: int
    file_type: str
    url: str


class Attachment(AttachmentBase):
    id: str
    uploaded_by: str
    uploaded_at: datetime


# ==================== Comment Models ====================


class CommentBase(BaseModel):
    content: str
    comment_type: CommentType = CommentType.PUBLIC


class CommentCreate(CommentBase):
    request_id: str


class Comment(CommentBase):
    id: str
    request_id: str
    author_id: str
    author_name: str
    author_avatar: Optional[str] = None
    created_at: datetime
    attachments: list[Attachment] = []


# ==================== Activity Log Models ====================


class ActivityType(str, Enum):
    CREATED = "created"
    STATUS_CHANGED = "status_changed"
    PRIORITY_CHANGED = "priority_changed"
    ASSIGNEE_CHANGED = "assignee_changed"
    COMMENT_ADDED = "comment_added"
    INTERNAL_NOTE_ADDED = "internal_note_added"
    FILE_ATTACHED = "file_attached"
    FILE_REMOVED = "file_removed"
    DUE_DATE_CHANGED = "due_date_changed"
    SLA_BREACHED = "sla_breached"


class ActivityLog(BaseModel):
    id: str
    request_id: str
    user_id: str
    user_name: str
    action: ActivityType
    details: Optional[str] = None
    old_value: Optional[str] = None
    new_value: Optional[str] = None
    timestamp: datetime


# ==================== Service Request Models ====================


class ServiceRequestBase(BaseModel):
    title: str = Field(..., min_length=10, max_length=200)
    description: str = Field(..., min_length=50, max_length=5000)
    category_id: str
    sub_category_id: str
    priority: RequestPriority = RequestPriority.MEDIUM
    due_date: Optional[datetime] = None


class ServiceRequestCreate(ServiceRequestBase):
    assignee_id: Optional[str] = None


class ServiceRequestUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=10, max_length=200)
    description: Optional[str] = Field(None, min_length=50, max_length=5000)
    status: Optional[RequestStatus] = None
    priority: Optional[RequestPriority] = None
    assignee_id: Optional[str] = None
    due_date: Optional[datetime] = None
    pending_reason: Optional[str] = None


class ServiceRequest(ServiceRequestBase):
    id: str
    ticket_id: str  # Format: SR-YYYYMMDD-XXXX
    status: RequestStatus = RequestStatus.OPEN
    requester_id: str
    requester_name: str
    requester_email: str
    requester_department: Optional[str] = None
    assignee_id: Optional[str] = None
    assignee_name: Optional[str] = None
    category_name: str
    sub_category_name: str
    created_at: datetime
    updated_at: datetime
    resolved_at: Optional[datetime] = None
    closed_at: Optional[datetime] = None
    sla_status: SLAStatus = SLAStatus.ON_TRACK
    sla_response_deadline: Optional[datetime] = None
    sla_resolution_deadline: Optional[datetime] = None
    first_response_at: Optional[datetime] = None
    pending_reason: Optional[str] = None
    attachments: list[Attachment] = []


class ServiceRequestDetail(ServiceRequest):
    comments: list[Comment] = []
    activity_log: list[ActivityLog] = []


# ==================== Bulk Action Models ====================


class BulkStatusChange(BaseModel):
    request_ids: list[str]
    new_status: RequestStatus


class BulkAssign(BaseModel):
    request_ids: list[str]
    assignee_id: str


class BulkPriorityChange(BaseModel):
    request_ids: list[str]
    new_priority: RequestPriority


class BulkActionResult(BaseModel):
    success_count: int
    failure_count: int
    failed_ids: list[str] = []


# ==================== Report Models ====================


class KPISummary(BaseModel):
    total_requests: int
    total_requests_change: float
    open_requests: int
    open_requests_change: float
    resolved_requests: int
    resolved_requests_change: float
    avg_resolution_time_hours: float
    avg_resolution_time_change: float
    sla_compliance_rate: float
    sla_compliance_change: float
    first_response_time_hours: float
    first_response_time_change: float


class StatusDistribution(BaseModel):
    status: RequestStatus
    count: int
    percentage: float


class VolumeByWeek(BaseModel):
    week_start: datetime
    week_label: str
    created_count: int
    resolved_count: int


class CategoryDistribution(BaseModel):
    category_name: str
    count: int
    percentage: float


class ResolutionTimeTrend(BaseModel):
    date: datetime
    avg_resolution_time: float
    p90_resolution_time: float
    sla_target: float


class AgentPerformance(BaseModel):
    agent_id: str
    agent_name: str
    requests_assigned: int
    requests_resolved: int
    avg_resolution_time_hours: float
    sla_compliance_rate: float


class ReportData(BaseModel):
    kpi_summary: KPISummary
    status_distribution: list[StatusDistribution]
    volume_by_week: list[VolumeByWeek]
    category_distribution: list[CategoryDistribution]
    resolution_time_trend: list[ResolutionTimeTrend]
    agent_performance: list[AgentPerformance]


# ==================== Settings Models ====================


class GeneralSettings(BaseModel):
    organization_name: str
    logo_url: Optional[str] = None
    timezone: str = "America/New_York"
    date_format: str = "MM/DD/YYYY"
    business_hours_start: str = "09:00"
    business_hours_end: str = "17:00"
    business_days: list[str] = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]
    auto_close_days: int = 7


class NotificationPreferences(BaseModel):
    email_request_created: bool = True
    email_status_changed: bool = True
    email_new_comment: bool = True
    email_request_assigned: bool = True
    email_sla_warning: bool = True
    in_app_request_created: bool = True
    in_app_status_changed: bool = True
    in_app_new_comment: bool = True
    in_app_request_assigned: bool = True
    in_app_sla_warning: bool = True
    notification_frequency: str = "Immediate"


class Notification(BaseModel):
    id: str
    user_id: str
    title: str
    message: str
    link: Optional[str] = None
    is_read: bool = False
    created_at: datetime


# ==================== Filter/Query Models ====================


class RequestFilter(BaseModel):
    status: Optional[list[RequestStatus]] = None
    priority: Optional[list[RequestPriority]] = None
    category_id: Optional[str] = None
    assignee_id: Optional[str] = None
    requester_id: Optional[str] = None
    date_from: Optional[datetime] = None
    date_to: Optional[datetime] = None
    search: Optional[str] = None


class PaginatedResponse(BaseModel):
    items: list
    total: int
    page: int
    page_size: int
    total_pages: int
