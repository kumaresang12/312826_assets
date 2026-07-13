from pydantic import BaseModel, Field, ConfigDict, field_validator
from typing import Optional, List, Literal, Any
from datetime import datetime, date
import re

# Error Response Schema
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# User Schemas
class UserBase(BaseModel):
    email: str = Field(..., max_length=255)

class UserCreate(BaseModel):
    email: str = Field(..., max_length=255)
    password: str = Field(..., min_length=12, max_length=128)
    
    @field_validator('email')
    @classmethod
    def validate_email(cls, v):
        if not re.match(r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$', v):
            raise ValueError('Invalid email format')
        return v
    
    @field_validator('password')
    @classmethod
    def validate_password(cls, v):
        if len(v) < 12:
            raise ValueError('Password must be at least 12 characters long')
        if not re.search(r'[A-Z]', v):
            raise ValueError('Password must contain at least one uppercase letter')
        if not re.search(r'[a-z]', v):
            raise ValueError('Password must contain at least one lowercase letter')
        if not re.search(r'\d', v):
            raise ValueError('Password must contain at least one number')
        if not re.search(r'[!@#$%^&*(),.?":{}|<>]', v):
            raise ValueError('Password must contain at least one special character')
        return v

class UpdateUserRequest(BaseModel):
    email: Optional[str] = Field(None, max_length=255)
    
    @field_validator('email')
    @classmethod
    def validate_email(cls, v):
        if v and not re.match(r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$', v):
            raise ValueError('Invalid email format')
        return v

class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    email_verified: bool
    onboarding_completed: bool
    created_at: datetime
    updated_at: datetime

# Email Verification Schema
class EmailVerificationRequest(BaseModel):
    token: str

# Login Schemas
class LoginRequest(BaseModel):
    email: str
    password: str

class LoginResponse(BaseModel):
    access_token: str
    refresh_token: str
    user: UserResponse

# Student Profile Schemas
class CreateStudentProfileRequest(BaseModel):
    user_id: str
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    date_of_birth: date
    country: str = Field(..., max_length=100)
    timezone: str = Field(..., max_length=50)
    grade_level: Optional[Literal["elementary", "middle", "high", "college", "graduate"]] = None
    school: Optional[str] = Field(None, max_length=200)
    learning_goals: Optional[List[str]] = None

class UpdateStudentProfileRequest(BaseModel):
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    date_of_birth: Optional[date] = None
    country: Optional[str] = Field(None, max_length=100)
    timezone: Optional[str] = Field(None, max_length=50)
    grade_level: Optional[Literal["elementary", "middle", "high", "college", "graduate"]] = None
    school: Optional[str] = Field(None, max_length=200)
    learning_goals: Optional[List[str]] = None

class StudentProfileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    first_name: str
    last_name: str
    date_of_birth: date
    country: str
    timezone: str
    grade_level: Optional[str] = None
    school: Optional[str] = None
    learning_goals: Optional[List[str]] = None
    created_at: datetime
    updated_at: datetime

# Onboarding Progress Schemas
class UpdateOnboardingProgressRequest(BaseModel):
    current_phase: int = Field(..., ge=1, le=4)
    completed_phases: List[int] = Field(..., min_items=0)
    phase_data: Optional[dict[str, Any]] = None
    
    @field_validator('completed_phases')
    @classmethod
    def validate_completed_phases(cls, v):
        for phase in v:
            if phase < 1 or phase > 4:
                raise ValueError('Phase must be between 1 and 4')
        return v

class OnboardingProgressResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    current_phase: int
    completed_phases: List[int]
    phase_data: Optional[dict[str, Any]] = None
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

# User Preferences Schemas
class UpdateUserPreferencesRequest(BaseModel):
    preferred_subjects: Optional[List[str]] = None
    learning_style: Optional[Literal["visual", "auditory", "kinesthetic", "reading"]] = None
    communication_preferences: Optional[dict[str, Any]] = None

class UserPreferencesResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    preferred_subjects: Optional[List[str]] = None
    learning_style: Optional[str] = None
    communication_preferences: Optional[dict[str, Any]] = None
    created_at: datetime
    updated_at: datetime