from datetime import datetime
from typing import Optional, List, Any, Literal
from pydantic import BaseModel, Field, ConfigDict, EmailStr


# Error Response
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# User Schemas
class UserBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=100)
    email: str = Field(..., max_length=255)
    role: Literal["admin", "manager", "user", "viewer"]
    department: Optional[str] = Field(default=None, max_length=100)
    phone: Optional[str] = Field(default=None, max_length=20)


class UserCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=100)
    email: str = Field(..., max_length=255)
    role: Literal["admin", "manager", "user", "viewer"]
    department: Optional[str] = Field(default=None, max_length=100)
    phone: Optional[str] = Field(default=None, max_length=20)


class UserUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    role: Optional[Literal["admin", "manager", "user", "viewer"]] = None
    status: Optional[Literal["active", "inactive", "suspended"]] = None
    department: Optional[str] = Field(default=None, max_length=100)
    phone: Optional[str] = Field(default=None, max_length=20)


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    email: str
    role: Literal["admin", "manager", "user", "viewer"]
    status: Literal["active", "inactive", "suspended"]
    department: Optional[str] = None
    phone: Optional[str] = None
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


# Configuration Schemas
class ConfigurationBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    key: str = Field(..., min_length=1, max_length=100)
    value: str = Field(..., max_length=1000)
    category: Literal["general", "security", "notification", "integration"]
    description: Optional[str] = Field(default=None, max_length=500)
    is_sensitive: bool = False


class ConfigurationCreateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    key: str = Field(..., min_length=1, max_length=100)
    value: str = Field(..., max_length=1000)
    category: Literal["general", "security", "notification", "integration"]
    description: Optional[str] = Field(default=None, max_length=500)
    is_sensitive: bool = False


class ConfigurationUpdateRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    value: Optional[str] = Field(default=None, max_length=1000)
    description: Optional[str] = Field(default=None, max_length=500)
    is_sensitive: Optional[bool] = None


class ConfigurationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    key: str
    value: str
    category: Literal["general", "security", "notification", "integration"]
    description: Optional[str] = None
    is_sensitive: bool
    created_at: datetime
    updated_at: datetime


class ConfigurationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[ConfigurationResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Audit Log Schemas
class AuditLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: Optional[str] = None
    user_name: Optional[str] = None
    action: Literal["create", "read", "update", "delete", "login", "logout"]
    entity_type: Literal["user", "configuration", "system"]
    entity_id: Optional[str] = None
    description: str
    ip_address: Optional[str] = None
    user_agent: Optional[str] = None
    changes: Optional[dict[str, Any]] = None
    created_at: datetime


class AuditLogListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AuditLogResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Dashboard Stats Schema
class DashboardStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    total_users: int
    active_users: int
    inactive_users: int
    suspended_users: int
    total_configurations: int
    recent_logins_today: int
    audit_logs_today: int