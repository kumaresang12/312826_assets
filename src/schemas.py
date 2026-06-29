from datetime import datetime, date
from typing import Optional, List, Any
from pydantic import BaseModel, Field, ConfigDict
from typing import Literal


# Error Response
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None


# Student Schemas
class StudentBase(BaseModel):
    email: str = Field(..., max_length=255)
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    student_type: Literal["first_year", "transfer", "graduate", "international"]
    date_of_birth: date
    phone_number: Optional[str] = Field(default=None, max_length=20)
    student_id_number: Optional[str] = Field(default=None, max_length=50)


class StudentCreate(StudentBase):
    pass


class StudentUpdate(BaseModel):
    first_name: Optional[str] = Field(default=None, max_length=100)
    last_name: Optional[str] = Field(default=None, max_length=100)
    phone_number: Optional[str] = Field(default=None, max_length=20)
    onboarding_status: Optional[Literal["pending", "in_progress", "completed", "suspended"]] = None
    mfa_enabled: Optional[bool] = None


class StudentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    email: str
    first_name: str
    last_name: str
    student_type: Literal["first_year", "transfer", "graduate", "international"]
    date_of_birth: date
    phone_number: Optional[str] = None
    student_id_number: Optional[str] = None
    onboarding_status: Literal["pending", "in_progress", "completed", "suspended"]
    verification_status: Literal["unverified", "pending_review", "verified", "rejected"]
    email_verified: bool
    mfa_enabled: bool
    onboarding_progress: int
    activation_sent_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class StudentListResponse(BaseModel):
    items: List[StudentResponse]
    total: int
    page: int
    page_size: int


# Verification Schemas
class VerificationCreate(BaseModel):
    student_id: str
    method: Literal["kba", "photo_id", "in_person"]
    ssn_last_four: Optional[str] = Field(default=None, min_length=4, max_length=4)
    document_url: Optional[str] = Field(default=None, max_length=500)
    notes: Optional[str] = Field(default=None, max_length=1000)


class VerificationUpdate(BaseModel):
    status: Optional[Literal["pending", "approved", "rejected"]] = None
    reviewer_notes: Optional[str] = Field(default=None, max_length=1000)


class VerificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    student_id: str
    student_name: str
    method: Literal["kba", "photo_id", "in_person"]
    status: Literal["pending", "approved", "rejected"]
    document_url: Optional[str] = None
    notes: Optional[str] = None
    reviewer_notes: Optional[str] = None
    reviewed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class VerificationListResponse(BaseModel):
    items: List[VerificationResponse]
    total: int
    page: int
    page_size: int


# Consent Schemas
class ConsentCreate(BaseModel):
    student_id: str
    third_party_name: str = Field(..., max_length=200)
    third_party_email: str = Field(..., max_length=255)
    data_categories: List[Literal["academic_records", "financial_aid", "grades", "contact_info", "enrollment_status"]] = Field(..., min_length=1)
    purpose: Optional[str] = Field(default=None, max_length=500)
    expires_at: datetime


class ConsentUpdate(BaseModel):
    data_categories: Optional[List[Literal["academic_records", "financial_aid", "grades", "contact_info", "enrollment_status"]]] = None
    expires_at: Optional[datetime] = None


class ConsentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    student_id: str
    student_name: str
    third_party_name: str
    third_party_email: str
    data_categories: List[str]
    purpose: Optional[str] = None
    status: Literal["active", "revoked", "expired"]
    expires_at: datetime
    revoked_at: Optional[datetime] = None
    revocation_reason: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class ConsentListResponse(BaseModel):
    items: List[ConsentResponse]
    total: int
    page: int
    page_size: int


class RevokeConsentRequest(BaseModel):
    revocation_reason: str = Field(..., max_length=500)


# Audit Log Schemas
class AuditLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    entity_type: Literal["student", "verification", "consent"]
    entity_id: str
    action: Literal["created", "updated", "deleted", "activated", "verified", "revoked", "accessed"]
    actor_type: Literal["system", "admin", "student"]
    actor_id: Optional[str] = None
    ip_address: Optional[str] = None
    changes: Optional[dict[str, Any]] = None
    created_at: datetime


class AuditLogListResponse(BaseModel):
    items: List[AuditLogResponse]
    total: int
    page: int
    page_size: int


# Dashboard Schemas
class DashboardStats(BaseModel):
    total_students: int
    pending_onboarding: int
    completed_onboarding: int
    pending_verifications: int
    active_consents: int
    onboarding_completion_rate: float
    recent_activity: List[AuditLogResponse]


# Activation Email Response
class ActivationEmailResponse(BaseModel):
    message: str
    expires_at: datetime