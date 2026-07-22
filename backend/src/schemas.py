"""Pydantic v2 schemas for Service Request Tracker."""

from datetime import datetime
from enum import Enum
from typing import Optional

from pydantic import BaseModel, EmailStr, Field


class UserRole(str, Enum):
    """User roles in the system."""
    EMPLOYEE = "employee"
    AGENT = "agent"
    ADMIN = "admin"


class RequestStatus(str, Enum):
    """Request status values."""
    OPEN = "open"
    IN_PROGRESS = "in_progress"
    PENDING = "pending"
    RESOLVED = "resolved"
    CLOSED = "closed"


class RequestPriority(str, Enum):
    """Request priority levels."""
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"


class CommentType(str, Enum):
    """Comment visibility types."""
    PUBLIC = "public"
    INTERNAL = "internal"


# ==================== User Schemas ====================

class UserBase(BaseModel):
    """Base user fields."""
    email: EmailStr
    name: str
    role: UserRole


class UserCreate(BaseModel):
    """Create user request."""
    email: EmailStr
    name: str
    role: UserRole
    password: str = Field(min_length=8)


class UserLogin(BaseModel):
    """Login request."""
    email: EmailStr
    password: str
    role: UserRole


class User(UserBase):
    """User response."""
    id: str
    is_active: bool = True
    created_at: datetime


class UserUpdate(BaseModel):
    """Update user request."""
    name: Optional[str] = None
    role: Optional[UserRole] = None
    is_active: Optional[bool] = None


class LoginResponse(BaseModel):
    """Login response with token."""
    token: str
    user: User


# ==================== Category Schemas ====================

class SubCategory(BaseModel):
    """Sub-category within a category."""
    id: str
    name: str
    is_active: bool = True


class CategoryBase(BaseModel):
    """Base category fields."""
    name: str
    description: Optional[str] = None


class CategoryCreate(CategoryBase):
    """Create category request."""
    pass


class Category(CategoryBase):
    """Category response."""
    id: str
    is_active: bool = True
    sub_categories: list[SubCategory] = []


class CategoryUpdate(BaseModel):
    """Update category request."""
    name: Optional[str] = None
    description: Optional[str] = None
    is_active: Optional[bool] = None


class SubCategoryCreate(BaseModel):
    """Create sub-category request."""
    name: str


# ==================== Attachment Schemas ====================

class Attachment(BaseModel):
    """File attachment."""
    id: str
    filename: str
    size: int  # bytes
    content_type: str
    uploaded_by: str
    uploaded_at: datetime


# ==================== Comment Schemas ====================

class CommentBase(BaseModel):
    """Base comment fields."""
    content: str
    comment_type: CommentType = CommentType.PUBLIC


class CommentCreate(CommentBase):
    """Create comment request."""
    pass


class Comment(CommentBase):
    """Comment response."""
    id: str
    request_id: str
    author_id: str
    author_name: str
    created_at: datetime
    updated_at: Optional[datetime] = None
    attachments: list[Attachment] = []


# ==================== Activity Log Schemas ====================

class ActivityLog(BaseModel):
    """Activity log entry."""
    id: str
    request_id: str
    user_id: str
    user_name: str
    action: str
    details: Optional[str] = None
    created_at: datetime


# ==================== Request Schemas ====================

class RequestBase(BaseModel):
    """Base request fields."""
    title: str = Field(min_length=10, max_length=200)
    description: str = Field(max_length=5000)
    category_id: str
    sub_category_id: Optional[str] = None
    priority: RequestPriority = RequestPriority.MEDIUM


class RequestCreate(RequestBase):
    """Create request."""
    preferred_due_date: Optional[datetime] = None
    preferred_assignee_id: Optional[str] = None


class RequestUpdate(BaseModel):
    """Update request fields."""
    title: Optional[str] = None
    description: Optional[str] = None
    status: Optional[RequestStatus] = None
    priority: Optional[RequestPriority] = None
    category_id: Optional[str] = None
    sub_category_id: Optional[str] = None
    assignee_id: Optional[str] = None


class Request(RequestBase):
    """Full request response."""
    id: str
    ticket_id: str  # Format: REQ-YYYYMMDD-XXXX
    status: RequestStatus = RequestStatus.OPEN
    requester_id: str
    requester_name: str
    requester_email: str
    assignee_id: Optional[str] = None
    assignee_name: Optional[str] = None
    category_name: str
    sub_category_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    resolved_at: Optional[datetime] = None
    closed_at: Optional[datetime] = None
    sla_response_due: Optional[datetime] = None
    sla_resolution_due: Optional[datetime] = None
    first_response_at: Optional[datetime] = None
    attachments: list[Attachment] = []


class RequestDetail(Request):
    """Full request with comments and activity."""
    comments: list[Comment] = []
    activity_log: list[ActivityLog] = []


class RequestListItem(BaseModel):
    """Request item for list view."""
    id: str
    ticket_id: str
    title: str
    status: RequestStatus
    priority: RequestPriority
    category_name: str
    requester_name: str
    assignee_name: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class BulkUpdateRequest(BaseModel):
    """Bulk update multiple requests."""
    request_ids: list[str]
    status: Optional[RequestStatus] = None
    priority: Optional[RequestPriority] = None
    assignee_id: Optional[str] = None


# ==================== SLA Schemas ====================

class SLARule(BaseModel):
    """SLA rule for a priority level."""
    priority: RequestPriority
    first_response_hours: int
    resolution_hours: int
    business_hours_only: bool = True


class SLARuleUpdate(BaseModel):
    """Update SLA rule."""
    first_response_hours: Optional[int] = None
    resolution_hours: Optional[int] = None
    business_hours_only: Optional[bool] = None


# ==================== Report Schemas ====================

class KPIMetrics(BaseModel):
    """Dashboard KPI metrics."""
    total_requests: int
    open_requests: int
    resolved_today: int
    avg_resolution_hours: float
    total_trend: float  # percentage change
    open_trend: float
    resolved_trend: float
    resolution_trend: float


class StatusDistribution(BaseModel):
    """Status distribution for chart."""
    status: RequestStatus
    count: int
    percentage: float


class TrendDataPoint(BaseModel):
    """Single data point for trend chart."""
    date: str  # YYYY-MM-DD
    created: int
    resolved: int


class CategoryDistribution(BaseModel):
    """Requests by category."""
    category: str
    count: int


class AgentPerformance(BaseModel):
    """Agent performance metrics."""
    agent_id: str
    agent_name: str
    assigned: int
    resolved: int
    avg_resolution_hours: float
    sla_met_percentage: float
    rating: float


class ReportSummary(BaseModel):
    """Full report summary."""
    total_requests: int
    resolved_rate: float
    avg_resolution_hours: float
    avg_first_response_minutes: float
    sla_compliance: float


class WeeklyVolume(BaseModel):
    """Weekly request volume."""
    week_start: str
    open_count: int
    in_progress_count: int
    pending_count: int
    resolved_count: int
    closed_count: int


# ==================== Settings Schemas ====================

class GeneralSettings(BaseModel):
    """General system settings."""
    organization_name: str = "Service Desk"
    support_email: str = "support@company.com"
    timezone: str = "UTC"
    date_format: str = "YYYY-MM-DD"
    business_hours_start: str = "09:00"
    business_hours_end: str = "17:00"


class NotificationPreference(BaseModel):
    """Notification preference for an event."""
    event: str
    email: bool = True
    in_app: bool = True
    push: bool = False


class NotificationPreferences(BaseModel):
    """All notification preferences."""
    preferences: list[NotificationPreference]
