from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime, date

# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# Registration
class RegistrationRequest(BaseModel):
    email: str = Field(..., max_length=255)

class RegistrationResponse(BaseModel):
    registration_id: str
    email: str
    message: str

# Email Verification
class VerifyEmailRequest(BaseModel):
    email: str
    code: str = Field(..., min_length=6, max_length=6)

class VerificationResponse(BaseModel):
    verified: bool
    message: str

class ResendVerificationRequest(BaseModel):
    email: str

class ResendVerificationResponse(BaseModel):
    message: str

# Password & Auth
class SetPasswordRequest(BaseModel):
    email: str
    password: str = Field(..., min_length=8, max_length=100)

class LoginRequest(BaseModel):
    email: str
    password: str

class UserInfo(BaseModel):
    id: str
    email: str
    status: Literal['active', 'pending', 'suspended']
    profile_completion: Optional[int] = None

class AuthResponse(BaseModel):
    user: UserInfo
    token: str

# Profile structures
class PersonalInfo(BaseModel):
    first_name: Optional[str] = Field(None, max_length=50)
    last_name: Optional[str] = Field(None, max_length=50)
    date_of_birth: Optional[date] = None
    country: Optional[str] = Field(None, max_length=100)
    profile_photo_url: Optional[str] = None
    bio: Optional[str] = Field(None, max_length=500)

class ContactInfo(BaseModel):
    phone_number: Optional[str] = Field(None, max_length=20)
    phone_verified: bool = False

class Education(BaseModel):
    education_level: Optional[Literal['high_school', 'bachelors', 'masters', 'phd', 'other']] = None
    institution: Optional[str] = Field(None, max_length=200)
    field_of_study: Optional[str] = Field(None, max_length=100)
    graduation_year: Optional[int] = Field(None, ge=1950, le=2030)

class Preferences(BaseModel):
    timezone: Optional[str] = Field(None, max_length=50)
    language: Literal['en', 'es', 'fr', 'de', 'zh'] = 'en'

class CompletionStatus(BaseModel):
    percentage: int = Field(..., ge=0, le=100)
    completed_sections: List[str]
    remaining_sections: List[str]

class ProfileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str
    personal_info: PersonalInfo
    contact_info: ContactInfo
    education: Education
    learning_objectives: Optional[List[Literal['career_change', 'skill_upgrade', 'certification', 'personal_interest', 'academic_requirement']]] = None
    preferences: Preferences
    completion_status: CompletionStatus
    created_at: datetime
    updated_at: datetime

class ProfileUpdateRequest(BaseModel):
    personal_info: Optional[PersonalInfo] = None
    contact_info: Optional[ContactInfo] = None
    education: Optional[Education] = None
    learning_objectives: Optional[List[Literal['career_change', 'skill_upgrade', 'certification', 'personal_interest', 'academic_requirement']]] = None

# Photo upload
class PhotoUploadRequest(BaseModel):
    filename: str = Field(..., max_length=255)
    content_type: Literal['image/jpeg', 'image/png']

class UploadUrlResponse(BaseModel):
    upload_url: str
    upload_id: str
    expires_at: datetime

class PhotoConfirmRequest(BaseModel):
    upload_id: str

# Completion
class CompletionResponse(BaseModel):
    percentage: int = Field(..., ge=0, le=100)
    completed_sections: List[str]
    remaining_sections: List[str]
    next_steps: List[str]

# Preferences update
class PreferencesUpdateRequest(BaseModel):
    timezone: Optional[str] = Field(None, max_length=50)
    language: Optional[Literal['en', 'es', 'fr', 'de', 'zh']] = None

# Students list
class StudentListItem(BaseModel):
    id: str
    email: str
    full_name: str
    status: Literal['active', 'pending', 'suspended']
    country: Optional[str] = None
    education_level: Optional[Literal['high_school', 'bachelors', 'masters', 'phd', 'other']] = None
    completion_percentage: int = Field(..., ge=0, le=100)
    last_login: Optional[datetime] = None
    created_at: datetime

class Pagination(BaseModel):
    total: int = Field(..., ge=0)
    page: int = Field(..., ge=1)
    page_size: int = Field(..., ge=1)
    pages: int = Field(..., ge=0)

class StudentsListResponse(BaseModel):
    students: List[StudentListItem]
    pagination: Pagination

# Student detail
class StatusHistoryItem(BaseModel):
    status: Literal['active', 'pending', 'suspended']
    reason: Optional[str] = None
    changed_at: datetime
    changed_by: str

class StudentDetailResponse(BaseModel):
    id: str
    email: str
    status: Literal['active', 'pending', 'suspended']
    profile: ProfileResponse
    registration_date: datetime
    last_login: Optional[datetime] = None
    login_count: int = Field(..., ge=0)
    status_history: List[StatusHistoryItem]

class StudentStatusUpdateRequest(BaseModel):
    status: Literal['active', 'pending', 'suspended']
    reason: Optional[str] = Field(None, max_length=500)