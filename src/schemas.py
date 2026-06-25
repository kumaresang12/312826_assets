from datetime import datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict, EmailStr


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# User Schemas
class UserBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: str = Field(..., max_length=255)
    name: str = Field(..., min_length=1, max_length=100)
    role: Literal["admin", "manager", "user", "viewer"]
    department: Optional[str] = Field(default=None, max_length=100)
    phone: Optional[str] = Field(default=None, max_length=20)
    avatar_url: Optional[str] = Field(default=None, max_length=500)


class UserCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: str = Field(..., max_length=255)
    name: str = Field(..., min_length=1, max_length=100)
    role: Literal["admin", "manager", "user", "viewer"]
    department: Optional[str] = Field(default=None, max_length=100)
    phone: Optional[str] = Field(default=None, max_length=20)
    avatar_url: Optional[str] = Field(default=None, max_length=500)


class UserUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    role: Optional[Literal["admin", "manager", "user", "viewer"]] = None
    status: Optional[Literal["active", "inactive", "pending"]] = None
    department: Optional[str] = Field(default=None, max_length=100)
    phone: Optional[str] = Field(default=None, max_length=20)
    avatar_url: Optional[str] = Field(default=None, max_length=500)


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    name: str
    role: Literal["admin", "manager", "user", "viewer"]
    status: Literal["active", "inactive", "pending"]
    department: Optional[str] = None
    phone: Optional[str] = None
    avatar_url: Optional[str] = None
    last_login_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class UserListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[UserResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Schemas
class UsersByRole(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    admin: int = 0
    manager: int = 0
    user: int = 0
    viewer: int = 0


class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_users: int
    active_users: int
    pending_users: int
    users_by_role: UsersByRole
    recent_logins_count: int
    new_users_this_week: int


# Activity Schemas
class ActivityResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    user_name: str
    action_type: Literal["login", "logout", "create", "update", "delete", "view", "export"]
    entity_type: Literal["user", "setting", "report"]
    entity_id: Optional[str] = None
    description: str
    ip_address: Optional[str] = None
    created_at: datetime


class ActivityListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ActivityResponse]


class ActivityLogListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ActivityResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Setting Schemas
class SettingUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    value: str = Field(..., max_length=1000)


class SettingResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    key: str
    value: str
    category: Literal["general", "security", "notifications", "appearance"]
    label: str
    description: Optional[str] = None
    value_type: Literal["string", "boolean", "number", "json"]
    is_sensitive: bool
    updated_at: datetime


class SettingListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[SettingResponse]


# Health Check
class HealthResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: str
    timestamp: datetime