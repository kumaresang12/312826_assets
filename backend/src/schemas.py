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
    INVITED = "invited"


class RequestStatus(str, Enum):
    NEW = "new"
    IN_PROGRESS = "in_progress"
    PENDING = "pending"
    RESOLVED = "resolved"
    CLOSED = "closed"
    CANCELLED = "cancelled"


class RequestPriority(str, Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"


class CommentType(str, Enum):
    PUBLIC = "public"
    INTERNAL = "internal"


class SLAStatus(str, Enum):
    ON_TRACK = "on_track"
    AT_RISK = "at_risk"
    BREACHED = "breached"
    MET = "met"


# User Models
class UserBase(BaseModel):
    email: EmailStr
    first_name: str = Field(..., min_length=1, max_length=100)
    last_name: str = Field(..., min_length=1, max_length=100)
    role: UserRole
    department: Optional[str] = None


class UserCreate(UserBase):
    password: str = Field(..., min_length=8)


class UserUpdate(BaseModel):
    email: Optional[EmailStr] = None
    first_name: Optional[str] = Field(None, min_length=1, max_length=100)
    last_name: Optional[str] = Field(None, min_length=1, max_length=100)
    role: Optional[UserRole] = None
    department: Optional[str] = None
    status: Optional[UserStatus] = None
    avatar_url: Optional[str] = None


class User(UserBase):
    id: str
    status: UserStatus = UserStatus.ACTIVE
    avatar_url: Optional[str] = None
    last_login_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class UserWithStats(User):
    assigned_count: int = 0
    resolved_count: int = 0


# Auth Models
class LoginRequest(BaseModel):
    email: EmailStr
    password: str
    role: UserRole


class LoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: User


class AuthUser(BaseModel):
    id: str
    email: str
    first_name: str
    last_name: str
    role: UserRole


# Category Models
class CategoryBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = None
    icon: Optional[str] = None
    parent_id: Optional[str] = None
    display_order: int = 0
    is_active: bool = True


class CategoryCreate(CategoryBase):
    pass


class CategoryUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=100)
    description: Optional[str] = None
    icon: Optional[str] = None
    display_order: Optional[int] = None
    is_active: Optional[bool] = None


class Category(CategoryBase):
    id: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class CategoryWithChildren(Category):
    children: list["CategoryWithChildren"] = []


# SLA Rule Models
class SLARuleBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    priority: RequestPriority
    category_id: Optional[str] = None
    first_response_hours: int = Field(..., ge=1)
    resolution_hours: int = Field(..., ge=1)
    business_hours_only: bool = True
    escalation_enabled: bool = False
    escalation_after_hours: Optional[int] = None
    escalate_to_id: Optional[str] = None
    is_active: bool = True


class SLARuleCreate(SLARuleBase):
    pass


class SLARuleUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=100)
    priority: Optional[RequestPriority] = None
    category_id: Optional[str] = None
    first_response_hours: Optional[int] = Field(None, ge=1)
    resolution_hours: Optional[int] = Field(None, ge=1)
    business_hours_only: Optional[bool] = None
    escalation_enabled: Optional[bool] = None
    escalation_after_hours: Optional[int] = None
    escalate_to_id: Optional[str] = None
    is_active: Optional[bool] = None


class SLARule(SLARuleBase):
    id: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# Comment Models
class CommentBase(BaseModel):
    content: str = Field(..., min_length=1, max_length=10000)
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

    class Config:
        from_attributes = True


# Attachment Models
class Attachment(BaseModel):
    id: str
    request_id: str
    filename: str
    file_type: str
    file_size: int
    url: str
    uploaded_by_id: str
    created_at: datetime

    class Config:
        from_attributes = True


# Activity Log Models
class ActivityLog(BaseModel):
    id: str
    request_id: str
    user_id: str
    user_name: str
    action: str
    details: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


# SLA Info Model
class SLAInfo(BaseModel):
    first_response_target: datetime
    first_response_actual: Optional[datetime] = None
    first_response_status: SLAStatus
    resolution_target: datetime
    resolution_actual: Optional[datetime] = None
    resolution_status: SLAStatus


# Request Models
class RequestBase(BaseModel):
    title: str = Field(..., min_length=10, max_length=200)
    description: str = Field(..., min_length=50, max_length=10000)
    category_id: str
    subcategory_id: Optional[str] = None
    priority: RequestPriority = RequestPriority.MEDIUM


class RequestCreate(RequestBase):
    due_date: Optional[datetime] = None


class RequestUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=10, max_length=200)
    description: Optional[str] = Field(None, min_length=50, max_length=10000)
    category_id: Optional[str] = None
    subcategory_id: Optional[str] = None
    priority: Optional[RequestPriority] = None
    status: Optional[RequestStatus] = None
    assignee_id: Optional[str] = None
    due_date: Optional[datetime] = None


class Request(RequestBase):
    id: str
    ticket_id: str
    status: RequestStatus = RequestStatus.NEW
    requester_id: str
    requester_name: str
    requester_email: str
    requester_avatar: Optional[str] = None
    assignee_id: Optional[str] = None
    assignee_name: Optional[str] = None
    assignee_avatar: Optional[str] = None
    category_name: str
    subcategory_name: Optional[str] = None
    due_date: Optional[datetime] = None
    first_response_at: Optional[datetime] = None
    resolved_at: Optional[datetime] = None
    closed_at: Optional[datetime] = None
    sla_info: Optional[SLAInfo] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class RequestDetail(Request):
    comments: list[Comment] = []
    attachments: list[Attachment] = []
    activity_log: list[ActivityLog] = []


class RequestListParams(BaseModel):
    status: Optional[list[RequestStatus]] = None
    priority: Optional[list[RequestPriority]] = None
    category_id: Optional[str] = None
    assignee_id: Optional[str] = None
    requester_id: Optional[str] = None
    search: Optional[str] = None
    date_from: Optional[datetime] = None
    date_to: Optional[datetime] = None
    page: int = 1
    page_size: int = 10
    sort_by: str = "created_at"
    sort_order: str = "desc"


class PaginatedResponse(BaseModel):
    items: list
    total: int
    page: int
    page_size: int
    total_pages: int


# Bulk Operations
class BulkUpdateRequest(BaseModel):
    request_ids: list[str]
    status: Optional[RequestStatus] = None
    priority: Optional[RequestPriority] = None
    assignee_id: Optional[str] = None


# Notification Models
class Notification(BaseModel):
    id: str
    user_id: str
    title: str
    message: str
    link: Optional[str] = None
    is_read: bool = False
    created_at: datetime

    class Config:
        from_attributes = True


class NotificationPreferences(BaseModel):
    new_request_assigned_email: bool = True
    new_request_assigned_inapp: bool = True
    status_changed_email: bool = True
    status_changed_inapp: bool = True
    new_comment_public_email: bool = True
    new_comment_public_inapp: bool = True
    new_comment_internal_email: bool = True
    new_comment_internal_inapp: bool = True
    sla_warning_email: bool = True
    sla_warning_inapp: bool = True
    sla_breached_email: bool = True
    sla_breached_inapp: bool = True
    daily_digest_email: bool = False
    weekly_summary_email: bool = True


# Settings Models
class GeneralSettings(BaseModel):
    company_name: str = "Company"
    support_email: str = "support@company.com"
    timezone: str = "UTC"
    date_format: str = "YYYY-MM-DD"
    business_hours_start: str = "09:00"
    business_hours_end: str = "17:00"
    working_days: list[str] = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]
    theme: str = "light"


# Report Models
class DashboardKPIs(BaseModel):
    total_requests: int
    total_requests_change: float
    open_requests: int
    resolved_requests: int
    resolved_requests_change: float
    avg_resolution_hours: float
    avg_resolution_change: float
    sla_compliance_rate: float


class StatusDistribution(BaseModel):
    status: RequestStatus
    count: int
    percentage: float


class RequestTrend(BaseModel):
    date: str
    created: int
    resolved: int


class CategoryBreakdown(BaseModel):
    category_id: str
    category_name: str
    count: int
    percentage: float


class AgentPerformance(BaseModel):
    agent_id: str
    agent_name: str
    agent_avatar: Optional[str] = None
    assigned_count: int
    resolved_count: int
    avg_resolution_hours: float
    sla_compliance_rate: float


class ReportsData(BaseModel):
    kpis: DashboardKPIs
    status_distribution: list[StatusDistribution]
    request_trend: list[RequestTrend]
    category_breakdown: list[CategoryBreakdown]
    agent_performance: list[AgentPerformance]
