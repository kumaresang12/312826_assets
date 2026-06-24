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


class UserRegisterRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: EmailStr = Field(..., max_length=255)
    password: str = Field(..., min_length=8, max_length=128)
    full_name: str = Field(..., min_length=2, max_length=100)
    phone: Optional[str] = Field(default=None, max_length=20)
    student_id: str = Field(..., min_length=5, max_length=20)


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    full_name: str
    phone: Optional[str] = None
    student_id: str
    email_verified: bool
    created_at: datetime
    updated_at: datetime


class VerifyEmailRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    token: str = Field(..., min_length=32, max_length=128)


class VerifyEmailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    message: str
    email_verified: bool


class ResendVerificationRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: EmailStr = Field(..., max_length=255)


class LoginRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: EmailStr = Field(..., max_length=255)
    password: str = Field(..., max_length=128)


class LoginResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    access_token: str
    token_type: str = "Bearer"
    expires_in: int = 1800
    user: UserResponse


class ForgotPasswordRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    email: EmailStr = Field(..., max_length=255)


class ResetPasswordRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    token: str = Field(..., min_length=32, max_length=128)
    new_password: str = Field(..., min_length=8, max_length=128)


class UserProfileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    full_name: str
    phone: Optional[str] = None
    student_id: str
    email_verified: bool
    onboarding_completed: bool
    onboarding_progress: int
    created_at: datetime
    updated_at: datetime


class UpdateProfileRequest(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    full_name: Optional[str] = Field(default=None, min_length=2, max_length=100)
    phone: Optional[str] = Field(default=None, max_length=20)


class OnboardingTaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    description: str
    category: Literal["account", "verification", "profile", "orientation"]
    is_completed: bool
    completed_at: Optional[datetime] = None
    order: int


class OnboardingChecklistResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    progress_percentage: int
    completed_count: int
    total_count: int
    tasks: List[OnboardingTaskResponse]


class NotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    message: str
    type: Literal["info", "success", "warning", "action_required"]
    is_read: bool
    action_url: Optional[str] = None
    created_at: datetime


class NotificationListResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    items: List[NotificationResponse]
    total: int
    page: int
    page_size: int
    unread_count: int


class HealthResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status: str
    timestamp: datetime