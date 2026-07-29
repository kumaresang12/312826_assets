"""Pydantic models for HelpDesk Portal API."""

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
    NEW = "new"
    IN_PROGRESS = "in_progress"
    PENDING = "pending"
    RESOLVED = "resolved"
    CLOSED = "closed"
    CANCELLED = "cancelled"


class Priority(str, Enum):
    CRITICAL = "critical"
    HIGH = "high"
    MEDIUM = "medium"
    LOW = "low"


class CommentType(str, Enum):
    PUBLIC = "public"
    INTERNAL = "internal"


class ActivityType(str, Enum):
    CREATED = "created"
    STATUS_CHANGED = "status_changed"
    ASSIGNED = "assigned"
    PRIORITY_CHANGED = "priority_changed"
    COMMENT_ADDED = "comment_added"
    ATTACHMENT_ADDED = "attachment_added"
    DUE_DATE_CHANGED = "due_date_changed"


# User schemas
class UserBase(BaseModel):
    email: EmailStr
    first_name: str = Field(..., min_length=1, max_length=100)
    last_name: str = Field(..., min_length=1, max_length=100)
    role: UserRole
    phone: Optional[str] = None
    department: Optional[str] = None
    location: Optional[str] = None


class UserCreate(UserBase):
    password: str = Field(..., min_length=8)


class UserUpdate(BaseModel):
    first_name: Optional[str] = Field(None, min_length=1, max_length=100)
    last_name: Optional[str] = Field(None, min_length=1, max_length=100)
    role: Optional[UserRole] = None
    status: Optional[UserStatus] = None
    phone: Optional[str] = None
    department: Optional[str] = None
    location: Optional[str] = None


class User(UserBase):
    id: str
    status: UserStatus = UserStatus.ACTIVE
    avatar_url: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    last_login_at: Optional[datetime] = None


class UserWithPassword(User):
    password_hash: str


# Category schemas
class SubcategoryBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = None
    is_active: bool = True
    sort_order: int = 0


class SubcategoryCreate(SubcategoryBase):
    pass


class Subcategory(SubcategoryBase):
    id: str
    category_id: str
    created_at: datetime
    updated_at: datetime


class CategoryBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = None
    is_active: bool = True
    sort_order: int = 0


class CategoryCreate(CategoryBase):
    pass


class CategoryUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=100)
    description: Optional[str] = None
    is_active: Optional[bool] = None
    sort_order: Optional[int] = None


class Category(CategoryBase):
    id: str
    created_at: datetime
    updated_at: datetime
    subcategories: list[Subcategory] = []


# Request schemas
class RequestBase(BaseModel):
    title: str = Field(..., min_length=5, max_length=200)
    description: str = Field(..., min_length=20, max_length=2000)
    category_id: str
    subcategory_id: Optional[str] = None
    priority: Priority = Priority.MEDIUM


class RequestCreate(RequestBase):
    due_date: Optional[datetime] = None
    assignee_id: Optional[str] = None


class RequestUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=5, max_length=200)
    description: Optional[str] = Field(None, min_length=20, max_length=2000)
    category_id: Optional[str] = None
    subcategory_id: Optional[str] = None
    priority: Optional[Priority] = None
    due_date: Optional[datetime] = None
    assignee_id: Optional[str] = None


class StatusUpdate(BaseModel):
    status: RequestStatus


class AssignUpdate(BaseModel):
    assignee_id: Optional[str] = None


class Request(RequestBase):
    id: str
    ticket_id: str
    status: RequestStatus = RequestStatus.NEW
    requester_id: str
    assignee_id: Optional[str] = None
    due_date: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime
    resolved_at: Optional[datetime] = None


class RequestWithDetails(Request):
    requester: Optional[User] = None
    assignee: Optional[User] = None
    category: Optional[Category] = None
    subcategory: Optional[Subcategory] = None
    comments: list["Comment"] = []
    attachments: list["Attachment"] = []
    activity_log: list["Activity"] = []


# Comment schemas
class CommentBase(BaseModel):
    content: str = Field(..., min_length=1, max_length=2000)
    comment_type: CommentType = CommentType.PUBLIC


class CommentCreate(CommentBase):
    pass


class CommentUpdate(BaseModel):
    content: str = Field(..., min_length=1, max_length=2000)


class Comment(CommentBase):
    id: str
    request_id: str
    author_id: str
    author: Optional[User] = None
    created_at: datetime
    updated_at: datetime


# Attachment schemas
class AttachmentBase(BaseModel):
    filename: str
    file_size: int
    content_type: str


class Attachment(AttachmentBase):
    id: str
    request_id: str
    uploaded_by_id: str
    url: str
    created_at: datetime


# Activity Log schemas
class Activity(BaseModel):
    id: str
    request_id: str
    activity_type: ActivityType
    description: str
    changed_by_id: str
    changed_by: Optional[User] = None
    old_value: Optional[str] = None
    new_value: Optional[str] = None
    created_at: datetime


# SLA Rule schemas
class SLARuleBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    priority: Priority
    category_id: Optional[str] = None
    response_time_hours: int = Field(..., ge=1)
    resolution_time_hours: int = Field(..., ge=1)
    business_hours_only: bool = True
    escalation_enabled: bool = True


class SLARuleCreate(SLARuleBase):
    pass


class SLARuleUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=100)
    priority: Optional[Priority] = None
    category_id: Optional[str] = None
    response_time_hours: Optional[int] = Field(None, ge=1)
    resolution_time_hours: Optional[int] = Field(None, ge=1)
    business_hours_only: Optional[bool] = None
    escalation_enabled: Optional[bool] = None


class SLARule(SLARuleBase):
    id: str
    created_at: datetime
    updated_at: datetime


# Settings schemas
class GeneralSettings(BaseModel):
    organization_name: str = "HelpDesk Portal"
    logo_url: Optional[str] = None
    timezone: str = "UTC"
    date_format: str = "YYYY-MM-DD"
    business_hours_start: str = "09:00"
    business_hours_end: str = "17:00"
    business_days: list[int] = [1, 2, 3, 4, 5]  # Monday to Friday


class NotificationSettings(BaseModel):
    new_request_email: bool = True
    new_request_in_app: bool = True
    assigned_email: bool = True
    assigned_in_app: bool = True
    status_changed_email: bool = True
    status_changed_in_app: bool = True
    comment_added_email: bool = True
    comment_added_in_app: bool = True
    sla_at_risk_email: bool = True
    sla_at_risk_in_app: bool = True
    sla_breached_email: bool = True
    sla_breached_in_app: bool = True


class Settings(BaseModel):
    general: GeneralSettings
    notifications: NotificationSettings


# Auth schemas
class LoginRequest(BaseModel):
    email: EmailStr
    password: str
    role: UserRole


class LoginResponse(BaseModel):
    success: bool
    user: Optional[User] = None
    token: Optional[str] = None
    message: Optional[str] = None


# Dashboard schemas
class KPIMetrics(BaseModel):
    total_requests: int
    open_requests: int
    resolved_requests: int
    avg_resolution_time_hours: Optional[float] = None


class StatusBreakdown(BaseModel):
    status: RequestStatus
    count: int
    percentage: float


class TrendDataPoint(BaseModel):
    date: str
    count: int


class DashboardData(BaseModel):
    kpis: KPIMetrics
    status_breakdown: list[StatusBreakdown]
    trend: list[TrendDataPoint]
    recent_requests: list[Request]


# Report schemas
class ReportSummary(BaseModel):
    total_requests: int
    resolved_requests: int
    avg_resolution_time_hours: Optional[float] = None
    sla_compliance_rate: float
    first_response_time_hours: Optional[float] = None
    reopen_rate: float


class CategoryBreakdown(BaseModel):
    category_id: str
    category_name: str
    count: int
    percentage: float


class AgentPerformance(BaseModel):
    agent_id: str
    agent_name: str
    assigned_count: int
    resolved_count: int
    avg_resolution_time_hours: Optional[float] = None
    sla_compliance_rate: float


class WeeklyVolume(BaseModel):
    week_start: str
    count: int


# Bulk action schemas
class BulkStatusUpdate(BaseModel):
    request_ids: list[str]
    status: RequestStatus


class BulkAssignUpdate(BaseModel):
    request_ids: list[str]
    assignee_id: Optional[str] = None


class BulkPriorityUpdate(BaseModel):
    request_ids: list[str]
    priority: Priority


# API Response schemas
class PaginationMeta(BaseModel):
    page: int
    page_size: int
    total_count: int
    total_pages: int


class ApiResponse(BaseModel):
    success: bool
    data: Optional[dict | list] = None
    meta: Optional[PaginationMeta] = None
    error: Optional[dict] = None


# Update forward references
RequestWithDetails.model_rebuild()
