"""Pydantic models for the Service Request Tracker."""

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


class SLAStatus(str, Enum):
    ON_TRACK = "on_track"
    AT_RISK = "at_risk"
    BREACHED = "breached"


class CategoryStatus(str, Enum):
    ACTIVE = "active"
    INACTIVE = "inactive"


# User Models
class UserBase(BaseModel):
    email: EmailStr
    first_name: str = Field(min_length=1, max_length=100)
    last_name: str = Field(min_length=1, max_length=100)
    role: UserRole = UserRole.EMPLOYEE
    department: Optional[str] = None
    phone: Optional[str] = None
    status: UserStatus = UserStatus.ACTIVE


class UserCreate(UserBase):
    password: str = Field(min_length=8)


class UserUpdate(BaseModel):
    first_name: Optional[str] = Field(None, min_length=1, max_length=100)
    last_name: Optional[str] = Field(None, min_length=1, max_length=100)
    role: Optional[UserRole] = None
    department: Optional[str] = None
    phone: Optional[str] = None
    status: Optional[UserStatus] = None


class User(UserBase):
    id: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class UserWithPassword(User):
    password_hash: str


# Auth Models
class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class LoginResponse(BaseModel):
    user: User
    token: str


class PasswordResetRequest(BaseModel):
    email: EmailStr


class PasswordResetComplete(BaseModel):
    token: str
    new_password: str = Field(min_length=8)


# Category Models
class CategoryBase(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    description: Optional[str] = None
    sla_id: Optional[str] = None
    status: CategoryStatus = CategoryStatus.ACTIVE
    display_order: int = 0


class CategoryCreate(CategoryBase):
    pass


class CategoryUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=100)
    description: Optional[str] = None
    sla_id: Optional[str] = None
    status: Optional[CategoryStatus] = None
    display_order: Optional[int] = None


class Category(CategoryBase):
    id: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# Subcategory Models
class SubcategoryBase(BaseModel):
    category_id: str
    name: str = Field(min_length=1, max_length=100)
    description: Optional[str] = None
    status: CategoryStatus = CategoryStatus.ACTIVE
    display_order: int = 0


class SubcategoryCreate(SubcategoryBase):
    pass


class SubcategoryUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=100)
    description: Optional[str] = None
    status: Optional[CategoryStatus] = None
    display_order: Optional[int] = None


class Subcategory(SubcategoryBase):
    id: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# SLA Models
class SLAPolicyBase(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    description: Optional[str] = None
    response_time_low: int = 48  # hours
    response_time_medium: int = 24
    response_time_high: int = 4
    resolution_time_low: int = 120  # hours
    resolution_time_medium: int = 72
    resolution_time_high: int = 24


class SLAPolicyCreate(SLAPolicyBase):
    pass


class SLAPolicyUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=100)
    description: Optional[str] = None
    response_time_low: Optional[int] = None
    response_time_medium: Optional[int] = None
    response_time_high: Optional[int] = None
    resolution_time_low: Optional[int] = None
    resolution_time_medium: Optional[int] = None
    resolution_time_high: Optional[int] = None


class SLAPolicy(SLAPolicyBase):
    id: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# Request Models
class RequestBase(BaseModel):
    category_id: str
    subcategory_id: Optional[str] = None
    subject: str = Field(min_length=5, max_length=100)
    description: str = Field(min_length=20, max_length=2000)
    priority: RequestPriority = RequestPriority.MEDIUM


class RequestCreate(RequestBase):
    pass


class RequestUpdate(BaseModel):
    category_id: Optional[str] = None
    subcategory_id: Optional[str] = None
    subject: Optional[str] = Field(None, min_length=5, max_length=100)
    description: Optional[str] = Field(None, min_length=20, max_length=2000)
    priority: Optional[RequestPriority] = None
    status: Optional[RequestStatus] = None
    assigned_to_id: Optional[str] = None
    resolution_type: Optional[str] = None
    resolution_summary: Optional[str] = None


class Request(RequestBase):
    id: str
    ticket_id: str
    requester_id: str
    assigned_to_id: Optional[str] = None
    status: RequestStatus = RequestStatus.OPEN
    resolution_type: Optional[str] = None
    resolution_summary: Optional[str] = None
    sla_response_due: Optional[datetime] = None
    sla_resolution_due: Optional[datetime] = None
    sla_response_met: Optional[bool] = None
    sla_resolution_met: Optional[bool] = None
    sla_status: SLAStatus = SLAStatus.ON_TRACK
    created_at: datetime
    updated_at: datetime
    resolved_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class RequestWithDetails(Request):
    requester: Optional[User] = None
    assigned_to: Optional[User] = None
    category: Optional[Category] = None
    subcategory: Optional[Subcategory] = None


# Comment Models
class CommentBase(BaseModel):
    content: str = Field(min_length=1, max_length=2000)
    is_internal: bool = False


class CommentCreate(CommentBase):
    pass


class Comment(CommentBase):
    id: str
    request_id: str
    user_id: str
    created_at: datetime

    class Config:
        from_attributes = True


class CommentWithUser(Comment):
    user: Optional[User] = None


# Status Change Model
class StatusChangeRequest(BaseModel):
    status: RequestStatus
    comment: str = Field(min_length=1, max_length=500)
    pending_reason: Optional[str] = None


# Assignment Model
class AssignRequest(BaseModel):
    agent_id: str


# Feedback Models
class FeedbackBase(BaseModel):
    rating: int = Field(ge=1, le=5)
    comment: Optional[str] = Field(None, max_length=500)


class FeedbackCreate(FeedbackBase):
    pass


class Feedback(FeedbackBase):
    id: str
    request_id: str
    user_id: str
    created_at: datetime

    class Config:
        from_attributes = True


# Report Models
class DashboardMetrics(BaseModel):
    total_open: int
    total_in_progress: int
    total_pending: int
    total_resolved: int
    total_closed: int
    sla_compliance_today: float
    sla_compliance_week: float
    sla_compliance_month: float
    avg_resolution_time_hours: float
    requests_by_category: dict[str, int]
    requests_by_priority: dict[str, int]
    recent_requests: list[Request]


class AgentDashboardMetrics(BaseModel):
    unassigned_count: int
    assigned_to_me: int
    approaching_sla: int
    breached_sla: int
    resolved_today: int
    resolved_week: int
    urgent_requests: list[Request]


class EmployeeDashboardMetrics(BaseModel):
    open_count: int
    in_progress_count: int
    resolved_count: int
    recent_requests: list[Request]
    requests_needing_action: list[Request]


class VolumeReportItem(BaseModel):
    date: str
    category: str
    status: str
    count: int


class SLAReportItem(BaseModel):
    category: str
    total: int
    met: int
    breached: int
    compliance_rate: float


class AgentPerformanceItem(BaseModel):
    agent_id: str
    agent_name: str
    total_resolved: int
    avg_resolution_hours: float
    avg_rating: Optional[float] = None
    sla_compliance_rate: float


# Settings Models
class SystemSettings(BaseModel):
    email_notifications_enabled: bool = True
    ticket_prefix: str = "HR"
    default_priority: RequestPriority = RequestPriority.MEDIUM
    session_timeout_minutes: int = 480


class SystemSettingsUpdate(BaseModel):
    email_notifications_enabled: Optional[bool] = None
    ticket_prefix: Optional[str] = None
    default_priority: Optional[RequestPriority] = None
    session_timeout_minutes: Optional[int] = None


# Pagination
class PaginatedResponse(BaseModel):
    items: list
    total: int
    page: int
    page_size: int
    total_pages: int
