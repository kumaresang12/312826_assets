from datetime import datetime
from typing import Optional, List, Any, Literal
from pydantic import BaseModel, ConfigDict, Field, EmailStr


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Auth schemas
class LoginRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: EmailStr = Field(..., max_length=255)
    password: str = Field(..., min_length=8, max_length=128)


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    name: str
    role: Literal["admin", "manager", "user"]
    status: Literal["active", "inactive", "pending"]
    department: Optional[str] = None
    phone: Optional[str] = None
    avatar_url: Optional[str] = None
    last_login_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class LoginResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    user: UserResponse
    token: str
    expires_at: datetime


class LogoutResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    message: str


# User schemas
class UserCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: EmailStr = Field(..., max_length=255)
    name: str = Field(..., min_length=1, max_length=100)
    role: Literal["admin", "manager", "user"]
    department: Optional[str] = Field(default=None, max_length=100)
    phone: Optional[str] = Field(default=None, max_length=20)
    avatar_url: Optional[str] = Field(default=None, max_length=500)


class UserUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    role: Optional[Literal["admin", "manager", "user"]] = None
    status: Optional[Literal["active", "inactive", "pending"]] = None
    department: Optional[str] = Field(default=None, max_length=100)
    phone: Optional[str] = Field(default=None, max_length=20)
    avatar_url: Optional[str] = Field(default=None, max_length=500)


class UserListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[UserResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard schemas
class UsersByRole(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    admin: int = 0
    manager: int = 0
    user: int = 0


class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_users: int
    active_users: int
    pending_users: int
    users_by_role: UsersByRole
    new_users_this_month: int
    active_sessions: int


class ActivityResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    action: Literal["user_created", "user_updated", "user_deleted", "user_login", "settings_changed"]
    description: str
    user_id: Optional[str] = None
    user_name: Optional[str] = None
    metadata: Optional[dict[str, Any]] = None
    created_at: datetime


class ActivityListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ActivityResponse]


# Settings schemas
class SettingsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    theme: Literal["light", "dark", "system"]
    language: Literal["en", "es", "fr", "de"]
    timezone: str
    date_format: Literal["MM/DD/YYYY", "DD/MM/YYYY", "YYYY-MM-DD"]
    sidebar_collapsed: bool
    updated_at: datetime


class SettingsUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    theme: Optional[Literal["light", "dark", "system"]] = None
    language: Optional[Literal["en", "es", "fr", "de"]] = None
    timezone: Optional[str] = Field(default=None, max_length=50)
    date_format: Optional[Literal["MM/DD/YYYY", "DD/MM/YYYY", "YYYY-MM-DD"]] = None
    sidebar_collapsed: Optional[bool] = None


class NotificationPreferencesResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email_notifications: bool
    push_notifications: bool
    user_activity_alerts: bool
    security_alerts: bool
    weekly_digest: bool
    updated_at: datetime


class NotificationPreferencesUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email_notifications: Optional[bool] = None
    push_notifications: Optional[bool] = None
    user_activity_alerts: Optional[bool] = None
    security_alerts: Optional[bool] = None
    weekly_digest: Optional[bool] = None


class HealthResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: str
    timestamp: datetime