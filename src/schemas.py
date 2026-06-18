from datetime import datetime, date
from typing import Optional, List, Any
from pydantic import BaseModel, ConfigDict, Field, EmailStr
from typing import Literal


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Student Schemas
class StudentCreate(BaseModel):
    email: EmailStr = Field(..., max_length=255)
    password: str = Field(..., min_length=8, max_length=128)


class StudentUpdate(BaseModel):
    email: Optional[EmailStr] = Field(default=None, max_length=255)
    status: Optional[Literal["pending", "verified", "rejected", "locked"]] = None


class StudentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    status: Literal["pending", "verified", "rejected", "locked"]
    email_verified: bool
    failed_login_attempts: int
    created_at: datetime
    updated_at: datetime


class StudentListResponse(BaseModel):
    items: List[StudentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Profile Schemas
class ProfileCreate(BaseModel):
    student_id: str
    first_name: str = Field(..., max_length=100)
    middle_name: Optional[str] = Field(default=None, max_length=100)
    last_name: str = Field(..., max_length=100)
    preferred_name: Optional[str] = Field(default=None, max_length=100)
    date_of_birth: date
    gender: Optional[Literal["male", "female", "non_binary", "prefer_not_to_say", "other"]] = None
    pronouns: Optional[str] = Field(default=None, max_length=50)
    phone_number: str = Field(..., max_length=20)
    degree_program: Optional[str] = Field(default=None, max_length=200)
    major: Optional[str] = Field(default=None, max_length=200)
    minor: Optional[str] = Field(default=None, max_length=200)
    expected_graduation: Optional[date] = None
    enrollment_status: Optional[Literal["full_time", "part_time"]] = None
    is_transfer_student: Optional[bool] = False
    is_first_generation: Optional[bool] = False
    permanent_address: Optional[str] = Field(default=None, max_length=500)
    current_address: Optional[str] = Field(default=None, max_length=500)
    citizenship_status: Optional[Literal["us_citizen", "permanent_resident", "international"]] = None
    visa_type: Optional[str] = Field(default=None, max_length=20)
    sevis_id: Optional[str] = Field(default=None, max_length=20)


class ProfileUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    middle_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    preferred_name: Optional[str] = Field(default=None, max_length=100)
    date_of_birth: Optional[date] = None
    gender: Optional[Literal["male", "female", "non_binary", "prefer_not_to_say", "other"]] = None
    pronouns: Optional[str] = Field(default=None, max_length=50)
    phone_number: Optional[str] = Field(default=None, max_length=20)
    degree_program: Optional[str] = Field(default=None, max_length=200)
    major: Optional[str] = Field(default=None, max_length=200)
    minor: Optional[str] = Field(default=None, max_length=200)
    expected_graduation: Optional[date] = None
    enrollment_status: Optional[Literal["full_time", "part_time"]] = None
    is_transfer_student: Optional[bool] = None
    is_first_generation: Optional[bool] = None
    permanent_address: Optional[str] = Field(default=None, max_length=500)
    current_address: Optional[str] = Field(default=None, max_length=500)
    citizenship_status: Optional[Literal["us_citizen", "permanent_resident", "international"]] = None
    visa_type: Optional[str] = Field(default=None, max_length=20)
    sevis_id: Optional[str] = Field(default=None, max_length=20)


class ProfileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    first_name: str
    middle_name: Optional[str] = None
    last_name: str
    preferred_name: Optional[str] = None
    date_of_birth: date
    gender: Optional[Literal["male", "female", "non_binary", "prefer_not_to_say", "other"]] = None
    pronouns: Optional[str] = None
    phone_number: str
    degree_program: Optional[str] = None
    major: Optional[str] = None
    minor: Optional[str] = None
    expected_graduation: Optional[date] = None
    enrollment_status: Optional[Literal["full_time", "part_time"]] = None
    is_transfer_student: Optional[bool] = None
    is_first_generation: Optional[bool] = None
    permanent_address: Optional[str] = None
    current_address: Optional[str] = None
    citizenship_status: Optional[Literal["us_citizen", "permanent_resident", "international"]] = None
    visa_type: Optional[str] = None
    sevis_id: Optional[str] = None
    submission_status: Literal["draft", "submitted", "approved", "rejected"]
    submitted_at: Optional[datetime] = None
    reviewed_at: Optional[datetime] = None
    rejection_reason: Optional[str] = None
    wizard_step: int
    created_at: datetime
    updated_at: datetime


class ProfileListResponse(BaseModel):
    items: List[ProfileResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Emergency Contact Schemas
class EmergencyContactCreate(BaseModel):
    profile_id: str
    contact_name: str = Field(..., max_length=200)
    relationship: str = Field(..., max_length=100)
    phone_number: str = Field(..., max_length=20)
    email: Optional[EmailStr] = Field(default=None, max_length=255)
    address: Optional[str] = Field(default=None, max_length=500)
    is_primary: Optional[bool] = False


class EmergencyContactUpdate(BaseModel):
    contact_name: Optional[str] = Field(default=None, max_length=200)
    relationship: Optional[str] = Field(default=None, max_length=100)
    phone_number: Optional[str] = Field(default=None, max_length=20)
    email: Optional[EmailStr] = Field(default=None, max_length=255)
    address: Optional[str] = Field(default=None, max_length=500)
    is_primary: Optional[bool] = None


class EmergencyContactResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    profile_id: str
    contact_name: str
    relationship: str
    phone_number: str
    email: Optional[str] = None
    address: Optional[str] = None
    is_primary: bool
    created_at: datetime
    updated_at: datetime


class EmergencyContactListResponse(BaseModel):
    items: List[EmergencyContactResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Document Schemas
class DocumentCreate(BaseModel):
    profile_id: str
    document_type: Literal["government_id", "visa", "transcript", "enrollment_proof", "other"]
    file_name: str = Field(..., max_length=255)
    file_url: str = Field(..., max_length=1000)
    file_size: int = Field(..., ge=1, le=26214400)
    mime_type: Optional[str] = Field(default=None, max_length=100)


class DocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    profile_id: str
    document_type: Literal["government_id", "visa", "transcript", "enrollment_proof", "other"]
    file_name: str
    file_url: str
    file_size: int
    mime_type: Optional[str] = None
    verification_status: Literal["pending", "verified", "rejected"]
    rejection_reason: Optional[str] = None
    verified_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class DocumentListResponse(BaseModel):
    items: List[DocumentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


# Verification Request Schemas
class VerifyStudentRequest(BaseModel):
    token: str = Field(..., max_length=64)


class SubmitProfileRequest(BaseModel):
    terms_accepted: bool


class ReviewProfileRequest(BaseModel):
    decision: Literal["approved", "rejected"]
    rejection_reason: Optional[str] = Field(default=None, max_length=1000)


class VerifyDocumentRequest(BaseModel):
    status: Literal["verified", "rejected"]
    rejection_reason: Optional[str] = Field(default=None, max_length=500)


# Dashboard Stats
class DashboardStats(BaseModel):
    total_students: int
    pending_registrations: int
    verified_students: int
    total_profiles: int
    draft_profiles: int
    submitted_profiles: int
    approved_profiles: int
    rejected_profiles: int
    pending_documents: int