from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List, Literal, Any
from datetime import datetime, date

class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

class Address(BaseModel):
    line1: str = Field(min_length=5, max_length=100)
    line2: Optional[str] = Field(default=None, max_length=100)
    city: str = Field(min_length=2, max_length=50)
    state: str = Field(min_length=2, max_length=50)
    postal_code: str = Field(pattern=r"^[0-9]{5}(-[0-9]{4})?$")
    country: str = Field(min_length=2, max_length=50)

class EmergencyContact(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    phone: str = Field(pattern=r"^[0-9]{10,15}$")

class StudentRegistrationRequest(BaseModel):
    first_name: str = Field(min_length=2, max_length=50)
    last_name: str = Field(min_length=2, max_length=50)
    email: str = Field(max_length=100)
    phone: str = Field(pattern=r"^[0-9]{10,15}$")
    date_of_birth: date
    address: Address
    emergency_contact: EmergencyContact
    terms_accepted: Literal[True]
    privacy_accepted: Literal[True]

class StudentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    first_name: str
    last_name: str
    email: str
    phone: str
    date_of_birth: date
    address: Address
    emergency_contact: EmergencyContact
    submission_status: Literal["draft", "pending", "under_review", "approved", "rejected", "revision_requested"]
    created_at: datetime
    updated_at: datetime

class DocumentUploadRequest(BaseModel):
    document_type: Literal["government_id", "proof_of_address", "academic_transcript", "emergency_contact_form", "health_insurance_info", "proof_of_enrollment"]

class DocumentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    submission_id: str
    document_type: Literal["government_id", "proof_of_address", "academic_transcript", "emergency_contact_form", "health_insurance_info", "proof_of_enrollment"]
    file_name: str
    file_size_bytes: int
    mime_type: str
    virus_scan_status: Literal["pending", "clean", "infected", "error"]
    uploaded_at: datetime

class ChecklistItem(BaseModel):
    document_type: str
    uploaded: bool
    status: Literal["missing", "pending_scan", "clean", "infected", "error"]

class ChecklistResponse(BaseModel):
    student_id: str
    completion_percentage: int
    required_documents: List[ChecklistItem]
    optional_documents: List[ChecklistItem]

class SubmissionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    student_id: str
    submission_date: datetime
    status: Literal["pending", "under_review", "approved", "rejected", "revision_requested"]
    notes: Optional[str] = None
    reviewed_by: Optional[str] = None
    reviewed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

class AdminLoginRequest(BaseModel):
    email: str = Field(max_length=100)
    password: str = Field(min_length=1)

class RefreshTokenRequest(BaseModel):
    refresh_token: str

class AdminUser(BaseModel):
    id: str
    email: str
    full_name: str
    role: Literal["reviewer", "admin", "super_admin"]

class AuthResponse(BaseModel):
    access_token: str
    refresh_token: str
    admin_user: AdminUser

class SubmissionListItem(BaseModel):
    id: str
    student_name: str
    student_email: str
    submission_date: datetime
    status: Literal["pending", "under_review", "approved", "rejected", "revision_requested"]
    documents_count: int
    reviewed_by: Optional[str] = None
    reviewed_at: Optional[datetime] = None

class Pagination(BaseModel):
    page: int
    page_size: int
    total_count: int
    total_pages: int

class SubmissionsListResponse(BaseModel):
    submissions: List[SubmissionListItem]
    pagination: Pagination

class SubmissionDetailResponse(BaseModel):
    id: str
    student: StudentResponse
    submission_date: datetime
    status: Literal["pending", "under_review", "approved", "rejected", "revision_requested"]
    notes: Optional[str] = None
    reviewed_by: Optional[str] = None
    reviewed_at: Optional[datetime] = None
    documents: List[DocumentResponse]

class ReviewSubmissionRequest(BaseModel):
    status: Literal["approved", "rejected", "revision_requested"]
    notes: Optional[str] = Field(default=None, max_length=1000)

class RecentSubmission(BaseModel):
    date: date
    count: int

class DashboardStatsResponse(BaseModel):
    total_submissions: int
    pending_review: int
    approved_count: int
    rejected_count: int
    average_processing_days: Optional[float] = None
    recent_submissions: List[RecentSubmission]