from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime, date

class ErrorResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

class StudentBase(BaseModel):
    email: str = Field(..., max_length=255)
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    phone: Optional[str] = Field(None, max_length=20)
    date_of_birth: Optional[date] = None
    program: Optional[str] = Field(None, max_length=100)
    year_of_study: Optional[int] = Field(None, ge=1, le=8)
    gpa: Optional[float] = Field(None, ge=0, le=4)
    address_line1: Optional[str] = Field(None, max_length=255)
    address_line2: Optional[str] = Field(None, max_length=255)
    city: Optional[str] = Field(None, max_length=100)
    state: Optional[str] = Field(None, max_length=100)
    postal_code: Optional[str] = Field(None, max_length=20)
    country: Optional[str] = Field(None, max_length=100)

class StudentRegisterRequest(BaseModel):
    email: str = Field(..., max_length=255)
    password: str = Field(..., min_length=8, max_length=128)
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)

class StudentLoginRequest(BaseModel):
    email: str
    password: str

class StudentUpdateRequest(BaseModel):
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    phone: Optional[str] = Field(None, max_length=20)
    date_of_birth: Optional[date] = None
    program: Optional[str] = Field(None, max_length=100)
    year_of_study: Optional[int] = Field(None, ge=1, le=8)
    gpa: Optional[float] = Field(None, ge=0, le=4)
    address_line1: Optional[str] = Field(None, max_length=255)
    address_line2: Optional[str] = Field(None, max_length=255)
    city: Optional[str] = Field(None, max_length=100)
    state: Optional[str] = Field(None, max_length=100)
    postal_code: Optional[str] = Field(None, max_length=20)
    country: Optional[str] = Field(None, max_length=100)

class StudentResponse(StudentBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    profile_picture_url: Optional[str] = None
    email_verified: bool
    profile_completion_percentage: int
    status: Literal['active', 'inactive', 'pending_verification']
    created_at: datetime
    updated_at: datetime

class LoginResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    token: str
    student: StudentResponse
    expires_at: datetime

class VerifyEmailRequest(BaseModel):
    token: str = Field(..., max_length=255)

class ForgotPasswordRequest(BaseModel):
    email: str

class ResetPasswordRequest(BaseModel):
    token: str = Field(..., max_length=255)
    new_password: str = Field(..., min_length=8, max_length=128)

class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str = Field(..., min_length=8, max_length=128)

class ProfilePictureUploadResponse(BaseModel):
    profile_picture_url: str

class OnboardingStepResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    step_name: str = Field(..., max_length=100)
    step_description: str = Field(..., max_length=500)
    step_order: int = Field(..., ge=1)
    is_completed: bool
    is_required: bool
    completion_data: Optional[dict[str, Any]] = None
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

class OnboardingStepsResponse(BaseModel):
    steps: List[OnboardingStepResponse]
    completion_percentage: int = Field(..., ge=0, le=100)

class CompleteStepRequest(BaseModel):
    student_id: str
    completion_data: Optional[dict[str, Any]] = None

class AuditLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: Optional[str] = None
    action: Literal['login', 'register', 'profile_update', 'password_change', 'email_verify', 'password_reset']
    resource_type: str = Field(..., max_length=50)
    resource_id: Optional[str] = None
    ip_address: str = Field(..., max_length=45)
    user_agent: Optional[str] = Field(None, max_length=500)
    details: Optional[dict[str, Any]] = None
    created_at: datetime

class AuditLogsResponse(BaseModel):
    logs: List[AuditLogResponse]
    total: int = Field(..., ge=0)
    page: int = Field(..., ge=1)
    page_size: int = Field(..., ge=1)
    total_pages: int = Field(..., ge=0)

class MessageResponse(BaseModel):
    message: str