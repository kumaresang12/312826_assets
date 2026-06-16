from datetime import datetime
from typing import Optional, List, Literal, Any
from pydantic import BaseModel, Field, ConfigDict, EmailStr


class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


class MessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    message: str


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


class RegisterResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    message: str
    user_id: str


class VerifyEmailRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    token: str = Field(..., max_length=255)


class ResendVerificationRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: EmailStr = Field(..., max_length=255)


class ForgotPasswordRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: EmailStr = Field(..., max_length=255)


class ResetPasswordRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    token: str = Field(..., max_length=255)
    password: str = Field(..., min_length=8, max_length=128)


class ChangePasswordRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    current_password: str = Field(..., min_length=8, max_length=128)
    new_password: str = Field(..., min_length=8, max_length=128)


class RefreshTokenRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    refresh_token: str = Field(..., max_length=500)


class LogoutRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    refresh_token: Optional[str] = Field(default=None, max_length=500)


class AuthTokenResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    access_token: str
    refresh_token: str
    token_type: str = "Bearer"
    expires_in: int


class UpdateProfileRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    last_name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    avatar_url: Optional[str] = Field(default=None, max_length=500)


class CreateUserRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: EmailStr = Field(..., max_length=255)
    password: str = Field(..., min_length=8, max_length=128)
    first_name: str = Field(..., min_length=1, max_length=100)
    last_name: str = Field(..., min_length=1, max_length=100)
    role_id: str
    status: Literal["active", "inactive", "pending"] = "pending"


class UpdateUserRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    first_name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    last_name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    role_id: Optional[str] = None
    avatar_url: Optional[str] = Field(default=None, max_length=500)


class UpdateStatusRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: Literal["active", "inactive", "locked"]


class RoleBasic(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str


class PermissionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    resource: str
    action: Literal["create", "read", "update", "delete", "manage"]
    name: str
    description: Optional[str] = None


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    first_name: str
    last_name: str
    full_name: Optional[str] = None
    avatar_url: Optional[str] = None
    status: Literal["active", "inactive", "pending", "locked"]
    email_verified: bool
    role: Optional[RoleBasic] = None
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


class CreateRoleRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    permission_ids: List[str] = Field(..., min_length=1)


class UpdateRoleRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)
    permission_ids: Optional[List[str]] = None


class RoleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: Optional[str] = None
    permissions: List[PermissionResponse]
    user_count: int
    is_system: Optional[bool] = False
    created_at: datetime
    updated_at: datetime


class RoleListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[RoleResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class PermissionListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[PermissionResponse]


class SessionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    device_info: str
    ip_address: str
    location: Optional[str] = None
    created_at: datetime
    last_active_at: datetime
    expires_at: Optional[datetime] = None
    is_current: bool


class SessionListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[SessionResponse]