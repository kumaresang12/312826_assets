from datetime import datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict, EmailStr


# Error and Message Responses
class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


class MessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    message: str


# Auth Requests
class LoginRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: EmailStr = Field(..., max_length=255)
    password: str = Field(..., min_length=8, max_length=128)
    remember_me: bool = False


class RegisterRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: EmailStr = Field(..., max_length=255)
    password: str = Field(..., min_length=8, max_length=128)
    first_name: str = Field(..., min_length=1, max_length=100)
    last_name: str = Field(..., min_length=1, max_length=100)


class VerifyEmailRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    token: str = Field(..., max_length=500)


class ResendVerificationRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: EmailStr = Field(..., max_length=255)


class ForgotPasswordRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: EmailStr = Field(..., max_length=255)


class ResetPasswordRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    token: str = Field(..., max_length=500)
    new_password: str = Field(..., min_length=8, max_length=128)


class ChangePasswordRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    current_password: str = Field(..., min_length=8, max_length=128)
    new_password: str = Field(..., min_length=8, max_length=128)


class RefreshTokenRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    refresh_token: str = Field(..., max_length=500)


class LogoutRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    refresh_token: str = Field(..., max_length=500)


# Auth Responses
class AuthTokenResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    access_token: str
    refresh_token: str
    token_type: str = "Bearer"
    expires_in: int


# User Schemas
class CreateUserRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: EmailStr = Field(..., max_length=255)
    password: str = Field(..., min_length=8, max_length=128)
    first_name: str = Field(..., min_length=1, max_length=100)
    last_name: str = Field(..., min_length=1, max_length=100)
    role_id: str
    status: Literal["active", "inactive", "pending", "suspended"] = "pending"


class UpdateUserRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: Optional[EmailStr] = Field(default=None, max_length=255)
    first_name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    last_name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    role_id: Optional[str] = None
    status: Optional[Literal["active", "inactive", "pending", "suspended"]] = None


class RoleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    is_active: bool
    user_count: Optional[int] = 0
    created_at: datetime
    updated_at: datetime


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    first_name: str
    last_name: str
    status: Literal["active", "inactive", "pending", "suspended"]
    email_verified: bool
    role_id: Optional[str] = None
    role_name: Optional[str] = None
    last_login_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class PermissionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    resource: str
    action: Literal["create", "read", "update", "delete", "manage"]


class UserDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    first_name: str
    last_name: str
    status: Literal["active", "inactive", "pending", "suspended"]
    email_verified: bool
    role: Optional[RoleResponse] = None
    permissions: List[str] = []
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


# Role Schemas
class CreateRoleRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    permission_ids: List[str] = Field(..., min_length=1)
    is_active: bool = True


class UpdateRoleRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    permission_ids: Optional[List[str]] = None
    is_active: Optional[bool] = None


class RoleDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    is_active: bool
    permissions: List[PermissionResponse] = []
    user_count: Optional[int] = 0
    created_at: datetime
    updated_at: datetime


class RoleListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[RoleResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Permission Schemas
class PermissionListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[PermissionResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Session Schemas
class SessionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    ip_address: str
    user_agent: Optional[str] = None
    is_active: bool
    last_activity_at: Optional[datetime] = None
    created_at: datetime
    expires_at: datetime


class SessionListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[SessionResponse]


# Audit Log Schemas
class AuditLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: Optional[str] = None
    user_email: Optional[str] = None
    action: Literal["login", "logout", "register", "password_change", "password_reset", "email_verify", "profile_update", "role_change", "session_revoke"]
    status: Literal["success", "failure"]
    ip_address: str
    user_agent: Optional[str] = None
    details: Optional[dict[str, Any]] = None
    created_at: datetime


class AuditLogListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[AuditLogResponse]
    total: int
    page: int
    page_size: int
    total_pages: int