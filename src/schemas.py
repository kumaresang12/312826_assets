from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, Literal
from datetime import datetime, date
from decimal import Decimal

class ErrorResponse(BaseModel):
    status_code: int
    error_type: str
    message: str
    details: Optional[dict] = None

# Job Requisition schemas
class JobRequisitionBase(BaseModel):
    title: str = Field(max_length=200)
    department: str = Field(max_length=100)
    location: str = Field(max_length=100)
    employment_type: Literal["FULL_TIME", "PART_TIME", "CONTRACT", "INTERN"]
    salary_min: Decimal = Field(ge=0)
    salary_max: Decimal = Field(ge=0)
    description: str
    requirements: Optional[str] = None
    hiring_manager_id: Optional[str] = None
    recruiter_id: Optional[str] = None
    target_start_date: Optional[date] = None

class JobRequisitionRequest(JobRequisitionBase):
    pass

class JobRequisitionUpdate(BaseModel):
    title: Optional[str] = Field(None, max_length=200)
    department: Optional[str] = Field(None, max_length=100)
    location: Optional[str] = Field(None, max_length=100)
    employment_type: Optional[Literal["FULL_TIME", "PART_TIME", "CONTRACT", "INTERN"]] = None
    salary_min: Optional[Decimal] = Field(None, ge=0)
    salary_max: Optional[Decimal] = Field(None, ge=0)
    description: Optional[str] = None
    requirements: Optional[str] = None
    hiring_manager_id: Optional[str] = None
    recruiter_id: Optional[str] = None
    target_start_date: Optional[date] = None

class JobRequisitionResponse(JobRequisitionBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    atn_number: Optional[str] = None
    status: Literal["DRAFT", "HM_REVIEW", "HR_REVIEW", "RECRUITER_REVIEW", "PUBLISHED", "CLOSED"]
    published_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

# Application schemas
class ApplicationBase(BaseModel):
    job_requisition_id: str
    candidate_name: str = Field(max_length=200)
    candidate_email: str = Field(max_length=255)
    candidate_phone: Optional[str] = Field(None, max_length=20)
    resume_url: Optional[str] = None
    cover_letter: Optional[str] = None

class ApplicationRequest(ApplicationBase):
    pass

class ApplicationUpdate(BaseModel):
    job_requisition_id: Optional[str] = None
    candidate_name: Optional[str] = Field(None, max_length=200)
    candidate_email: Optional[str] = Field(None, max_length=255)
    candidate_phone: Optional[str] = Field(None, max_length=20)
    resume_url: Optional[str] = None
    cover_letter: Optional[str] = None

class ApplicationResponse(ApplicationBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    screening_status: Literal["PENDING", "APPROVED", "REJECTED", "PENDING_INFO"]
    screening_score: Optional[int] = Field(None, ge=1, le=100)
    screening_comments: Optional[str] = Field(None, max_length=1000)
    screened_by: Optional[str] = None
    screened_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

# Interview schemas
class InterviewBase(BaseModel):
    application_id: str
    interview_type: Literal["PHONE", "VIDEO", "IN_PERSON", "TECHNICAL", "PANEL"]
    scheduled_at: datetime
    duration_minutes: int = Field(ge=15, le=480)
    interviewer_id: Optional[str] = None
    meeting_url: Optional[str] = None
    location: Optional[str] = Field(None, max_length=200)
    notes: Optional[str] = Field(None, max_length=500)

class InterviewRequest(InterviewBase):
    pass

class InterviewUpdate(BaseModel):
    application_id: Optional[str] = None
    interview_type: Optional[Literal["PHONE", "VIDEO", "IN_PERSON", "TECHNICAL", "PANEL"]] = None
    scheduled_at: Optional[datetime] = None
    duration_minutes: Optional[int] = Field(None, ge=15, le=480)
    interviewer_id: Optional[str] = None
    meeting_url: Optional[str] = None
    location: Optional[str] = Field(None, max_length=200)
    notes: Optional[str] = Field(None, max_length=500)

class InterviewResponse(InterviewBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal["SCHEDULED", "COMPLETED", "CANCELLED", "RESCHEDULED"]
    technical_rating: Optional[int] = Field(None, ge=1, le=5)
    communication_rating: Optional[int] = Field(None, ge=1, le=5)
    problem_solving_rating: Optional[int] = Field(None, ge=1, le=5)
    cultural_fit_rating: Optional[int] = Field(None, ge=1, le=5)
    overall_rating: Optional[int] = Field(None, ge=1, le=5)
    recommendation: Optional[Literal["STRONG_PASS", "PASS", "BORDERLINE", "WEAK", "STRONG_REJECT"]] = None
    feedback_comments: Optional[str] = Field(None, max_length=2000)
    evidence: Optional[str] = Field(None, max_length=2000)
    feedback_submitted_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

# Offer schemas
class OfferBase(BaseModel):
    application_id: str
    salary: Decimal = Field(ge=0)
    bonus: Optional[Decimal] = Field(None, ge=0)
    equity: Optional[str] = Field(None, max_length=100)
    benefits: Optional[str] = None
    start_date: date
    offer_expires_at: datetime
    notes: Optional[str] = Field(None, max_length=1000)

class OfferRequest(OfferBase):
    pass

class OfferUpdate(BaseModel):
    application_id: Optional[str] = None
    salary: Optional[Decimal] = Field(None, ge=0)
    bonus: Optional[Decimal] = Field(None, ge=0)
    equity: Optional[str] = Field(None, max_length=100)
    benefits: Optional[str] = None
    start_date: Optional[date] = None
    offer_expires_at: Optional[datetime] = None
    notes: Optional[str] = Field(None, max_length=1000)

class OfferResponse(OfferBase):
    model_config = ConfigDict(from_attributes=True)
    id: str
    status: Literal["PENDING_APPROVAL", "APPROVED", "EXTENDED", "ACCEPTED", "DECLINED", "EXPIRED"]
    approval_decision: Optional[Literal["APPROVED", "REJECTED", "CONDITIONAL"]] = None
    approval_comments: Optional[str] = Field(None, max_length=1000)
    approval_conditions: Optional[str] = Field(None, max_length=500)
    approved_by: Optional[str] = None
    approved_at: Optional[datetime] = None
    candidate_response: Optional[Literal["ACCEPTED", "DECLINED"]] = None
    candidate_comments: Optional[str] = Field(None, max_length=500)
    responded_at: Optional[datetime] = None
    extended_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

# Request schemas for specific actions
class ApprovalRequest(BaseModel):
    comments: str = Field(max_length=500)

class ScreeningRequest(BaseModel):
    screening_status: Literal["APPROVED", "REJECTED", "PENDING_INFO"]
    screening_score: int = Field(ge=1, le=100)
    screening_comments: str = Field(max_length=1000)

class InterviewFeedbackRequest(BaseModel):
    technical_rating: Optional[int] = Field(None, ge=1, le=5)
    communication_rating: Optional[int] = Field(None, ge=1, le=5)
    problem_solving_rating: Optional[int] = Field(None, ge=1, le=5)
    cultural_fit_rating: Optional[int] = Field(None, ge=1, le=5)
    overall_rating: int = Field(ge=1, le=5)
    recommendation: Literal["STRONG_PASS", "PASS", "BORDERLINE", "WEAK", "STRONG_REJECT"]
    comments: str = Field(max_length=2000)
    evidence: Optional[str] = Field(None, max_length=2000)

class OfferApprovalRequest(BaseModel):
    decision: Literal["APPROVED", "REJECTED", "CONDITIONAL"]
    comments: str = Field(max_length=1000)
    conditions: Optional[str] = Field(None, max_length=500)

class OfferResponseRequest(BaseModel):
    response: Literal["ACCEPTED", "DECLINED"]
    comments: Optional[str] = Field(None, max_length=500)

class PaginatedResponse(BaseModel):
    total: int
    page: int
    page_size: int