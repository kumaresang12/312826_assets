"""Pydantic schemas for the Service Request Tracker."""

from datetime import datetime
from enum import Enum
from typing import Optional

from pydantic import BaseModel, EmailStr, Field


class UserRole(str, Enum):
    EMPLOYEE = "employee"
    AGENT = "agent"
    ADMIN = "admin"


class RequestStatus(str, Enum):
    NEW = "new"
    ASSIGNED = "assigned"
    IN_PROGRESS = "in_progress"
    PENDING = "pending"
    RESOLVED = "resolved"
    CLOSED = "closed"


class RequestPriority(str, Enum):
    CRITICAL = "critical"
    HIGH = "high"
    MEDIUM = "medium"
    LOW = "low"


class SLAStatus(str, Enum):
    ON_TRACK = "on_track"
    AT_RISK = "at_risk"
    BREACHED = "breached"


# --- User Schemas ---
class UserBase(BaseModel):
    email: EmailStr
    name: str
    role: UserRole
    avatar: str = ""
    is_active: bool = True


class User(UserBase):
    id: str


class UserCreate(UserBase):
    pass


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6)
    role: UserRole


class LoginResponse(BaseModel):
    user: User
    token: str


# --- Category Schemas ---
class SubCategory(BaseModel):
    id: str
    name: str
    is_active: bool = True


class CategoryBase(BaseModel):
    name: str
    description: str = ""
    is_active: bool = True
    sort_order: int = 0


class Category(CategoryBase):
    id: str
    sub_categories: list[SubCategory] = []


class CategoryCreate(CategoryBase):
    sub_categories: list[str] = []


class CategoryUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    is_active: Optional[bool] = None
    sort_order: Optional[int] = None


# --- Attachment Schema ---
class Attachment(BaseModel):
    id: str
    filename: str
    size: int
    url: str


# --- Service Request Schemas ---
class ServiceRequestBase(BaseModel):
    title: str = Field(min_length=5, max_length=100)
    description: str = Field(min_length=20, max_length=2000)
    category: str
    sub_category: str
    priority: RequestPriority


class ServiceRequestCreate(ServiceRequestBase):
    due_date: Optional[datetime] = None
    assignee_id: Optional[str] = None


class ServiceRequest(ServiceRequestBase):
    id: str
    status: RequestStatus = RequestStatus.NEW
    submitter: User
    assignee: Optional[User] = None
    attachments: list[Attachment] = []
    due_date: Optional[datetime] = None
    sla_response_deadline: datetime
    sla_resolution_deadline: datetime
    sla_status: SLAStatus = SLAStatus.ON_TRACK
    created_at: datetime
    updated_at: datetime
    resolved_at: Optional[datetime] = None


class ServiceRequestUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    category: Optional[str] = None
    sub_category: Optional[str] = None
    priority: Optional[RequestPriority] = None
    status: Optional[RequestStatus] = None
    assignee_id: Optional[str] = None
    due_date: Optional[datetime] = None


class BulkUpdateRequest(BaseModel):
    req_ids: list[str]
    updates: ServiceRequestUpdate


class ServiceRequestListResponse(BaseModel):
    items: list[ServiceRequest]
    total: int
    page: int
    per_page: int


# --- Comment Schemas ---
class CommentBase(BaseModel):
    content: str = Field(min_length=1)
    is_internal: bool = False


class Comment(CommentBase):
    id: str
    request_id: str
    author: User
    created_at: datetime


class CommentCreate(CommentBase):
    pass


# --- Activity Log Schema ---
class ActivityLog(BaseModel):
    id: str
    request_id: str
    action: str
    actor: User
    details: dict = {}
    created_at: datetime


# --- Dashboard Stats ---
class DashboardStats(BaseModel):
    total_requests: int
    open_requests: int
    resolved_requests: int
    avg_resolution_time: float
    status_distribution: dict[str, int]
    priority_distribution: dict[str, int]
    requests_by_day: list[dict]


# --- Reports ---
class ReportFilters(BaseModel):
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None


class AgentPerformance(BaseModel):
    agent: User
    assigned: int
    resolved: int
    avg_resolution_hours: float
    sla_compliance: float
    satisfaction: float


class ReportsData(BaseModel):
    total_requests: int
    avg_resolution_time: float
    first_response_time: float
    sla_compliance: float
    volume_by_week: list[dict]
    requests_by_category: list[dict]
    resolution_time_trend: list[dict]
    agent_performance: list[AgentPerformance]


# --- SLA Rules ---
class SLARule(BaseModel):
    id: str
    priority: RequestPriority
    response_time_hours: int
    resolution_time_hours: int
    business_hours_only: bool = True
    escalation_email: str = ""


class SLARuleUpdate(BaseModel):
    response_time_hours: Optional[int] = None
    resolution_time_hours: Optional[int] = None
    business_hours_only: Optional[bool] = None
    escalation_email: Optional[str] = None


# --- Settings ---
class GeneralSettings(BaseModel):
    company_name: str = "Acme Corporation"
    support_email: str = "support@acme.com"
    timezone: str = "America/New_York"
    working_hours_start: str = "09:00"
    working_hours_end: str = "17:00"
    date_format: str = "MM/DD/YYYY"


class NotificationSetting(BaseModel):
    id: str
    name: str
    description: str
    email_enabled: bool = True
    in_app_enabled: bool = True


class Settings(BaseModel):
    general: GeneralSettings
    sla_rules: list[SLARule]
    notifications: list[NotificationSetting]
