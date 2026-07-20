from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List, Literal, Any
from datetime import datetime

# Error Response Schema
class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict[str, Any]] = None

# Identity Submission Schemas
class IdentitySubmissionBase(BaseModel):
    document_type: Literal["government_id", "passport", "student_id", "drivers_license", "birth_certificate", "utility_bill"]
    status: Literal["pending", "under_review", "verified", "rejected", "flagged", "expired"] = "pending"
    file_url: Optional[str] = None
    file_name: Optional[str] = None
    file_size: Optional[int] = None
    notes: Optional[str] = None
    rejection_reason: Optional[str] = None

class IdentitySubmissionCreate(BaseModel):
    document_type: Literal["government_id", "passport", "student_id", "drivers_license", "birth_certificate", "utility_bill"]
    notes: Optional[str] = Field(None, max_length=500)

class IdentitySubmissionResponse(IdentitySubmissionBase):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    verified_at: Optional[datetime] = None
    expires_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

class ExtractedData(BaseModel):
    full_name: Optional[str] = None
    date_of_birth: Optional[str] = None
    document_number: Optional[str] = None
    expiration_date: Optional[str] = None
    issuing_country: Optional[str] = None

class QualityMetrics(BaseModel):
    dpi: Optional[int] = None
    blur_score: Optional[float] = None
    glare_detected: Optional[bool] = None
    orientation_correct: Optional[bool] = None

class ProcessingHistoryItem(BaseModel):
    action: str
    reason: Optional[str] = None
    performed_by: str
    performed_at: datetime

class IdentitySubmissionDetailResponse(IdentitySubmissionResponse):
    extracted_data: Optional[ExtractedData] = None
    quality_metrics: Optional[QualityMetrics] = None
    processing_history: List[ProcessingHistoryItem] = []

# History Response Schema
class SubmissionHistoryResponse(BaseModel):
    items: List[IdentitySubmissionResponse]
    total: int
    page: int
    page_size: int
    total_pages: int

# Compliance Verification Schema
class VerifyDocumentRequest(BaseModel):
    action: Literal["approve", "reject", "flag"]
    reason: str = Field(..., max_length=1000)
    notes: Optional[str] = Field(None, max_length=2000)

# Compliance Queue Item Schema
class ComplianceQueueItem(IdentitySubmissionResponse):
    priority: Literal["urgent", "high", "normal", "low"]
    days_pending: int
    user_email: str

class ComplianceQueueResponse(BaseModel):
    items: List[ComplianceQueueItem]
    total: int
    page: int
    page_size: int
    total_pages: int

# Bulk Approve Schema
class BulkApproveRequest(BaseModel):
    submission_ids: List[str] = Field(..., min_length=1, max_length=50)
    reason: str = Field(..., max_length=1000)

class BulkApproveResponse(BaseModel):
    approved_count: int
    failed_submissions: List[str]

# Notification Schemas
class NotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    
    id: str
    title: str = Field(..., max_length=255)
    message: str = Field(..., max_length=1000)
    type: Literal["status_change", "document_approved", "document_rejected", "system_alert"]
    is_read: bool
    related_submission_id: Optional[str] = None
    created_at: datetime

class NotificationListResponse(BaseModel):
    items: List[NotificationResponse]
    total: int
    page: int
    page_size: int
    total_pages: int
    unread_count: int