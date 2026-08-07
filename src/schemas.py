from datetime import datetime, date
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict, EmailStr


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


class LoginRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: EmailStr = Field(..., max_length=255)
    password: str = Field(..., min_length=1, max_length=128)
    role: Literal["employee", "agent", "admin"]
    remember_me: bool = False


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    name: str
    role: Literal["employee", "agent", "admin"]
    is_active: bool
    created_at: datetime
    updated_at: datetime


class LoginResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    user: UserResponse
    token: str


class StatusDistribution(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: str
    count: int


class WeeklyTrend(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    week: str
    created: int
    resolved: int


class RequestResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    ticket_id: str
    title: str
    category_id: str
    category_name: str
    sub_category: Optional[str] = None
    priority: Literal["low", "medium", "high", "critical"]
    status: Literal["new", "in_progress", "pending", "resolved", "closed"]
    description: str
    due_date: Optional[date] = None
    requester_id: str
    requester_name: str
    assignee_id: Optional[str] = None
    assignee_name: Optional[str] = None
    sla_status: Literal["on_track", "at_risk", "breached"]
    created_at: datetime
    updated_at: datetime


class DashboardStats(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_requests: int
    open_requests: int
    resolved_requests: int
    avg_resolution_hours: float
    total_trend: float
    open_trend: float
    resolved_trend: float
    avg_resolution_trend: float
    status_distribution: List[StatusDistribution]
    weekly_trends: List[WeeklyTrend]
    recent_requests: List[RequestResponse]


class RequestCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: str = Field(..., min_length=1, max_length=100)
    category_id: str
    sub_category: Optional[str] = Field(default=None, max_length=100)
    priority: Literal["low", "medium", "high", "critical"]
    description: str = Field(..., min_length=20)
    due_date: Optional[date] = None
    assignee_id: Optional[str] = None
    requester_id: str


class RequestUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    title: Optional[str] = Field(default=None, min_length=1, max_length=100)
    category_id: Optional[str] = None
    sub_category: Optional[str] = Field(default=None, max_length=100)
    priority: Optional[Literal["low", "medium", "high", "critical"]] = None
    description: Optional[str] = Field(default=None, min_length=20)
    status: Optional[Literal["new", "in_progress", "pending", "resolved", "closed"]] = None
    due_date: Optional[date] = None
    assignee_id: Optional[str] = None


class RequestListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[RequestResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class BulkUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    request_ids: List[str] = Field(..., min_length=1)
    status: Optional[Literal["new", "in_progress", "pending", "resolved", "closed"]] = None
    assignee_id: Optional[str] = None


class BulkUpdateResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    updated_count: int


class CommentCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    content: str = Field(..., min_length=1)
    is_internal: bool = False
    author_id: str


class CommentUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    content: str = Field(..., min_length=1)


class CommentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    request_id: str
    content: str
    is_internal: bool
    author_id: str
    author_name: str
    can_edit: bool
    created_at: datetime
    updated_at: datetime


class ActivityLogEntry(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    action: str
    field_changed: Optional[str] = None
    old_value: Optional[str] = None
    new_value: Optional[str] = None
    user_id: str
    user_name: str
    created_at: datetime


class RequestDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    ticket_id: str
    title: str
    category_id: str
    category_name: str
    sub_category: Optional[str] = None
    priority: Literal["low", "medium", "high", "critical"]
    status: Literal["new", "in_progress", "pending", "resolved", "closed"]
    description: str
    due_date: Optional[date] = None
    requester_id: str
    requester_name: str
    assignee_id: Optional[str] = None
    assignee_name: Optional[str] = None
    sla_status: Literal["on_track", "at_risk", "breached"]
    comments: List[CommentResponse]
    activity_log: List[ActivityLogEntry]
    created_at: datetime
    updated_at: datetime


class CategoryCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=100)
    sub_categories: Optional[List[str]] = None
    sort_order: Optional[int] = Field(default=None, ge=0)


class CategoryUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    sub_categories: Optional[List[str]] = None
    sort_order: Optional[int] = Field(default=None, ge=0)


class CategoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    sub_categories: List[str]
    sort_order: int
    created_at: datetime
    updated_at: datetime


class CategoryReorderRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    category_ids: List[str]


class CategoryReorderResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    success: bool


class UserCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: EmailStr = Field(..., max_length=255)
    name: str = Field(..., min_length=1, max_length=100)
    role: Literal["employee", "agent", "admin"]
    password: Optional[str] = Field(default=None, min_length=6, max_length=128)


class UserUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    role: Optional[Literal["employee", "agent", "admin"]] = None
    is_active: Optional[bool] = None


class UserListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[UserResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class SlaRuleCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    priority: Literal["low", "medium", "high", "critical"]
    first_response_hours: int = Field(..., ge=1)
    resolution_hours: int = Field(..., ge=1)


class SlaRuleUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_response_hours: Optional[int] = Field(default=None, ge=1)
    resolution_hours: Optional[int] = Field(default=None, ge=1)


class SlaRuleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    priority: Literal["low", "medium", "high", "critical"]
    first_response_hours: int
    resolution_hours: int
    created_at: datetime
    updated_at: datetime


class SettingsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    company_name: str
    timezone: str
    business_hours_start: str
    business_hours_end: str
    email_notifications_enabled: bool
    in_app_notifications_enabled: bool
    notification_frequency: Literal["immediate", "hourly", "daily"]
    quiet_hours_start: Optional[str] = None
    quiet_hours_end: Optional[str] = None
    updated_at: datetime


class SettingsUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    company_name: Optional[str] = Field(default=None, max_length=200)
    timezone: Optional[str] = Field(default=None, max_length=50)
    business_hours_start: Optional[str] = None
    business_hours_end: Optional[str] = None
    email_notifications_enabled: Optional[bool] = None
    in_app_notifications_enabled: Optional[bool] = None
    notification_frequency: Optional[Literal["immediate", "hourly", "daily"]] = None
    quiet_hours_start: Optional[str] = None
    quiet_hours_end: Optional[str] = None


class HealthResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: str