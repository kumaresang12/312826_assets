from datetime import datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, ConfigDict, Field, EmailStr


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


class UsersByRole(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    admin: int = 0
    manager: int = 0
    user: int = 0


class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_users: int = 0
    active_users: int = 0
    inactive_users: int = 0
    pending_users: int = 0
    users_by_role: UsersByRole
    recent_signups: int = 0
    last_updated: datetime


class UserBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: EmailStr = Field(..., max_length=255)
    first_name: str = Field(..., min_length=1, max_length=100)
    last_name: str = Field(..., min_length=1, max_length=100)
    avatar_url: Optional[str] = Field(default=None, max_length=500)
    role: Literal["admin", "manager", "user"]
    status: Literal["active", "inactive", "pending"] = "pending"
    department: Optional[str] = Field(default=None, max_length=100)
    phone: Optional[str] = Field(default=None, max_length=20)


class UserCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: EmailStr = Field(..., max_length=255)
    first_name: str = Field(..., min_length=1, max_length=100)
    last_name: str = Field(..., min_length=1, max_length=100)
    avatar_url: Optional[str] = Field(default=None, max_length=500)
    role: Literal["admin", "manager", "user"]
    status: Literal["active", "inactive", "pending"] = "pending"
    department: Optional[str] = Field(default=None, max_length=100)
    phone: Optional[str] = Field(default=None, max_length=20)


class UserUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    last_name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    avatar_url: Optional[str] = Field(default=None, max_length=500)
    role: Optional[Literal["admin", "manager", "user"]] = None
    status: Optional[Literal["active", "inactive", "pending"]] = None
    department: Optional[str] = Field(default=None, max_length=100)
    phone: Optional[str] = Field(default=None, max_length=20)


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    first_name: str
    last_name: str
    full_name: str
    avatar_url: Optional[str] = None
    role: Literal["admin", "manager", "user"]
    status: Literal["active", "inactive", "pending"]
    department: Optional[str] = None
    phone: Optional[str] = None
    last_login: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class PaginationInfo(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    page: int
    page_size: int
    total: int
    total_pages: int


class UserListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[UserResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class ProfileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    first_name: str
    last_name: str
    full_name: str
    avatar_url: Optional[str] = None
    role: Literal["admin", "manager", "user"]
    department: Optional[str] = None
    phone: Optional[str] = None
    bio: Optional[str] = None
    timezone: str = "UTC"
    created_at: datetime
    updated_at: datetime


class ProfileUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    last_name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    avatar_url: Optional[str] = Field(default=None, max_length=500)
    department: Optional[str] = Field(default=None, max_length=100)
    phone: Optional[str] = Field(default=None, max_length=20)
    bio: Optional[str] = Field(default=None, max_length=500)
    timezone: Optional[str] = Field(default=None, max_length=50)


class SettingsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    theme: Literal["light", "dark", "system"] = "system"
    language: str = "en"
    notifications_enabled: bool = True
    email_notifications: bool = True
    desktop_notifications: bool = False
    items_per_page: int = 20
    date_format: Literal["MM/DD/YYYY", "DD/MM/YYYY", "YYYY-MM-DD"] = "MM/DD/YYYY"
    created_at: datetime
    updated_at: datetime


class SettingsUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    theme: Optional[Literal["light", "dark", "system"]] = None
    language: Optional[str] = Field(default=None, max_length=10)
    notifications_enabled: Optional[bool] = None
    email_notifications: Optional[bool] = None
    desktop_notifications: Optional[bool] = None
    items_per_page: Optional[int] = Field(default=None, ge=10, le=100)
    date_format: Optional[Literal["MM/DD/YYYY", "DD/MM/YYYY", "YYYY-MM-DD"]] = None


class LoginRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: EmailStr = Field(..., max_length=255)
    password: str = Field(..., min_length=8, max_length=128)


class LoginResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    user: ProfileResponse
    message: str = "Login successful"


class LogoutResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    message: str = "Logged out successfully"


class HealthResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: str = "healthy"
    timestamp: datetime