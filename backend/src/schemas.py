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


class RequestStatus(str, Enum):
    OPEN = "open"
    IN_PROGRESS = "in_progress"
    PENDING = "pending"
    RESOLVED = "resolved"
    CLOSED = "closed"


class RequestPriority(str, Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"


class SLAStatus(str, Enum):
    ON_TRACK = "on_track"
    AT_RISK = "at_risk"
    OVERDUE = "overdue"


# User schemas
class UserBase(BaseModel):
    email: EmailStr
    first_name: str = Field(..., min_length=1, max_length=100)
    last_name: str = Field(..., min_length=1, max_length=100)
    role: UserRole = UserRole.EMPLOYEE
    department: Optional[str] = None
    phone: Optional[str] = None
    avatar_url: Optional[str] = None


class UserCreate(UserBase):
    password: str = Field(..., min_length=8)


class UserUpdate(BaseModel):
    first_name: Optional[str] = Field(None, min_length=1, max_length=100)
    last_name: Optional[str] = Field(None, min_length=1, max_length=100)
    role: Optional[UserRole] = None
    department: Optional[str] = None
    phone: Optional[str] = None
    avatar_url: Optional[str] = None
    is_active: Optional[bool] = None


class User(UserBase):
    id: str
    is_active: bool = True
    last_login: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class UserSummary(BaseModel):
    id: str
    email: str
    first_name: str
    last_name: str
    role: UserRole
    avatar_url: Optional[str] = None


# Auth schemas
class LoginRequest(BaseModel):
    email: EmailStr
    password: str
    remember_me: bool = False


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


# Category schemas
class CategoryBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = None
    icon: Optional[str] = None
    color: Optional[str] = None
    sort_order: int = 0


class CategoryCreate(CategoryBase):
    pass


class CategoryUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=100)
    description: Optional[str] = None
    icon: Optional[str] = None
    color: Optional[str] = None
    sort_order: Optional[int] = None
    is_active: Optional[bool] = None


class Category(CategoryBase):
    id: str
    is_active: bool = True
    created_at: datetime
    updated_at: datetime


class SubCategoryBase(BaseModel):
    category_id: str
    name: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = None
    sort_order: int = 0


class SubCategoryCreate(SubCategoryBase):
    pass


class SubCategory(SubCategoryBase):
    id: str
    is_active: bool = True
    created_at: datetime
    updated_at: datetime


# SLA Rule schemas
class SLARuleBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = None
    priorities: list[RequestPriority] = []
    category_ids: list[str] = []
    first_response_hours: int = Field(..., gt=0)
    resolution_hours: int = Field(..., gt=0)
    business_hours_only: bool = True


class SLARuleCreate(SLARuleBase):
    pass


class SLARuleUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=100)
    description: Optional[str] = None
    priorities: Optional[list[RequestPriority]] = None
    category_ids: Optional[list[str]] = None
    first_response_hours: Optional[int] = Field(None, gt=0)
    resolution_hours: Optional[int] = Field(None, gt=0)
    business_hours_only: Optional[bool] = None
    is_active: Optional[bool] = None


class SLARule(SLARuleBase):
    id: str
    is_active: bool = True
    created_at: datetime
    updated_at: datetime


# Request schemas
class RequestBase(BaseModel):
    subject: str = Field(..., min_length=5, max_length=200)
    description: str = Field(..., min_length=10, max_length=5000)
    category_id: str
    subcategory_id: Optional[str] = None
    priority: RequestPriority = RequestPriority.MEDIUM
    due_date: Optional[datetime] = None


class RequestCreate(RequestBase):
    requested_for_id: Optional[str] = None  # Admin/Agent can submit on behalf


class RequestUpdate(BaseModel):
    subject: Optional[str] = Field(None, min_length=5, max_length=200)
    description: Optional[str] = Field(None, min_length=10, max_length=5000)
    category_id: Optional[str] = None
    subcategory_id: Optional[str] = None
    priority: Optional[RequestPriority] = None
    status: Optional[RequestStatus] = None
    assigned_to_id: Optional[str] = None
    due_date: Optional[datetime] = None


class Request(RequestBase):
    id: str
    request_number: str
    status: RequestStatus = RequestStatus.OPEN
    requester_id: str
    assigned_to_id: Optional[str] = None
    created_by_id: str
    first_response_at: Optional[datetime] = None
    resolved_at: Optional[datetime] = None
    closed_at: Optional[datetime] = None
    sla_rule_id: Optional[str] = None
    sla_breach: bool = False
    sla_status: SLAStatus = SLAStatus.ON_TRACK
    is_deleted: bool = False
    created_at: datetime
    updated_at: datetime


class RequestWithDetails(Request):
    requester: Optional[UserSummary] = None
    assigned_to: Optional[UserSummary] = None
    category: Optional[Category] = None
    subcategory: Optional[SubCategory] = None


class RequestListItem(BaseModel):
    id: str
    request_number: str
    subject: str
    status: RequestStatus
    priority: RequestPriority
    requester: Optional[UserSummary] = None
    assigned_to: Optional[UserSummary] = None
    category: Optional[Category] = None
    sla_status: SLAStatus
    created_at: datetime
    updated_at: datetime


# Comment schemas
class CommentBase(BaseModel):
    content: str = Field(..., min_length=1, max_length=5000)
    is_internal: bool = False


class CommentCreate(CommentBase):
    parent_id: Optional[str] = None


class CommentUpdate(BaseModel):
    content: Optional[str] = Field(None, min_length=1, max_length=5000)


class Comment(CommentBase):
    id: str
    request_id: str
    author_id: str
    author: Optional[UserSummary] = None
    parent_id: Optional[str] = None
    is_edited: bool = False
    is_deleted: bool = False
    created_at: datetime
    updated_at: datetime


# Attachment schemas
class AttachmentBase(BaseModel):
    filename: str
    original_name: str
    mime_type: str
    file_size: int


class AttachmentCreate(AttachmentBase):
    request_id: Optional[str] = None
    comment_id: Optional[str] = None
    storage_path: str


class Attachment(AttachmentBase):
    id: str
    request_id: Optional[str] = None
    comment_id: Optional[str] = None
    storage_path: str
    uploaded_by_id: str
    uploaded_by: Optional[UserSummary] = None
    is_deleted: bool = False
    created_at: datetime


# Activity Log schemas
class ActivityType(str, Enum):
    CREATED = "created"
    STATUS_CHANGE = "status_change"
    ASSIGNMENT = "assignment"
    PRIORITY_CHANGE = "priority_change"
    COMMENT_ADDED = "comment_added"
    ATTACHMENT_ADDED = "attachment_added"
    ATTACHMENT_REMOVED = "attachment_removed"
    SLA_BREACH = "sla_breach"
    UPDATED = "updated"


class Activity(BaseModel):
    id: str
    request_id: str
    activity_type: ActivityType
    description: str
    old_value: Optional[str] = None
    new_value: Optional[str] = None
    performed_by_id: str
    performed_by: Optional[UserSummary] = None
    created_at: datetime


# Dashboard KPI schemas
class DashboardKPIs(BaseModel):
    open_requests: int
    pending_requests: int
    resolved_today: int
    avg_resolution_time_hours: float
    sla_compliance_rate: float
    overdue_requests: int


class ChartDataPoint(BaseModel):
    label: str
    value: int
    color: Optional[str] = None


class DashboardCharts(BaseModel):
    status_distribution: list[ChartDataPoint]
    priority_distribution: list[ChartDataPoint]
    trend_data: list[ChartDataPoint]


# Report schemas
class DateRangeFilter(BaseModel):
    start_date: datetime
    end_date: datetime


class ReportSummary(BaseModel):
    total_requests: int
    resolved_requests: int
    avg_resolution_time_hours: float
    avg_first_response_time_hours: float
    sla_compliance_rate: float


class AgentPerformance(BaseModel):
    agent: UserSummary
    requests_handled: int
    resolved: int
    avg_resolution_time_hours: float
    avg_first_response_time_hours: float
    sla_compliance_rate: float
    current_open: int


# Pagination schemas
class PaginatedResponse(BaseModel):
    items: list
    total: int
    page: int
    page_size: int
    total_pages: int


class RequestListResponse(BaseModel):
    items: list[RequestListItem]
    total: int
    page: int
    page_size: int
    total_pages: int


# Bulk action schemas
class BulkActionType(str, Enum):
    ASSIGN = "assign"
    CHANGE_STATUS = "change_status"
    CHANGE_PRIORITY = "change_priority"
    DELETE = "delete"


class BulkActionRequest(BaseModel):
    request_ids: list[str]
    action: BulkActionType
    value: Optional[str] = None  # assigned_to_id, status, priority, or delete reason


# Settings schemas
class GeneralSettings(BaseModel):
    application_name: str = "Service Request Tracker"
    operation_mode: str = "internal"  # internal or customer
    logo_url: Optional[str] = None
    timezone: str = "UTC"
    date_format: str = "MM/DD/YYYY"
    business_hours_start: str = "09:00"
    business_hours_end: str = "17:00"
    working_days: list[int] = [1, 2, 3, 4, 5]  # Monday to Friday


class NotificationPreferences(BaseModel):
    request_created: bool = True
    request_assigned: bool = True
    status_changed: bool = True
    comment_added: bool = True
    sla_warning: bool = True
    sla_breach: bool = True
    email_enabled: bool = True
    in_app_enabled: bool = True
