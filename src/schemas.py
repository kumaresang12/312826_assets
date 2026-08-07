from datetime import datetime, date
from typing import Optional, List, Any, Literal
from pydantic import BaseModel, ConfigDict, Field, EmailStr


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# User Schemas
class UserBase(BaseModel):
    email: EmailStr = Field(max_length=255)
    full_name: str = Field(max_length=100)
    role: Literal["employee", "agent", "admin"]
    status: Literal["active", "inactive", "on_leave"] = "active"
    avatar_url: Optional[str] = Field(default=None, max_length=500)
    department: Optional[str] = Field(default=None, max_length=100)


class UserCreate(UserBase):
    password: str = Field(min_length=6, max_length=100)


class UserUpdate(BaseModel):
    full_name: Optional[str] = Field(default=None, max_length=100)
    role: Optional[Literal["employee", "agent", "admin"]] = None
    status: Optional[Literal["active", "inactive", "on_leave"]] = None
    department: Optional[str] = Field(default=None, max_length=100)


class UserResponse(UserBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime
    updated_at: datetime


class UserListResponse(BaseModel):
    items: List[UserResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Login Schemas
class LoginRequest(BaseModel):
    email: EmailStr = Field(max_length=255)
    password: str = Field(min_length=6, max_length=100)


class LoginResponse(BaseModel):
    user: UserResponse
    token: str
    expires_at: datetime


# Request Schemas
class RequestBase(BaseModel):
    title: str = Field(max_length=200)
    description: str = Field(min_length=20, max_length=1000)
    category: Literal["it_support", "hardware", "software", "hr"]
    sub_category: Optional[str] = Field(default=None, max_length=50)
    priority: Literal["high", "medium", "low"]


class RequestCreate(RequestBase):
    requester_id: str
    assignee_id: Optional[str] = None
    due_date: Optional[datetime] = None


class RequestUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, min_length=20, max_length=1000)
    category: Optional[Literal["it_support", "hardware", "software", "hr"]] = None
    sub_category: Optional[str] = Field(default=None, max_length=50)
    priority: Optional[Literal["high", "medium", "low"]] = None
    status: Optional[Literal["open", "in_progress", "pending", "resolved", "closed"]] = None
    assignee_id: Optional[str] = None
    due_date: Optional[datetime] = None


class RequestResponse(RequestBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    ticket_id: str
    status: Literal["open", "in_progress", "pending", "resolved", "closed"]
    requester_id: str
    requester_name: Optional[str] = None
    assignee_id: Optional[str] = None
    assignee_name: Optional[str] = None
    due_date: Optional[datetime] = None
    sla_status: Literal["on_track", "at_risk", "breached"]
    created_at: datetime
    updated_at: datetime


class RequestListResponse(BaseModel):
    items: List[RequestResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Attachment Schema
class AttachmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    request_id: str
    file_name: str
    file_size: int
    file_type: str
    download_url: str
    uploaded_by_id: str
    uploaded_by_name: Optional[str] = None
    created_at: datetime


class RequestDetailResponse(RequestBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    ticket_id: str
    status: Literal["open", "in_progress", "pending", "resolved", "closed"]
    requester: Optional[UserResponse] = None
    assignee: Optional[UserResponse] = None
    due_date: Optional[datetime] = None
    sla_status: Literal["on_track", "at_risk", "breached"]
    sla_progress_percent: int
    attachments: List[AttachmentResponse] = []
    created_at: datetime
    updated_at: datetime


class RequestSummary(BaseModel):
    id: str
    ticket_id: str
    title: str
    status: Literal["open", "in_progress", "pending", "resolved", "closed"]
    priority: Literal["high", "medium", "low"]
    created_at: datetime


class BulkUpdateRequest(BaseModel):
    request_ids: List[str] = Field(min_length=1)
    status: Optional[Literal["open", "in_progress", "pending", "resolved", "closed"]] = None
    priority: Optional[Literal["high", "medium", "low"]] = None
    assignee_id: Optional[str] = None


# Comment Schemas
class CommentBase(BaseModel):
    content: str = Field(max_length=2000)
    type: Literal["public", "internal"] = "public"


class CommentCreate(CommentBase):
    author_id: str


class CommentResponse(CommentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    request_id: str
    author_id: str
    author_name: Optional[str] = None
    created_at: datetime


# Activity Log Schema
class ActivityLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    request_id: str
    user_id: str
    user_name: Optional[str] = None
    action: str
    old_value: Optional[str] = None
    new_value: Optional[str] = None
    created_at: datetime


# Category Schemas
class CategoryBase(BaseModel):
    name: str = Field(max_length=100)
    slug: str = Field(max_length=50)


class CategoryCreate(CategoryBase):
    sub_categories: List[str] = []
    is_active: bool = True


class CategoryUpdate(BaseModel):
    name: Optional[str] = Field(default=None, max_length=100)
    sub_categories: Optional[List[str]] = None
    is_active: Optional[bool] = None


class CategoryResponse(CategoryBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    sub_categories: List[str] = []
    is_active: bool
    created_at: datetime
    updated_at: datetime


# Dashboard Schemas
class StatusDistribution(BaseModel):
    status: str
    count: int


class RequestsTrend(BaseModel):
    date: str
    count: int


class DashboardMetrics(BaseModel):
    total_requests: int
    open_requests: int
    resolved_requests: int
    avg_resolution_time_hours: float
    status_distribution: List[StatusDistribution]
    requests_trend: List[RequestsTrend]


class RecentRequestsResponse(BaseModel):
    items: List[RequestSummary]


# Reports Schemas
class VolumeByWeek(BaseModel):
    week: str
    count: int


class CategoryBreakdown(BaseModel):
    category: str
    count: int


class ReportsSummary(BaseModel):
    total_requests: int
    resolved_requests: int
    avg_resolution_time_hours: float
    sla_compliance_rate: float
    volume_by_week: List[VolumeByWeek]
    category_breakdown: List[CategoryBreakdown]


class AgentPerformance(BaseModel):
    agent_id: str
    agent_name: str
    assigned_count: int
    resolved_count: int
    avg_resolution_time_hours: float
    sla_compliance_rate: float
    customer_rating: Optional[float] = None


class AgentPerformanceResponse(BaseModel):
    items: List[AgentPerformance]


# Settings Schemas
class SettingsBase(BaseModel):
    company_name: str = Field(max_length=200)
    support_email: EmailStr = Field(max_length=255)
    company_logo_url: Optional[str] = Field(default=None, max_length=500)
    timezone: str = Field(max_length=50)
    business_hours_start: str = Field(max_length=5)
    business_hours_end: str = Field(max_length=5)
    sla_high_response_hours: int = Field(ge=1)
    sla_high_resolution_hours: int = Field(ge=1)
    sla_medium_response_hours: int = Field(ge=1)
    sla_medium_resolution_hours: int = Field(ge=1)
    sla_low_response_hours: int = Field(ge=1)
    sla_low_resolution_hours: int = Field(ge=1)


class SettingsUpdate(BaseModel):
    company_name: Optional[str] = Field(default=None, max_length=200)
    support_email: Optional[EmailStr] = Field(default=None, max_length=255)
    company_logo_url: Optional[str] = Field(default=None, max_length=500)
    timezone: Optional[str] = Field(default=None, max_length=50)
    business_hours_start: Optional[str] = Field(default=None, max_length=5)
    business_hours_end: Optional[str] = Field(default=None, max_length=5)
    sla_high_response_hours: Optional[int] = Field(default=None, ge=1)
    sla_high_resolution_hours: Optional[int] = Field(default=None, ge=1)
    sla_medium_response_hours: Optional[int] = Field(default=None, ge=1)
    sla_medium_resolution_hours: Optional[int] = Field(default=None, ge=1)
    sla_low_response_hours: Optional[int] = Field(default=None, ge=1)
    sla_low_resolution_hours: Optional[int] = Field(default=None, ge=1)


class SettingsResponse(SettingsBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    updated_at: datetime


# Comments List Response
class CommentsListResponse(BaseModel):
    items: List[CommentResponse]


# Activity List Response
class ActivityListResponse(BaseModel):
    items: List[ActivityLogResponse]


# Categories List Response
class CategoriesListResponse(BaseModel):
    items: List[CategoryResponse]